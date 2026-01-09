/**
 * RepoSphere API Types
 * Based on approved data contracts in docs/05-dashboard-contracts.md
 */

import type {
    SyncStatus,
    ContributorRole,
    EventType,
    EventSource,
    PeriodType,
} from '@prisma/client'

// Re-export Prisma enums for convenience
export { SyncStatus, ContributorRole, EventType, EventSource, PeriodType }

// ============================================
// Common Types
// ============================================

export interface PaginationParams {
    page?: number
    pageSize?: number
}

export interface PaginationMeta {
    page: number
    pageSize: number
    total: number
}

// ============================================
// User & Dashboard
// ============================================

export interface UserSummary {
    id: string
    username: string
    avatarUrl: string | null
}

export interface DashboardStats {
    totalRepositories: number
    totalContributors: number
    totalCommitsThisMonth: number
    totalPRsThisMonth: number
}

export interface DashboardResponse {
    user: UserSummary
    stats: DashboardStats
    recentActivity: ActivityItem[]
}

// ============================================
// Activity
// ============================================

export interface ActivityItem {
    id: string
    eventType: EventType
    repositoryName: string
    message: string
    occurredAt: string // ISO 8601
}

// ============================================
// Repository
// ============================================

export interface RepositorySummary {
    id: string
    fullName: string
    name: string
    description: string | null
    language: string | null
    isPrivate: boolean
    starCount: number
    forkCount: number
    contributorCount: number
    lastSyncedAt: string | null
    syncStatus: SyncStatus
}

export interface RepositoryListResponse {
    repositories: RepositorySummary[]
    pagination: PaginationMeta
}

export interface RepositoryStats {
    totalContributors: number
    totalCommits: number
    totalPRs: number
    totalIssues: number
    openIssues: number
    openPRs: number
}

export interface RepositoryDetail {
    id: string
    fullName: string
    name: string
    description: string | null
    language: string | null
    defaultBranch: string
    isPrivate: boolean
    starCount: number
    forkCount: number
    connectedAt: string
    lastSyncedAt: string | null
}

export interface RepositoryOverviewResponse {
    repository: RepositoryDetail
    stats: RepositoryStats
    topContributors: ContributorSummary[]
    recentActivity: ActivityItem[]
}

// ============================================
// Contributor
// ============================================

export interface ContributionMetrics {
    commits: number
    prsOpened: number
    prsMerged: number
    issuesOpened: number
    issuesClosed: number
    reviewsSubmitted: number
    linesAdded: number
    linesDeleted: number
}

export interface ContributorSummary {
    id: string
    username: string
    avatarUrl: string | null
    activityScore: number
}

export interface ContributorDetail {
    id: string
    username: string
    avatarUrl: string | null
    role: ContributorRole
    isRepoSphereUser: boolean
    metrics: ContributionMetrics
    activityScore: number
    firstContributionAt: string | null
    lastContributionAt: string | null
}

export interface ContributorListResponse {
    contributors: ContributorDetail[]
    pagination: PaginationMeta
}

// ============================================
// Activity Timeline
// ============================================

export interface TimelineDataPoint {
    date: string // Period start date
    commits: number
    prsOpened: number
    prsMerged: number
    issuesOpened: number
    issuesClosed: number
    reviewsSubmitted: number
}

export interface ActivityTimelineResponse {
    period: PeriodType
    startDate: string
    endDate: string
    dataPoints: TimelineDataPoint[]
}

// ============================================
// Project Health
// ============================================

export type HealthStatus = 'good' | 'warning' | 'critical'
export type TrendDirection = 'increasing' | 'stable' | 'decreasing'

export interface HealthIndicator {
    name: string
    value: number
    description: string
}

export interface ProjectHealthResponse {
    repository: {
        id: string
        fullName: string
    }
    indicators: HealthIndicator[]
    trends: {
        activityTrend: TrendDirection
        contributorTrend: TrendDirection
    }
}

// ============================================
// Error Response
// ============================================

export interface ErrorResponse {
    error: {
        code: string
        message: string
        details?: Record<string, unknown>
    }
}

export type ErrorCode =
    | 'unauthorized'
    | 'forbidden'
    | 'not_found'
    | 'rate_limited'
    | 'internal_error'
