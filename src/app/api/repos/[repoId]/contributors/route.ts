/**
 * Contributors API
 * GET /api/repos/[repoId]/contributors - List contributors with metrics
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { calculateScore } from '@/lib/analytics'
import type { ContributorListResponse, ContributorDetail, ErrorResponse } from '@/lib/types/api'

interface RouteParams {
    params: Promise<{ repoId: string }>
}

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'unauthorized', message: 'Not authenticated' } },
                { status: 401 }
            )
        }

        const { repoId } = await params
        const searchParams = request.nextUrl.searchParams
        const page = parseInt(searchParams.get('page') || '1', 10)
        const pageSize = parseInt(searchParams.get('pageSize') || '20', 10)

        // Verify repository ownership
        const repository = await prisma.connectedRepository.findFirst({
            where: {
                id: repoId,
                userId: session.userId,
            },
        })

        if (!repository) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'not_found', message: 'Repository not found' } },
                { status: 404 }
            )
        }

        // Get total count
        const total = await prisma.contributor.count({
            where: { repositoryId: repoId },
        })

        // Get contributors
        const contributors = await prisma.contributor.findMany({
            where: { repositoryId: repoId },
            orderBy: { totalCommits: 'desc' },
            skip: (page - 1) * pageSize,
            take: pageSize,
        })

        const contributorDetails: ContributorDetail[] = contributors.map((c) => {
            const metrics = {
                commits: c.totalCommits,
                prsOpened: c.totalPRs,
                prsMerged: 0,
                prsClosed: 0,
                issuesOpened: c.totalIssues,
                issuesClosed: 0,
                reviewsSubmitted: c.totalReviews,
                linesAdded: c.linesAdded,
                linesDeleted: c.linesDeleted,
            }

            return {
                id: c.id,
                username: c.username,
                avatarUrl: c.avatarUrl,
                role: c.role,
                isRepoSphereUser: c.linkedUserId !== null,
                metrics,
                activityScore: calculateScore(metrics),
                firstContributionAt: c.firstContributionAt?.toISOString() ?? null,
                lastContributionAt: c.lastContributionAt?.toISOString() ?? null,
            }
        })

        const response: ContributorListResponse = {
            contributors: contributorDetails,
            pagination: {
                page,
                pageSize,
                total,
            },
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error fetching contributors:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to fetch contributors' } },
            { status: 500 }
        )
    }
}
