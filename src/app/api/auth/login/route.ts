/**
 * GitHub OAuth Login Route
 * GET /api/auth/login
 * 
 * Initiates OAuth flow by redirecting to GitHub authorization
 */

import { NextResponse } from 'next/server'
import {
    buildAuthorizationUrl,
    generateStateToken,
    setStateCookie,
} from '@/lib/auth'

export async function GET() {
    try {
        // Generate CSRF state token
        const state = generateStateToken()

        // Store state in HTTP-only cookie for verification
        await setStateCookie(state)

        // Build GitHub authorization URL
        const authUrl = buildAuthorizationUrl(state)

        // Redirect to GitHub
        return NextResponse.redirect(authUrl)
    } catch (error) {
        console.error('Login error:', error)
        return NextResponse.redirect(
            new URL('/auth/error?reason=login_failed', process.env.NEXTAUTH_URL || 'http://localhost:3000')
        )
    }
}
