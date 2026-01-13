/**
 * Dashboard API
 * GET /api/dashboard - Get user's dashboard summary
 */

import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import type { DashboardResponse, ErrorResponse } from '@/lib/types/api'

export async function GET() {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'unauthorized', message: 'Not authenticated' } },
                { status: 401 }
            )
        }

        // Get user
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
        })

        if (!user) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'not_found', message: 'User not found' } },
                { status: 404 }
            )
        }

        // Get repository count
        const totalRepositories = await prisma.connectedRepository.count({
            where: { userId: session.userId },
        })

        // Get total contributors across all repos
        const totalContributors = await prisma.contributor.count({
            where: {
                repository: {
                    userId: session.userId,
                },
            },
        })

        // Get this month's date range
        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

        // Get monthly stats from snapshots
        const monthlySnapshots = await prisma.contributionSnapshot.aggregate({
            where: {
                repository: {
                    userId: session.userId,
                },
                periodType: 'daily',
                snapshotDate: {
                    gte: startOfMonth,
                },
                contributorId: null, // Repo-wide snapshots
            },
            _sum: {
                commits: true,
                prsOpened: true,
            },
        })

        // Get recent activity
        const recentActivity = await prisma.activityLog.findMany({
            where: {
                repository: {
                    userId: session.userId,
                },
            },
            orderBy: { occurredAt: 'desc' },
            take: 10,
            include: {
                repository: {
                    select: { fullName: true },
                },
            },
        })

        const response: DashboardResponse = {
            user: {
                id: user.id,
                username: user.username,
                avatarUrl: user.avatarUrl,
            },
            stats: {
                totalRepositories,
                totalContributors,
                totalCommitsThisMonth: monthlySnapshots._sum.commits ?? 0,
                totalPRsThisMonth: monthlySnapshots._sum.prsOpened ?? 0,
            },
            recentActivity: recentActivity.map((log) => ({
                id: log.id,
                eventType: log.eventType,
                repositoryName: log.repository?.fullName ?? 'Unknown',
                message: `${log.eventType.replace('_', ' ')} event`,
                occurredAt: log.occurredAt.toISOString(),
            })),
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error fetching dashboard:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to fetch dashboard' } },
            { status: 500 }
        )
    }
}
