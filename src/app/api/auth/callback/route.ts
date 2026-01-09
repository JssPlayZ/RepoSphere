/**
 * GitHub OAuth Callback Route
 * GET /api/auth/callback
 * 
 * Handles GitHub OAuth callback, exchanges code for token,
 * creates/updates user, and establishes session
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import {
    exchangeCodeForToken,
    fetchGitHubUser,
    getAndClearStateCookie,
    createSession,
    setSessionCookie,
} from '@/lib/auth'

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    const error = searchParams.get('error')

    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'

    // Handle user denial
    if (error) {
        console.error('OAuth error from GitHub:', error)
        return NextResponse.redirect(
            new URL(`/auth/error?reason=${error}`, baseUrl)
        )
    }

    // Validate required parameters
    if (!code || !state) {
        return NextResponse.redirect(
            new URL('/auth/error?reason=missing_params', baseUrl)
        )
    }

    try {
        // Verify CSRF state token
        const storedState = await getAndClearStateCookie()
        if (state !== storedState) {
            console.error('State mismatch:', { received: state, stored: storedState })
            return NextResponse.redirect(
                new URL('/auth/error?reason=invalid_state', baseUrl)
            )
        }

        // Exchange code for access token
        const { accessToken, scope } = await exchangeCodeForToken(code)

        // Fetch GitHub user profile
        const githubUser = await fetchGitHubUser(accessToken)

        // Create or update user in database
        const user = await prisma.user.upsert({
            where: { githubId: githubUser.id.toString() },
            update: {
                username: githubUser.login,
                email: githubUser.email,
                avatarUrl: githubUser.avatar_url,
                accessToken: accessToken, // Stored encrypted at DB level
                tokenScope: scope,
            },
            create: {
                githubId: githubUser.id.toString(),
                username: githubUser.login,
                email: githubUser.email,
                avatarUrl: githubUser.avatar_url,
                accessToken: accessToken,
                tokenScope: scope,
            },
        })

        // Create session JWT
        const sessionToken = await createSession({
            userId: user.id,
            githubId: user.githubId,
            username: user.username,
        })

        // Set session cookie
        await setSessionCookie(sessionToken)

        // Redirect to dashboard
        return NextResponse.redirect(new URL('/dashboard', baseUrl))
    } catch (error) {
        console.error('OAuth callback error:', error)
        return NextResponse.redirect(
            new URL('/auth/error?reason=callback_failed', baseUrl)
        )
    }
}
