/**
 * Logout Route
 * POST /api/auth/logout
 * 
 * Clears the session cookie and redirects to home
 */

import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/lib/auth'

export async function POST() {
    try {
        await clearSessionCookie()
        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Logout error:', error)
        return NextResponse.json(
            { error: { code: 'logout_failed', message: 'Failed to logout' } },
            { status: 500 }
        )
    }
}

// Also support GET for simple redirects
export async function GET() {
    try {
        await clearSessionCookie()
        const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
        return NextResponse.redirect(new URL('/', baseUrl))
    } catch (error) {
        console.error('Logout error:', error)
        const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
        return NextResponse.redirect(new URL('/?error=logout_failed', baseUrl))
    }
}
