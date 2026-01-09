/**
 * GitHub REST API Service
 * Provides typed methods for GitHub REST API operations
 */

import { GitHubClient } from './client'
import {
    GitHubRepository,
    GitHubContributor,
    GitHubCommit,
    GitHubPullRequest,
    GitHubIssue,
    GitHubReview,
    PaginationOptions,
} from './types'

export class GitHubRestService {
    constructor(private client: GitHubClient) { }

    // ============================================
    // Repository Operations
    // ============================================

    /**
     * Get repository details
     */
    async getRepository(owner: string, repo: string): Promise<GitHubRepository> {
        return this.client.request<GitHubRepository>(`/repos/${owner}/${repo}`)
    }

    /**
     * List user's accessible repositories
     */
    async listUserRepositories(options: PaginationOptions = {}): Promise<GitHubRepository[]> {
        const { page = 1, perPage = 100 } = options
        return this.client.request<GitHubRepository[]>(
            `/user/repos?per_page=${perPage}&page=${page}&sort=updated`
        )
    }

    /**
     * List all user's repositories (paginated)
     */
    async listAllUserRepositories(): Promise<GitHubRepository[]> {
        return this.client.requestPaginated<GitHubRepository>('/user/repos?sort=updated')
    }

    // ============================================
    // Contributor Operations
    // ============================================

    /**
     * Get repository contributors
     */
    async getContributors(
        owner: string,
        repo: string,
        options: PaginationOptions = {}
    ): Promise<GitHubContributor[]> {
        const { page = 1, perPage = 100 } = options
        return this.client.request<GitHubContributor[]>(
            `/repos/${owner}/${repo}/contributors?per_page=${perPage}&page=${page}`
        )
    }

    /**
     * Get all contributors (paginated)
     */
    async getAllContributors(owner: string, repo: string): Promise<GitHubContributor[]> {
        return this.client.requestPaginated<GitHubContributor>(
            `/repos/${owner}/${repo}/contributors`
        )
    }

    // ============================================
    // Commit Operations
    // ============================================

    /**
     * Get commits
     */
    async getCommits(
        owner: string,
        repo: string,
        options: PaginationOptions & { since?: string; until?: string; author?: string } = {}
    ): Promise<GitHubCommit[]> {
        const { page = 1, perPage = 100, since, until, author } = options
        let endpoint = `/repos/${owner}/${repo}/commits?per_page=${perPage}&page=${page}`
        if (since) endpoint += `&since=${since}`
        if (until) endpoint += `&until=${until}`
        if (author) endpoint += `&author=${author}`
        return this.client.request<GitHubCommit[]>(endpoint)
    }

    /**
     * Get a single commit with stats
     */
    async getCommit(owner: string, repo: string, sha: string): Promise<GitHubCommit> {
        return this.client.request<GitHubCommit>(`/repos/${owner}/${repo}/commits/${sha}`)
    }

    // ============================================
    // Pull Request Operations
    // ============================================

    /**
     * Get pull requests
     */
    async getPullRequests(
        owner: string,
        repo: string,
        options: PaginationOptions & { state?: 'open' | 'closed' | 'all' } = {}
    ): Promise<GitHubPullRequest[]> {
        const { page = 1, perPage = 100, state = 'all' } = options
        return this.client.request<GitHubPullRequest[]>(
            `/repos/${owner}/${repo}/pulls?state=${state}&per_page=${perPage}&page=${page}`
        )
    }

    /**
     * Get all pull requests (paginated)
     */
    async getAllPullRequests(
        owner: string,
        repo: string,
        state: 'open' | 'closed' | 'all' = 'all'
    ): Promise<GitHubPullRequest[]> {
        return this.client.requestPaginated<GitHubPullRequest>(
            `/repos/${owner}/${repo}/pulls?state=${state}`
        )
    }

    /**
     * Get reviews for a pull request
     */
    async getPullRequestReviews(
        owner: string,
        repo: string,
        pullNumber: number
    ): Promise<GitHubReview[]> {
        return this.client.request<GitHubReview[]>(
            `/repos/${owner}/${repo}/pulls/${pullNumber}/reviews`
        )
    }

    // ============================================
    // Issue Operations
    // ============================================

    /**
     * Get issues (excludes pull requests)
     */
    async getIssues(
        owner: string,
        repo: string,
        options: PaginationOptions & { state?: 'open' | 'closed' | 'all' } = {}
    ): Promise<GitHubIssue[]> {
        const { page = 1, perPage = 100, state = 'all' } = options
        const issues = await this.client.request<GitHubIssue[]>(
            `/repos/${owner}/${repo}/issues?state=${state}&per_page=${perPage}&page=${page}`
        )
        // Filter out pull requests (they appear in issues endpoint too)
        return issues.filter((issue) => !issue.pull_request)
    }

    /**
     * Get all issues (paginated, excludes PRs)
     */
    async getAllIssues(
        owner: string,
        repo: string,
        state: 'open' | 'closed' | 'all' = 'all'
    ): Promise<GitHubIssue[]> {
        const issues = await this.client.requestPaginated<GitHubIssue>(
            `/repos/${owner}/${repo}/issues?state=${state}`
        )
        return issues.filter((issue) => !issue.pull_request)
    }

    // ============================================
    // Collaborator Operations
    // ============================================

    /**
     * Invite a collaborator to a repository
     */
    async inviteCollaborator(
        owner: string,
        repo: string,
        username: string,
        permission: 'pull' | 'push' | 'admin' = 'push'
    ): Promise<void> {
        await this.client.request(`/repos/${owner}/${repo}/collaborators/${username}`, {
            method: 'PUT',
            body: { permission },
        })
    }

    /**
     * Remove a collaborator from a repository
     */
    async removeCollaborator(owner: string, repo: string, username: string): Promise<void> {
        await this.client.request(`/repos/${owner}/${repo}/collaborators/${username}`, {
            method: 'DELETE',
        })
    }
}

/**
 * Create a REST service instance
 */
export function createRestService(client: GitHubClient): GitHubRestService {
    return new GitHubRestService(client)
}
