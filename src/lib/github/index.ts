/**
 * GitHub Service Module Index
 * Re-exports all GitHub service utilities
 */

// Types
export * from './types'

// Rate limiter
export * from './rate-limiter'

// Base client
export { GitHubClient, createGitHubClient } from './client'

// REST service
export { GitHubRestService, createRestService } from './rest.service'

// GraphQL service
export {
    GitHubGraphQLService,
    createGraphQLService,
    type ContributionStats,
    type GitHubDiscussion,
} from './graphql.service'
