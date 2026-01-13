/**
 * Repository Detail Page
 * Shows repo overview, contributors, stats, and activity charts
 */

import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { calculateScore } from '@/lib/analytics'
import { Card, CardHeader, CardContent, Badge, Button } from '@/components/ui'
import { IconStar, IconFork, IconUsers, IconCommit, IconPullRequest, IconActivity } from '@/components/ui'
import { StatsCard } from '@/components/dashboard'
import { SyncButton, ContributorsLeaderboard, ActivityChart, ContributorsChart } from '@/components/repo'

interface PageProps {
    params: Promise<{ repoId: string }>
}

async function getRepositoryData(userId: string, repoId: string) {
    const repository = await prisma.connectedRepository.findFirst({
        where: {
            id: repoId,
            userId,
        },
        include: {
            contributors: {
                orderBy: { totalCommits: 'desc' },
            },
            _count: {
                select: { contributors: true },
            },
        },
    })

    if (!repository) return null

    // Get activity snapshots for chart
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const snapshots = await prisma.contributionSnapshot.findMany({
        where: {
            repositoryId: repoId,
            contributorId: null,
            periodType: 'daily',
            snapshotDate: { gte: thirtyDaysAgo },
        },
        orderBy: { snapshotDate: 'asc' },
    })

    // Calculate aggregated stats
    const stats = repository.contributors.reduce(
        (acc, c) => ({
            totalCommits: acc.totalCommits + c.totalCommits,
            totalPRs: acc.totalPRs + c.totalPRs,
            totalIssues: acc.totalIssues + c.totalIssues,
            totalReviews: acc.totalReviews + c.totalReviews,
        }),
        { totalCommits: 0, totalPRs: 0, totalIssues: 0, totalReviews: 0 }
    )

    return {
        repository,
        stats,
        snapshots,
    }
}

export default async function RepositoryDetailPage({ params }: PageProps) {
    const session = await getSession()
    if (!session) return null

    const { repoId } = await params
    const data = await getRepositoryData(session.userId, repoId)

    if (!data) {
        notFound()
    }

    const { repository, stats, snapshots } = data

    // Prepare contributors for leaderboard
    const leaderboardData = repository.contributors.map((c, index) => ({
        id: c.id,
        username: c.username,
        avatarUrl: c.avatarUrl,
        commits: c.totalCommits,
        prs: c.totalPRs,
        issues: c.totalIssues,
        score: calculateScore({
            commits: c.totalCommits,
            prsOpened: c.totalPRs,
            prsMerged: 0,
            prsClosed: 0,
            issuesOpened: c.totalIssues,
            issuesClosed: 0,
            reviewsSubmitted: c.totalReviews,
            linesAdded: c.linesAdded,
            linesDeleted: c.linesDeleted,
        }),
        rank: index + 1,
    }))

    // Prepare chart data
    const activityData = snapshots.map((s) => ({
        date: s.snapshotDate.toISOString().split('T')[0],
        commits: s.commits,
        prsOpened: s.prsOpened,
        issuesOpened: s.issuesOpened,
    }))

    const contributorChartData = repository.contributors.slice(0, 8).map((c) => ({
        username: c.username,
        commits: c.totalCommits,
        prs: c.totalPRs,
        issues: c.totalIssues,
    }))

    const syncStatusBadge: Record<string, { variant: 'default' | 'success' | 'warning' | 'error' | 'info'; label: string }> = {
        pending: { variant: 'warning', label: 'Pending Sync' },
        syncing: { variant: 'info', label: 'Syncing...' },
        synced: { variant: 'success', label: 'Synced' },
        error: { variant: 'error', label: 'Sync Error' },
    }

    const status = syncStatusBadge[repository.syncStatus] || syncStatusBadge.pending

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <Link
                            href="/repos"
                            className="text-[var(--foreground-muted)] hover:text-[var(--foreground)] transition-colors"
                        >
                            Repositories
                        </Link>
                        <span className="text-[var(--foreground-subtle)]">/</span>
                    </div>
                    <h1 className="text-2xl font-semibold text-[var(--foreground)]">
                        {repository.fullName}
                    </h1>
                    {repository.description && (
                        <p className="text-[var(--foreground-muted)] mt-1">
                            {repository.description}
                        </p>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-sm text-[var(--foreground-subtle)]">
                        {repository.language && (
                            <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                                {repository.language}
                            </span>
                        )}
                        <span className="flex items-center gap-1">
                            <IconStar size={14} />
                            {repository.starCount.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                            <IconFork size={14} />
                            {repository.forkCount.toLocaleString()}
                        </span>
                        {repository.isPrivate && (
                            <Badge variant="default">Private</Badge>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <SyncButton repoId={repository.id} status={repository.syncStatus} size="md" />
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                    title="Contributors"
                    value={repository._count.contributors}
                    icon={<IconUsers size={24} />}
                />
                <StatsCard
                    title="Total Commits"
                    value={stats.totalCommits}
                    icon={<IconCommit size={24} />}
                />
                <StatsCard
                    title="Pull Requests"
                    value={stats.totalPRs}
                    icon={<IconPullRequest size={24} />}
                />
                <StatsCard
                    title="Issues"
                    value={stats.totalIssues}
                    icon={<IconActivity size={24} />}
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Activity Timeline */}
                <Card>
                    <CardHeader>
                        <h3 className="text-lg font-semibold text-[var(--foreground)]">
                            Activity (Last 30 Days)
                        </h3>
                    </CardHeader>
                    <CardContent>
                        <ActivityChart data={activityData} />
                    </CardContent>
                </Card>

                {/* Contributors Chart */}
                <Card>
                    <CardHeader>
                        <h3 className="text-lg font-semibold text-[var(--foreground)]">
                            Top Contributors
                        </h3>
                    </CardHeader>
                    <CardContent>
                        <ContributorsChart data={contributorChartData} />
                    </CardContent>
                </Card>
            </div>

            {/* Contributors Leaderboard */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <h3 className="text-lg font-semibold text-[var(--foreground)]">
                        Contributors ({repository._count.contributors})
                    </h3>
                </CardHeader>
                <CardContent>
                    <ContributorsLeaderboard contributors={leaderboardData.slice(0, 10)} />
                </CardContent>
            </Card>

            {/* Last Synced Info */}
            {repository.lastSyncedAt && (
                <p className="text-sm text-[var(--foreground-subtle)] text-center">
                    Last synced: {repository.lastSyncedAt.toLocaleString()}
                </p>
            )}
        </div>
    )
}
