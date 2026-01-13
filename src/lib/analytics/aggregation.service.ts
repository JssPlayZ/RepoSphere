/**
 * Aggregation Service
 * Aggregates GitHub data into contribution metrics
 */

import prisma from '@/lib/prisma'
import { createGitHubClient, createRestService } from '@/lib/github'
import { ContributionMetrics, ContributorScore } from './types'
import { calculateScore, createEmptyMetrics } from './scoring.service'
import { upsertSnapshot, getPeriodBoundary } from './snapshot.service'
import { PeriodType } from '@prisma/client'

/**
 * Sync contributions for a repository from GitHub
 */
export async function syncRepositoryContributions(
    userId: string,
    repositoryId: string
): Promise<void> {
    // Get user and repository
    const user = await prisma.user.findUnique({ where: { id: userId } })
    const repo = await prisma.connectedRepository.findUnique({
        where: { id: repositoryId },
    })

    if (!user || !repo) {
        throw new Error('User or repository not found')
    }

    // Update sync status
    await prisma.connectedRepository.update({
        where: { id: repositoryId },
        data: { syncStatus: 'syncing' },
    })

    try {
        const [owner, repoName] = repo.fullName.split('/')
        const client = createGitHubClient(user.accessToken, userId)
        const restService = createRestService(client)

        // Fetch contributors from GitHub
        const githubContributors = await restService.getAllContributors(owner, repoName)

        // Fetch PRs and issues for detailed metrics
        const pullRequests = await restService.getAllPullRequests(owner, repoName)
        const issues = await restService.getAllIssues(owner, repoName)

        // Process each contributor
        for (const ghContributor of githubContributors) {
            // Calculate metrics for this contributor
            const contributorPRs = pullRequests.filter(
                (pr) => pr.user.id === ghContributor.id
            )
            const contributorIssues = issues.filter(
                (issue) => issue.user.id === ghContributor.id
            )

            const prsOpened = contributorPRs.length
            const prsMerged = contributorPRs.filter((pr) => pr.merged_at).length
            const prsClosed = contributorPRs.filter(
                (pr) => pr.closed_at && !pr.merged_at
            ).length
            const issuesOpened = contributorIssues.length
            const issuesClosed = contributorIssues.filter(
                (issue) => issue.closed_at
            ).length

            // Check if contributor is a RepoSphere user
            const linkedUser = await prisma.user.findFirst({
                where: { githubId: ghContributor.id.toString() },
            })

            // Upsert contributor
            await prisma.contributor.upsert({
                where: {
                    repositoryId_githubUserId: {
                        repositoryId,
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
                    repositoryId,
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

        // Create daily snapshot for repository
        const today = getPeriodBoundary(new Date(), 'daily')
        const repoMetrics = await aggregateRepositoryMetrics(repositoryId)

        await upsertSnapshot({
            repositoryId,
            contributorId: null,
            snapshotDate: today,
            periodType: 'daily',
            metrics: repoMetrics,
        })

        // Update sync status
        await prisma.connectedRepository.update({
            where: { id: repositoryId },
            data: {
                syncStatus: 'synced',
                lastSyncedAt: new Date(),
            },
        })
    } catch (error) {
        // Update sync status to error
        await prisma.connectedRepository.update({
            where: { id: repositoryId },
            data: { syncStatus: 'error' },
        })
        throw error
    }
}

/**
 * Aggregate metrics from all contributors for a repository
 */
export async function aggregateRepositoryMetrics(
    repositoryId: string
): Promise<ContributionMetrics> {
    const contributors = await prisma.contributor.findMany({
        where: { repositoryId },
    })

    if (contributors.length === 0) {
        return createEmptyMetrics()
    }

    return contributors.reduce(
        (acc, contributor) => ({
            commits: acc.commits + contributor.totalCommits,
            prsOpened: acc.prsOpened + contributor.totalPRs,
            prsMerged: acc.prsMerged, // We don't track this separately yet
            prsClosed: acc.prsClosed,
            issuesOpened: acc.issuesOpened + contributor.totalIssues,
            issuesClosed: acc.issuesClosed,
            reviewsSubmitted: acc.reviewsSubmitted + contributor.totalReviews,
            linesAdded: acc.linesAdded + contributor.linesAdded,
            linesDeleted: acc.linesDeleted + contributor.linesDeleted,
        }),
        createEmptyMetrics()
    )
}

/**
 * Get contributor leaderboard for a repository
 */
export async function getContributorLeaderboard(
    repositoryId: string,
    limit: number = 10
): Promise<ContributorScore[]> {
    const contributors = await prisma.contributor.findMany({
        where: { repositoryId },
        orderBy: { totalCommits: 'desc' },
    })

    // Calculate scores and sort
    const scored = contributors.map((contributor) => {
        const metrics: ContributionMetrics = {
            commits: contributor.totalCommits,
            prsOpened: contributor.totalPRs,
            prsMerged: 0, // Not tracked separately
            prsClosed: 0,
            issuesOpened: contributor.totalIssues,
            issuesClosed: 0,
            reviewsSubmitted: contributor.totalReviews,
            linesAdded: contributor.linesAdded,
            linesDeleted: contributor.linesDeleted,
        }

        return {
            contributorId: contributor.id,
            username: contributor.username,
            avatarUrl: contributor.avatarUrl,
            score: calculateScore(metrics),
            metrics,
        }
    })

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score)

    return scored.slice(0, limit)
}
