/**
 * Scoring Service
 * Calculates activity scores for contributors
 * 
 * Note: Score indicates activity level, not performance evaluation
 */

import { ContributionMetrics, SCORING_WEIGHTS } from './types'

/**
 * Calculate activity score from contribution metrics
 */
export function calculateScore(metrics: ContributionMetrics): number {
    return (
        metrics.commits * SCORING_WEIGHTS.commits +
        metrics.prsMerged * SCORING_WEIGHTS.prsMerged +
        metrics.prsOpened * SCORING_WEIGHTS.prsOpened +
        metrics.issuesOpened * SCORING_WEIGHTS.issuesOpened +
        metrics.issuesClosed * SCORING_WEIGHTS.issuesClosed +
        metrics.reviewsSubmitted * SCORING_WEIGHTS.reviewsSubmitted
    )
}

/**
 * Create empty metrics object
 */
export function createEmptyMetrics(): ContributionMetrics {
    return {
        commits: 0,
        prsOpened: 0,
        prsMerged: 0,
        prsClosed: 0,
        issuesOpened: 0,
        issuesClosed: 0,
        reviewsSubmitted: 0,
        linesAdded: 0,
        linesDeleted: 0,
    }
}

/**
 * Merge multiple metrics objects
 */
export function mergeMetrics(...metricsList: ContributionMetrics[]): ContributionMetrics {
    const result = createEmptyMetrics()

    for (const metrics of metricsList) {
        result.commits += metrics.commits
        result.prsOpened += metrics.prsOpened
        result.prsMerged += metrics.prsMerged
        result.prsClosed += metrics.prsClosed
        result.issuesOpened += metrics.issuesOpened
        result.issuesClosed += metrics.issuesClosed
        result.reviewsSubmitted += metrics.reviewsSubmitted
        result.linesAdded += metrics.linesAdded
        result.linesDeleted += metrics.linesDeleted
    }

    return result
}
