/**
 * GitHub Base Client
 * Handles HTTP requests with rate limiting and retry logic
 */

import { GitHubServiceError, GitHubErrorType } from './types'
import {
    parseRateLimitHeaders,
    updateRateLimit,
    shouldWaitForRateLimit,
    calculateBackoff,
    sleep,
    isRetryableError,
} from './rate-limiter'

const GITHUB_API_BASE = 'https://api.github.com'
const MAX_RETRIES = 3

interface RequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
    body?: object
    headers?: Record<string, string>
}

/**
 * Map HTTP status to error type
 */
function statusToErrorType(status: number): GitHubErrorType {
    switch (status) {
        case 401:
            return 'unauthorized'
        case 403:
            return 'rate_limit' // Often rate limit, could also be forbidden
        case 404:
            return 'not_found'
        default:
            if (status >= 500) return 'server_error'
            return 'forbidden'
    }
}

/**
 * GitHub API client with rate limiting and retry
 */
export class GitHubClient {
    private token: string
    private userId: string

    constructor(token: string, userId: string) {
        this.token = token
        this.userId = userId
    }

    /**
     * Make a request to GitHub API
     */
    async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
        const { method = 'GET', body, headers = {} } = options

        // Check if we should wait for rate limit
        const rateLimitCheck = shouldWaitForRateLimit(this.userId)
        if (rateLimitCheck.wait && rateLimitCheck.waitMs) {
            throw new GitHubServiceError(
                'rate_limit',
                `Rate limit exceeded. Reset in ${Math.ceil(rateLimitCheck.waitMs / 1000)} seconds`,
                429,
                Math.ceil(rateLimitCheck.waitMs / 1000)
            )
        }

        let lastError: GitHubServiceError | null = null

        for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
            try {
                const response = await fetch(`${GITHUB_API_BASE}${endpoint}`, {
                    method,
                    headers: {
                        Authorization: `Bearer ${this.token}`,
                        Accept: 'application/vnd.github.v3+json',
                        'Content-Type': 'application/json',
                        ...headers,
                    },
                    body: body ? JSON.stringify(body) : undefined,
                })

                // Update rate limit state
                const rateLimitState = parseRateLimitHeaders(response.headers)
                if (rateLimitState) {
                    updateRateLimit(this.userId, rateLimitState)
                }

                // Handle errors
                if (!response.ok) {
                    const errorType = statusToErrorType(response.status)
                    const errorBody = await response.json().catch(() => ({}))

                    const error = new GitHubServiceError(
                        errorType,
                        errorBody.message || response.statusText,
                        response.status,
                        errorType === 'rate_limit' ? rateLimitState?.remaining : undefined
                    )

                    // If retryable, wait and retry
                    if (isRetryableError(error) && attempt < MAX_RETRIES - 1) {
                        lastError = error
                        await sleep(calculateBackoff(attempt))
                        continue
                    }

                    throw error
                }

                // Return parsed JSON
                return response.json()
            } catch (error) {
                if (error instanceof GitHubServiceError) {
                    throw error
                }

                // Network error
                const networkError = new GitHubServiceError(
                    'network_error',
                    error instanceof Error ? error.message : 'Network request failed'
                )

                if (attempt < MAX_RETRIES - 1) {
                    lastError = networkError
                    await sleep(calculateBackoff(attempt))
                    continue
                }

                throw networkError
            }
        }

        throw lastError || new GitHubServiceError('server_error', 'Max retries exceeded')
    }

    /**
     * Make a paginated request, returning all results
     */
    async requestPaginated<T>(
        endpoint: string,
        options: RequestOptions & { perPage?: number; maxPages?: number } = {}
    ): Promise<T[]> {
        const { perPage = 100, maxPages = 10, ...requestOptions } = options
        const results: T[] = []
        let page = 1

        while (page <= maxPages) {
            const separator = endpoint.includes('?') ? '&' : '?'
            const paginatedEndpoint = `${endpoint}${separator}per_page=${perPage}&page=${page}`

            const data = await this.request<T[]>(paginatedEndpoint, requestOptions)
            results.push(...data)

            // If we got fewer results than perPage, we've hit the last page
            if (data.length < perPage) {
                break
            }

            page++
        }

        return results
    }
}

/**
 * Create a GitHub client for a user
 */
export function createGitHubClient(token: string, userId: string): GitHubClient {
    return new GitHubClient(token, userId)
}
