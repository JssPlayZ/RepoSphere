/**
 * Repository Sync API
 * POST /api/repos/[repoId]/sync - Trigger repository sync
 * GET /api/repos/[repoId]/sync - Get sync status
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { createGitHubClient, createRestService, createGraphQLService } from '@/lib/github'
import { upsertSnapshot, getPeriodBoundary } from '@/lib/analytics'
import type { ErrorResponse } from '@/lib/types/api'

interface RouteParams {
    params: Promise<{ repoId: string }>
}

// Get sync status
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

        const repository = await prisma.connectedRepository.findFirst({
            where: {
                id: repoId,
                userId: session.userId,
            },
            select: {
                syncStatus: true,
                lastSyncedAt: true,
                _count: {
                    select: { contributors: true },
                },
            },
        })

        if (!repository) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'not_found', message: 'Repository not found' } },
                { status: 404 }
            )
        }

        return NextResponse.json({
            status: repository.syncStatus,
            lastSyncedAt: repository.lastSyncedAt?.toISOString() ?? null,
            contributorCount: repository._count.contributors,
        })
    } catch (error) {
        console.error('Error getting sync status:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to get sync status' } },
            { status: 500 }
        )
    }
}

// Trigger sync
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

        // Verify ownership and get repository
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

        // Check if already syncing
        if (repository.syncStatus === 'syncing') {
            return NextResponse.json({
                status: 'syncing',
                message: 'Sync already in progress',
            })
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

        // Update status to syncing
        await prisma.connectedRepository.update({
            where: { id: repoId },
            data: { syncStatus: 'syncing' },
        })

        // Log sync start activity
        await prisma.activityLog.create({
            data: {
                repositoryId: repoId,
                userId: session.userId,
                eventType: 'repo_synced',
                eventSource: 'internal',
                occurredAt: new Date(),
                payload: { action: 'sync_started' },
            },
        })

        // Start sync (runs synchronously for now, could be async with queue later)
        try {
            const [owner, repoName] = repository.fullName.split('/')
            const client = createGitHubClient(user.accessToken, user.id)
            const restService = createRestService(client)
            const graphqlService = createGraphQLService(user.accessToken, user.id)

            // Fetch GitHub data
            console.log(`[Sync] Starting sync for ${repository.fullName}`)

            // 1. Fetch repository metadata and update
            const githubRepo = await restService.getRepository(owner, repoName)
            await prisma.connectedRepository.update({
                where: { id: repoId },
                data: {
                    name: githubRepo.name,
                    description: githubRepo.description,
                    language: githubRepo.language,
                    starCount: githubRepo.stargazers_count,
                    forkCount: githubRepo.forks_count,
                    defaultBranch: githubRepo.default_branch,
                },
            })
            console.log(`[Sync] Updated repository metadata`)

            // 2. Fetch contributors
            const contributors = await restService.getAllContributors(owner, repoName)
            console.log(`[Sync] Found ${contributors.length} contributors`)

            // 3. Fetch PRs and Issues for metrics
            const pullRequests = await restService.getAllPullRequests(owner, repoName)
            const issues = await restService.getAllIssues(owner, repoName)
            console.log(`[Sync] Found ${pullRequests.length} PRs, ${issues.length} issues`)

            // 4. Get contribution stats via GraphQL
            const stats = await graphqlService.getContributionStats(owner, repoName)
            console.log(`[Sync] GraphQL stats: ${stats.totalCommits} commits, ${stats.totalPullRequests} PRs`)

            // 5. Process and store contributors
            let totalCommits = 0
            let totalPRs = 0
            let totalIssues = 0

            for (const ghContributor of contributors) {
                const contributorPRs = pullRequests.filter(pr => pr.user.id === ghContributor.id)
                const contributorIssues = issues.filter(issue => issue.user.id === ghContributor.id)

                const prsOpened = contributorPRs.length
                const prsMerged = contributorPRs.filter(pr => pr.merged_at).length
                const issuesOpened = contributorIssues.length
                const issuesClosed = contributorIssues.filter(issue => issue.closed_at).length

                totalCommits += ghContributor.contributions
                totalPRs += prsOpened
                totalIssues += issuesOpened

                // Check if contributor is a RepoSphere user
                const linkedUser = await prisma.user.findFirst({
                    where: { githubId: ghContributor.id.toString() },
                })

                // Upsert contributor
                await prisma.contributor.upsert({
                    where: {
                        repositoryId_githubUserId: {
                            repositoryId: repoId,
                            githubUserId: ghContributor.id.toString(),
                        },
                    },
                    update: {
                        username: ghContributor.login,
                        avatarUrl: ghContributor.avatar_url,
                        linkedUserId: linkedUser?.id,
                        totalCommits: ghContributor.contributions,
                        totalPRs: prsOpened,
                        totalIssues: issuesOpened,
                        lastContributionAt: new Date(),
                    },
                    create: {
                        repositoryId: repoId,
                        githubUserId: ghContributor.id.toString(),
                        username: ghContributor.login,
                        avatarUrl: ghContributor.avatar_url,
                        linkedUserId: linkedUser?.id,
                        totalCommits: ghContributor.contributions,
                        totalPRs: prsOpened,
                        totalIssues: issuesOpened,
                        firstContributionAt: new Date(),
                        lastContributionAt: new Date(),
                    },
                })
            }

            console.log(`[Sync] Stored ${contributors.length} contributors`)

            // 6. Create analytics snapshot
            const today = getPeriodBoundary(new Date(), 'daily')
            await upsertSnapshot({
                repositoryId: repoId,
                contributorId: null,
                snapshotDate: today,
                periodType: 'daily',
                metrics: {
                    commits: totalCommits,
                    prsOpened: totalPRs,
                    prsMerged: pullRequests.filter(pr => pr.merged_at).length,
                    prsClosed: pullRequests.filter(pr => pr.closed_at && !pr.merged_at).length,
                    issuesOpened: totalIssues,
                    issuesClosed: issues.filter(issue => issue.closed_at).length,
                    reviewsSubmitted: 0,
                    linesAdded: 0,
                    linesDeleted: 0,
                },
            })
            console.log(`[Sync] Created analytics snapshot`)

            // 7. Update repository status to synced
            await prisma.connectedRepository.update({
                where: { id: repoId },
                data: {
                    syncStatus: 'synced',
                    lastSyncedAt: new Date(),
                },
            })

            // Log sync complete activity
            await prisma.activityLog.create({
                data: {
                    repositoryId: repoId,
                    userId: session.userId,
                    eventType: 'repo_synced',
                    eventSource: 'internal',
                    occurredAt: new Date(),
                    payload: {
                        action: 'sync_completed',
                        contributors: contributors.length,
                        commits: totalCommits,
                        prs: totalPRs,
                        issues: totalIssues,
                    },
                },
            })

            console.log(`[Sync] Completed sync for ${repository.fullName}`)

            return NextResponse.json({
                status: 'synced',
                message: 'Sync completed successfully',
                stats: {
                    contributors: contributors.length,
                    commits: totalCommits,
                    pullRequests: totalPRs,
                    issues: totalIssues,
                },
            })
        } catch (syncError) {
            console.error('[Sync] Error:', syncError)

            // Update status to error
            await prisma.connectedRepository.update({
                where: { id: repoId },
                data: { syncStatus: 'error' },
            })

            // Log sync error
            await prisma.activityLog.create({
                data: {
                    repositoryId: repoId,
                    userId: session.userId,
                    eventType: 'repo_synced',
                    eventSource: 'internal',
                    occurredAt: new Date(),
                    payload: {
                        action: 'sync_failed',
                        error: syncError instanceof Error ? syncError.message : 'Unknown error',
                    },
                },
            })

            return NextResponse.json<ErrorResponse>(
                {
                    error: {
                        code: 'sync_failed',
                        message: syncError instanceof Error ? syncError.message : 'Sync failed',
                    },
                },
                { status: 500 }
            )
        }
    } catch (error) {
        console.error('Error triggering sync:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to trigger sync' } },
            { status: 500 }
        )
    }
}
