/**
 * GitHub Rate Limiter
 * Tracks rate limit headers and implements backoff strategy
 */

import { RateLimitState, GitHubServiceError } from './types'

// In-memory rate limit tracking per user
const rateLimits = new Map<string, RateLimitState>()

/**
 * Parse rate limit headers from GitHub response
 */
export function parseRateLimitHeaders(headers: Headers): RateLimitState | null {
    const limit = headers.get('x-ratelimit-limit')
    const remaining = headers.get('x-ratelimit-remaining')
    const reset = headers.get('x-ratelimit-reset')
    const resource = headers.get('x-ratelimit-resource')

    if (!limit || !remaining || !reset) {
        return null
    }

    return {
        limit: parseInt(limit, 10),
        remaining: parseInt(remaining, 10),
        resetAt: new Date(parseInt(reset, 10) * 1000),
        resource: resource || 'core',
    }
}

/**
 * Update rate limit state for a user
 */
export function updateRateLimit(userId: string, state: RateLimitState): void {
    rateLimits.set(userId, state)
}

/**
 * Get current rate limit state for a user
 */
export function getRateLimit(userId: string): RateLimitState | undefined {
    return rateLimits.get(userId)
}

/**
 * Check if we should proceed with request or wait
 */
export function shouldWaitForRateLimit(userId: string): { wait: boolean; waitMs?: number } {
    const state = rateLimits.get(userId)

    if (!state) {
        return { wait: false }
    }

    // If we have remaining requests, proceed
    if (state.remaining > 0) {
        return { wait: false }
    }

    // Calculate wait time
    const now = Date.now()
    const resetTime = state.resetAt.getTime()

    if (resetTime > now) {
        return { wait: true, waitMs: resetTime - now }
    }

    // Reset time has passed, clear and proceed
    rateLimits.delete(userId)
    return { wait: false }
}

/**
 * Calculate exponential backoff delay
 */
export function calculateBackoff(attempt: number): number {
    const baseDelayMs = 1000
    const maxDelayMs = 30000
    const delay = baseDelayMs * Math.pow(2, attempt)
    const jitter = Math.random() * 1000
    return Math.min(delay + jitter, maxDelayMs)
}

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error: GitHubServiceError): boolean {
    return error.type === 'rate_limit' || error.type === 'server_error' || error.type === 'network_error'
}
