/**
 * Contribution Analytics Types
 * Based on approved design in docs/04-contribution-analytics.md
 */

import type { PeriodType } from '@prisma/client'

// ============================================
// Contribution Metrics
// ============================================

export interface ContributionMetrics {
    commits: number
    prsOpened: number
    prsMerged: number
    prsClosed: number
    issuesOpened: number
    issuesClosed: number
    reviewsSubmitted: number
    linesAdded: number
    linesDeleted: number
}

// ============================================
// Scoring
// ============================================

/**
 * Scoring weights - static as per approved design
 * Score indicates activity level, not performance evaluation
 */
export const SCORING_WEIGHTS = {
    commits: 1,
    prsMerged: 5,
    prsOpened: 2,
    issuesOpened: 1,
    issuesClosed: 2,
    reviewsSubmitted: 3,
} as const

export interface ContributorScore {
    contributorId: string
    username: string
    avatarUrl: string | null
    score: number
    metrics: ContributionMetrics
}

// ============================================
// Aggregation
// ============================================

export interface AggregationParams {
    repositoryId: string
    contributorId?: string | null
    startDate?: Date
    endDate?: Date
}

export interface SnapshotParams {
    repositoryId: string
    contributorId: string | null
    snapshotDate: Date
    periodType: PeriodType
    metrics: ContributionMetrics
}

// ============================================
// Timeline
// ============================================

export interface TimelineDataPoint {
    date: Date
    commits: number
    prsOpened: number
    prsMerged: number
    issuesOpened: number
    issuesClosed: number
    reviewsSubmitted: number
}
