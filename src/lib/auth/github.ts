/**
 * GitHub OAuth Configuration
 * Based on approved design in docs/02-oauth-design.md
 */

// OAuth scopes required for RepoSphere
export const GITHUB_SCOPES = ['repo', 'read:user', 'read:org'] as const

// GitHub OAuth URLs
export const GITHUB_OAUTH_URLS = {
    authorize: 'https://github.com/login/oauth/authorize',
    accessToken: 'https://github.com/login/oauth/access_token',
    userApi: 'https://api.github.com/user',
} as const

// Environment variable helpers
export function getGitHubClientId(): string {
    const clientId = process.env.GITHUB_CLIENT_ID
    if (!clientId) {
        throw new Error('GITHUB_CLIENT_ID environment variable is not set')
    }
    return clientId
}

export function getGitHubClientSecret(): string {
    const clientSecret = process.env.GITHUB_CLIENT_SECRET
    if (!clientSecret) {
        throw new Error('GITHUB_CLIENT_SECRET environment variable is not set')
    }
    return clientSecret
}

export function getGitHubRedirectUri(): string {
    const redirectUri = process.env.GITHUB_REDIRECT_URI
    if (!redirectUri) {
        throw new Error('GITHUB_REDIRECT_URI environment variable is not set')
    }
    return redirectUri
}

export function getNextAuthSecret(): string {
    const secret = process.env.NEXTAUTH_SECRET
    if (!secret) {
        throw new Error('NEXTAUTH_SECRET environment variable is not set')
    }
    return secret
}

/**
 * Build GitHub OAuth authorization URL
 */
export function buildAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
        client_id: getGitHubClientId(),
        redirect_uri: getGitHubRedirectUri(),
        scope: GITHUB_SCOPES.join(' '),
        state,
    })
    return `${GITHUB_OAUTH_URLS.authorize}?${params.toString()}`
}

/**
 * Exchange authorization code for access token
 */
export async function exchangeCodeForToken(code: string): Promise<{
    accessToken: string
    scope: string
    tokenType: string
}> {
    const response = await fetch(GITHUB_OAUTH_URLS.accessToken, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            client_id: getGitHubClientId(),
            client_secret: getGitHubClientSecret(),
            code,
        }),
    })

    if (!response.ok) {
        throw new Error(`Failed to exchange code for token: ${response.statusText}`)
    }

    const data = await response.json()

    if (data.error) {
        throw new Error(`GitHub OAuth error: ${data.error_description || data.error}`)
    }

    return {
        accessToken: data.access_token,
        scope: data.scope,
        tokenType: data.token_type,
    }
}

/**
 * Fetch GitHub user profile
 */
export interface GitHubUser {
    id: number
    login: string
    email: string | null
    avatar_url: string
    name: string | null
}

export async function fetchGitHubUser(accessToken: string): Promise<GitHubUser> {
    const response = await fetch(GITHUB_OAUTH_URLS.userApi, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/vnd.github.v3+json',
        },
    })

    if (!response.ok) {
        throw new Error(`Failed to fetch GitHub user: ${response.statusText}`)
    }

    return response.json()
}
