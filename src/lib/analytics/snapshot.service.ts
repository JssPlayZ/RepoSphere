/**
 * Snapshot Service
 * Manages contribution snapshots for time-series analytics
 */

import prisma from '@/lib/prisma'
import { PeriodType } from '@prisma/client'
import { ContributionMetrics, SnapshotParams, TimelineDataPoint } from './types'
import { createEmptyMetrics } from './scoring.service'

/**
 * Get period boundary date based on period type
 */
export function getPeriodBoundary(date: Date, periodType: PeriodType): Date {
    const d = new Date(date)

    switch (periodType) {
        case 'daily':
            d.setHours(0, 0, 0, 0)
            return d

        case 'weekly':
            // Start of week (Monday)
            const day = d.getDay()
            const diff = d.getDate() - day + (day === 0 ? -6 : 1)
            d.setDate(diff)
            d.setHours(0, 0, 0, 0)
            return d

        case 'monthly':
            d.setDate(1)
            d.setHours(0, 0, 0, 0)
            return d
    }
}

/**
 * Create or update a contribution snapshot
 */
export async function upsertSnapshot(params: SnapshotParams): Promise<void> {
    const { repositoryId, contributorId, snapshotDate, periodType, metrics } = params

    await prisma.contributionSnapshot.upsert({
        where: {
            repositoryId_contributorId_snapshotDate_periodType: {
                repositoryId,
                contributorId: contributorId ?? '',
                snapshotDate,
                periodType,
            },
        },
        update: {
            commits: metrics.commits,
            prsOpened: metrics.prsOpened,
            prsMerged: metrics.prsMerged,
            prsClosed: metrics.prsClosed,
            issuesOpened: metrics.issuesOpened,
            issuesClosed: metrics.issuesClosed,
            reviewsSubmitted: metrics.reviewsSubmitted,
            linesAdded: metrics.linesAdded,
            linesDeleted: metrics.linesDeleted,
        },
        create: {
            repositoryId,
            contributorId,
            snapshotDate,
            periodType,
            commits: metrics.commits,
            prsOpened: metrics.prsOpened,
            prsMerged: metrics.prsMerged,
            prsClosed: metrics.prsClosed,
            issuesOpened: metrics.issuesOpened,
            issuesClosed: metrics.issuesClosed,
            reviewsSubmitted: metrics.reviewsSubmitted,
            linesAdded: metrics.linesAdded,
            linesDeleted: metrics.linesDeleted,
        },
    })
}

/**
 * Get aggregated metrics for a repository in a date range
 */
export async function getRepositoryMetrics(
    repositoryId: string,
    periodType: PeriodType,
    startDate: Date,
    endDate: Date
): Promise<ContributionMetrics> {
    const snapshots = await prisma.contributionSnapshot.findMany({
        where: {
            repositoryId,
            periodType,
            contributorId: null, // Repo-wide snapshots
            snapshotDate: {
                gte: startDate,
                lte: endDate,
            },
        },
    })

    if (snapshots.length === 0) {
        return createEmptyMetrics()
    }

    // Aggregate all snapshots
    return snapshots.reduce(
        (acc, snapshot) => ({
            commits: acc.commits + snapshot.commits,
            prsOpened: acc.prsOpened + snapshot.prsOpened,
            prsMerged: acc.prsMerged + snapshot.prsMerged,
            prsClosed: acc.prsClosed + snapshot.prsClosed,
            issuesOpened: acc.issuesOpened + snapshot.issuesOpened,
            issuesClosed: acc.issuesClosed + snapshot.issuesClosed,
            reviewsSubmitted: acc.reviewsSubmitted + snapshot.reviewsSubmitted,
            linesAdded: acc.linesAdded + snapshot.linesAdded,
            linesDeleted: acc.linesDeleted + snapshot.linesDeleted,
        }),
        createEmptyMetrics()
    )
}

/**
 * Get activity timeline for a repository
 */
export async function getActivityTimeline(
    repositoryId: string,
    periodType: PeriodType,
    startDate: Date,
    endDate: Date
): Promise<TimelineDataPoint[]> {
    const snapshots = await prisma.contributionSnapshot.findMany({
        where: {
            repositoryId,
            periodType,
            contributorId: null, // Repo-wide snapshots
            snapshotDate: {
                gte: startDate,
                lte: endDate,
            },
        },
        orderBy: {
            snapshotDate: 'asc',
        },
    })

    return snapshots.map((snapshot) => ({
        date: snapshot.snapshotDate,
        commits: snapshot.commits,
        prsOpened: snapshot.prsOpened,
        prsMerged: snapshot.prsMerged,
        issuesOpened: snapshot.issuesOpened,
        issuesClosed: snapshot.issuesClosed,
        reviewsSubmitted: snapshot.reviewsSubmitted,
    }))
}

/**
 * Get contributor metrics from snapshots
 */
export async function getContributorMetrics(
    repositoryId: string,
    contributorId: string,
    periodType: PeriodType,
    startDate: Date,
    endDate: Date
): Promise<ContributionMetrics> {
    const snapshots = await prisma.contributionSnapshot.findMany({
        where: {
            repositoryId,
            contributorId,
            periodType,
            snapshotDate: {
                gte: startDate,
                lte: endDate,
            },
        },
    })

    if (snapshots.length === 0) {
        return createEmptyMetrics()
    }

    return snapshots.reduce(
        (acc, snapshot) => ({
            commits: acc.commits + snapshot.commits,
            prsOpened: acc.prsOpened + snapshot.prsOpened,
            prsMerged: acc.prsMerged + snapshot.prsMerged,
            prsClosed: acc.prsClosed + snapshot.prsClosed,
            issuesOpened: acc.issuesOpened + snapshot.issuesOpened,
            issuesClosed: acc.issuesClosed + snapshot.issuesClosed,
            reviewsSubmitted: acc.reviewsSubmitted + snapshot.reviewsSubmitted,
            linesAdded: acc.linesAdded + snapshot.linesAdded,
            linesDeleted: acc.linesDeleted + snapshot.linesDeleted,
        }),
        createEmptyMetrics()
    )
}
