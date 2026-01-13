/**
 * Dashboard Page
 * Main dashboard with stats, activity, and repo list
 */

import { getSession } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { StatsCard, ActivityFeed, RepoCard } from '@/components/dashboard'
import { IconRepo, IconUsers, IconCommit, IconPullRequest } from '@/components/ui'
import { Card, CardHeader, CardContent, Button } from '@/components/ui'
import Link from 'next/link'

async function getDashboardData(userId: string) {
    // Get repositories
    const repositories = await prisma.connectedRepository.findMany({
        where: { userId },
        orderBy: { connectedAt: 'desc' },
        take: 5,
        include: {
            _count: {
                select: { contributors: true },
            },
        },
    })

    // Get stats
    const totalRepositories = await prisma.connectedRepository.count({
        where: { userId },
    })

    const totalContributors = await prisma.contributor.count({
        where: {
            repository: { userId },
        },
    })

    // Get monthly stats
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const monthlyStats = await prisma.contributionSnapshot.aggregate({
        where: {
            repository: { userId },
            periodType: 'daily',
            snapshotDate: { gte: startOfMonth },
            contributorId: null,
        },
        _sum: {
            commits: true,
            prsOpened: true,
        },
    })

    // Get recent activity
    const recentActivity = await prisma.activityLog.findMany({
        where: {
            repository: { userId },
        },
        orderBy: { occurredAt: 'desc' },
        take: 8,
        include: {
            repository: {
                select: { fullName: true },
            },
        },
    })

    return {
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
        stats: {
            totalRepositories,
            totalContributors,
            totalCommitsThisMonth: monthlyStats._sum.commits ?? 0,
            totalPRsThisMonth: monthlyStats._sum.prsOpened ?? 0,
        },
        recentActivity: recentActivity.map((log) => ({
            id: log.id,
            eventType: log.eventType,
            repositoryName: log.repository?.fullName ?? 'Unknown',
            message: `${log.eventType} event`,
            occurredAt: log.occurredAt.toISOString(),
        })),
    }
}

export default async function DashboardPage() {
    const session = await getSession()
    if (!session) return null

    const data = await getDashboardData(session.userId)

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-semibold text-[var(--foreground)]">Dashboard</h1>
                <p className="text-[var(--foreground-muted)] mt-1">
                    Overview of your connected repositories and activity
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                    title="Repositories"
                    value={data.stats.totalRepositories}
                    icon={<IconRepo size={24} />}
                />
                <StatsCard
                    title="Contributors"
                    value={data.stats.totalContributors}
                    icon={<IconUsers size={24} />}
                />
                <StatsCard
                    title="Commits (This Month)"
                    value={data.stats.totalCommitsThisMonth}
                    icon={<IconCommit size={24} />}
                />
                <StatsCard
                    title="PRs (This Month)"
                    value={data.stats.totalPRsThisMonth}
                    icon={<IconPullRequest size={24} />}
                />
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Repositories */}
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <h3 className="text-lg font-semibold text-[var(--foreground)]">
                                Repositories
                            </h3>
                            <Link href="/repos">
                                <Button variant="ghost" size="sm">View all</Button>
                            </Link>
                        </CardHeader>
                        <CardContent className="p-4 space-y-3">
                            {data.repositories.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-[var(--foreground-muted)] mb-4">
                                        No repositories connected yet
                                    </p>
                                    <Link href="/repos">
                                        <Button>Connect Repository</Button>
                                    </Link>
                                </div>
                            ) : (
                                data.repositories.map((repo) => (
                                    <RepoCard key={repo.id} repo={repo} />
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Activity Feed */}
                <div>
                    <ActivityFeed activities={data.recentActivity} />
                </div>
            </div>
        </div>
    )
}
