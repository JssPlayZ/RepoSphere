/**
 * GitHub GraphQL API Service
 * Used for aggregated stats and GitHub Discussions
 */

import { GitHubServiceError } from './types'
import {
    parseRateLimitHeaders,
    updateRateLimit,
    shouldWaitForRateLimit,
    calculateBackoff,
    sleep,
} from './rate-limiter'

const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql'
const MAX_RETRIES = 3

// ============================================
// GraphQL Response Types
// ============================================

export interface ContributionStats {
    totalCommits: number
    totalPullRequests: number
    totalIssues: number
    totalDiscussions: number
}

export interface GitHubDiscussion {
    id: string
    number: number
    title: string
    body: string
    author: {
        login: string
        avatarUrl: string
    } | null
    createdAt: string
    updatedAt: string
    url: string
    category: {
        name: string
        emoji: string
    }
}

// ============================================
// GraphQL Queries
// ============================================

const CONTRIBUTION_STATS_QUERY = `
  query ContributionStats($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      pullRequests {
        totalCount
      }
      issues {
        totalCount
      }
      discussions {
        totalCount
      }
      defaultBranchRef {
        target {
          ... on Commit {
            history {
              totalCount
            }
          }
        }
      }
    }
  }
`

const DISCUSSIONS_QUERY = `
  query Discussions($owner: String!, $name: String!, $first: Int!) {
    repository(owner: $owner, name: $name) {
      discussions(first: $first, orderBy: {field: CREATED_AT, direction: DESC}) {
        nodes {
          id
          number
          title
          body
          author {
            login
            avatarUrl
          }
          createdAt
          updatedAt
          url
          category {
            name
            emoji
          }
        }
      }
    }
  }
`

// ============================================
// GraphQL Service
// ============================================

export class GitHubGraphQLService {
    private token: string
    private userId: string

    constructor(token: string, userId: string) {
        this.token = token
        this.userId = userId
    }

    /**
     * Execute a GraphQL query
     */
    private async query<T>(queryString: string, variables: Record<string, unknown>): Promise<T> {
        // Check rate limit
        const rateLimitCheck = shouldWaitForRateLimit(this.userId)
        if (rateLimitCheck.wait && rateLimitCheck.waitMs) {
            throw new GitHubServiceError(
                'rate_limit',
                `Rate limit exceeded. Reset in ${Math.ceil(rateLimitCheck.waitMs / 1000)} seconds`,
                429,
                Math.ceil(rateLimitCheck.waitMs / 1000)
            )
        }

        let lastError: Error | null = null

        for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
            try {
                const response = await fetch(GITHUB_GRAPHQL_URL, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${this.token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        query: queryString,
                        variables,
                    }),
                })

                // Update rate limit state
                const rateLimitState = parseRateLimitHeaders(response.headers)
                if (rateLimitState) {
                    updateRateLimit(this.userId, rateLimitState)
                }

                if (!response.ok) {
                    throw new GitHubServiceError(
                        response.status === 401 ? 'unauthorized' : 'server_error',
                        `GraphQL request failed: ${response.statusText}`,
                        response.status
                    )
                }

                const result = await response.json()

                if (result.errors) {
                    const errorMessage = result.errors.map((e: { message: string }) => e.message).join(', ')
                    throw new GitHubServiceError('server_error', `GraphQL error: ${errorMessage}`)
                }

                return result.data
            } catch (error) {
                if (error instanceof GitHubServiceError) {
                    throw error
                }

                lastError = error as Error
                if (attempt < MAX_RETRIES - 1) {
                    await sleep(calculateBackoff(attempt))
                    continue
                }
            }
        }

        throw new GitHubServiceError('network_error', lastError?.message || 'GraphQL request failed')
    }

    /**
     * Get aggregated contribution statistics for a repository
     */
    async getContributionStats(owner: string, name: string): Promise<ContributionStats> {
        interface QueryResult {
            repository: {
                pullRequests: { totalCount: number }
                issues: { totalCount: number }
                discussions: { totalCount: number }
                defaultBranchRef: {
                    target: {
                        history: { totalCount: number }
                    }
                } | null
            }
        }

        const data = await this.query<QueryResult>(CONTRIBUTION_STATS_QUERY, { owner, name })

        return {
            totalCommits: data.repository.defaultBranchRef?.target.history.totalCount ?? 0,
            totalPullRequests: data.repository.pullRequests.totalCount,
            totalIssues: data.repository.issues.totalCount,
            totalDiscussions: data.repository.discussions.totalCount,
        }
    }

    /**
     * Get discussions for a repository
     */
    async getDiscussions(owner: string, name: string, first: number = 20): Promise<GitHubDiscussion[]> {
        interface QueryResult {
            repository: {
                discussions: {
                    nodes: GitHubDiscussion[]
                }
            }
        }

        const data = await this.query<QueryResult>(DISCUSSIONS_QUERY, { owner, name, first })
        return data.repository.discussions.nodes
    }
}

/**
 * Create a GraphQL service instance
 */
export function createGraphQLService(token: string, userId: string): GitHubGraphQLService {
    return new GitHubGraphQLService(token, userId)
}
