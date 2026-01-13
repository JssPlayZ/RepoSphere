/**
 * Repositories List API
 * GET /api/repos - List user's connected repositories
 * POST /api/repos - Connect a new repository
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { createGitHubClient, createRestService } from '@/lib/github'
import type { RepositoryListResponse, ErrorResponse } from '@/lib/types/api'

export async function GET(request: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'unauthorized', message: 'Not authenticated' } },
                { status: 401 }
            )
        }

        const searchParams = request.nextUrl.searchParams
        const page = parseInt(searchParams.get('page') || '1', 10)
        const pageSize = parseInt(searchParams.get('pageSize') || '20', 10)

        // Get total count
        const total = await prisma.connectedRepository.count({
            where: { userId: session.userId },
        })

        // Get paginated repositories with contributor count
        const repositories = await prisma.connectedRepository.findMany({
            where: { userId: session.userId },
            orderBy: { connectedAt: 'desc' },
            skip: (page - 1) * pageSize,
            take: pageSize,
            include: {
                _count: {
                    select: { contributors: true },
                },
            },
        })

        const response: RepositoryListResponse = {
            repositories: repositories.map((repo) => ({
                id: repo.id,
                fullName: repo.fullName,
                name: repo.name,
                description: repo.description,
                language: repo.language,
                isPrivate: repo.isPrivate,
                starCount: repo.starCount,
                forkCount: repo.forkCount,
                contributorCount: repo._count.contributors,
                lastSyncedAt: repo.lastSyncedAt?.toISOString() ?? null,
                syncStatus: repo.syncStatus,
            })),
            pagination: {
                page,
                pageSize,
                total,
            },
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error fetching repositories:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to fetch repositories' } },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'unauthorized', message: 'Not authenticated' } },
                { status: 401 }
            )
        }

        const body = await request.json()
        const { fullName } = body

        if (!fullName || typeof fullName !== 'string') {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'bad_request', message: 'fullName is required' } },
                { status: 400 }
            )
        }

        const [owner, repoName] = fullName.split('/')
        if (!owner || !repoName) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'bad_request', message: 'fullName must be in owner/repo format' } },
                { status: 400 }
            )
        }

        // Get user's access token
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
        })

        if (!user) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'unauthorized', message: 'User not found' } },
                { status: 401 }
            )
        }

        // Fetch repository from GitHub
        const client = createGitHubClient(user.accessToken, user.id)
        const restService = createRestService(client)
        const githubRepo = await restService.getRepository(owner, repoName)

        // Create connected repository
        const repository = await prisma.connectedRepository.upsert({
            where: {
                userId_githubRepoId: {
                    userId: session.userId,
                    githubRepoId: githubRepo.id.toString(),
                },
            },
            update: {
                fullName: githubRepo.full_name,
                name: githubRepo.name,
                description: githubRepo.description,
                isPrivate: githubRepo.private,
                defaultBranch: githubRepo.default_branch,
                language: githubRepo.language,
                starCount: githubRepo.stargazers_count,
                forkCount: githubRepo.forks_count,
            },
            create: {
                userId: session.userId,
                githubRepoId: githubRepo.id.toString(),
                fullName: githubRepo.full_name,
                name: githubRepo.name,
                description: githubRepo.description,
                isPrivate: githubRepo.private,
                defaultBranch: githubRepo.default_branch,
                language: githubRepo.language,
                starCount: githubRepo.stargazers_count,
                forkCount: githubRepo.forks_count,
            },
        })

        return NextResponse.json({ repository }, { status: 201 })
    } catch (error) {
        console.error('Error connecting repository:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to connect repository' } },
            { status: 500 }
        )
    }
}
