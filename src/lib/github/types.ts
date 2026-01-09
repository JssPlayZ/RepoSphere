/**
 * GitHub Service Types
 * Based on approved design in docs/03-service-layer.md
 */

// ============================================
// Rate Limit Types
// ============================================

export interface RateLimitState {
    remaining: number
    limit: number
    resetAt: Date
    resource: string
}

export interface RateLimitHeaders {
    'x-ratelimit-limit': string
    'x-ratelimit-remaining': string
    'x-ratelimit-reset': string
    'x-ratelimit-resource': string
}

// ============================================
// GitHub API Response Types
// ============================================

export interface GitHubRepository {
    id: number
    node_id: string
    name: string
    full_name: string
    description: string | null
    private: boolean
    owner: {
        login: string
        id: number
        avatar_url: string
    }
    html_url: string
    default_branch: string
    language: string | null
    stargazers_count: number
    forks_count: number
    open_issues_count: number
    created_at: string
    updated_at: string
    pushed_at: string
}

export interface GitHubContributor {
    login: string
    id: number
    avatar_url: string
    contributions: number
    type: string
}

export interface GitHubCommit {
    sha: string
    node_id: string
    commit: {
        author: {
            name: string
            email: string
            date: string
        }
        message: string
    }
    author: {
        login: string
        id: number
        avatar_url: string
    } | null
    stats?: {
        additions: number
        deletions: number
        total: number
    }
}

export interface GitHubPullRequest {
    id: number
    number: number
    title: string
    state: 'open' | 'closed'
    user: {
        login: string
        id: number
        avatar_url: string
    }
    created_at: string
    updated_at: string
    closed_at: string | null
    merged_at: string | null
    additions?: number
    deletions?: number
}

export interface GitHubIssue {
    id: number
    number: number
    title: string
    state: 'open' | 'closed'
    user: {
        login: string
        id: number
        avatar_url: string
    }
    created_at: string
    updated_at: string
    closed_at: string | null
    pull_request?: object // Present if this is actually a PR
}

export interface GitHubReview {
    id: number
    user: {
        login: string
        id: number
        avatar_url: string
    }
    state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'PENDING' | 'DISMISSED'
    submitted_at: string
}

// ============================================
// Service Error Types
// ============================================

export type GitHubErrorType =
    | 'rate_limit'
    | 'not_found'
    | 'unauthorized'
    | 'forbidden'
    | 'server_error'
    | 'network_error'

export class GitHubServiceError extends Error {
    constructor(
        public type: GitHubErrorType,
        message: string,
        public statusCode?: number,
        public retryAfter?: number
    ) {
        super(message)
        this.name = 'GitHubServiceError'
    }
}

// ============================================
// Pagination Types
// ============================================

export interface PaginationOptions {
    page?: number
    perPage?: number
}

export interface PaginatedResponse<T> {
    data: T[]
    hasNextPage: boolean
    nextPage?: number
}
