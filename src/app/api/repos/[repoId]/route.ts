/**
 * Repository Detail API
 * GET /api/repos/[repoId] - Get repository overview
 * POST /api/repos/[repoId]/sync - Trigger sync
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { getContributorLeaderboard, syncRepositoryContributions } from '@/lib/analytics'
import type { RepositoryOverviewResponse, ErrorResponse } from '@/lib/types/api'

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

        // Get repository with stats
        const repository = await prisma.connectedRepository.findFirst({
            where: {
                id: repoId,
                userId: session.userId,
            },
            include: {
                _count: {
                    select: {
                        contributors: true,
                        activityLogs: true,
                    },
                },
            },
        })

        if (!repository) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'not_found', message: 'Repository not found' } },
                { status: 404 }
            )
        }

        // Get aggregated contributor stats
        const contributorStats = await prisma.contributor.aggregate({
            where: { repositoryId: repoId },
            _sum: {
                totalCommits: true,
                totalPRs: true,
                totalIssues: true,
            },
        })

        // Get top contributors
        const topContributors = await getContributorLeaderboard(repoId, 5)

        // Get recent activity
        const recentActivity = await prisma.activityLog.findMany({
            where: { repositoryId: repoId },
            orderBy: { occurredAt: 'desc' },
            take: 10,
        })

        const response: RepositoryOverviewResponse = {
            repository: {
                id: repository.id,
                fullName: repository.fullName,
                name: repository.name,
                description: repository.description,
                language: repository.language,
                defaultBranch: repository.defaultBranch,
                isPrivate: repository.isPrivate,
                starCount: repository.starCount,
                forkCount: repository.forkCount,
                connectedAt: repository.connectedAt.toISOString(),
                lastSyncedAt: repository.lastSyncedAt?.toISOString() ?? null,
            },
            stats: {
                totalContributors: repository._count.contributors,
                totalCommits: contributorStats._sum.totalCommits ?? 0,
                totalPRs: contributorStats._sum.totalPRs ?? 0,
                totalIssues: contributorStats._sum.totalIssues ?? 0,
                openIssues: 0, // Would need to query GitHub for live data
                openPRs: 0,
            },
            topContributors: topContributors.map((c) => ({
                id: c.contributorId,
                username: c.username,
                avatarUrl: c.avatarUrl,
                activityScore: c.score,
            })),
            recentActivity: recentActivity.map((log) => ({
                id: log.id,
                eventType: log.eventType,
                repositoryName: repository.fullName,
                message: `${log.eventType} event`,
                occurredAt: log.occurredAt.toISOString(),
            })),
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error fetching repository:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to fetch repository' } },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'unauthorized', message: 'Not authenticated' } },
                { status: 401 }
            )
        }

        const { repoId } = await params

        // Verify ownership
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

        // Trigger sync (async)
        syncRepositoryContributions(session.userId, repoId).catch((error) => {
            console.error('Sync error:', error)
        })

        return NextResponse.json({ message: 'Sync started', status: 'syncing' })
    } catch (error) {
        console.error('Error triggering sync:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to trigger sync' } },
            { status: 500 }
        )
    }
}
