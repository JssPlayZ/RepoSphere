/**
 * Session Route
 * GET /api/auth/session
 * 
 * Returns current session information
 */

import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function GET() {
    try {
        const session = await getSession()

        if (!session) {
            return NextResponse.json({ user: null })
        }

        // Fetch full user data from database
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: {
                id: true,
                githubId: true,
                username: true,
                email: true,
                avatarUrl: true,
                createdAt: true,
            },
        })

        if (!user) {
            return NextResponse.json({ user: null })
        }

        return NextResponse.json({
            user: {
                id: user.id,
                githubId: user.githubId,
                username: user.username,
                email: user.email,
                avatarUrl: user.avatarUrl,
                createdAt: user.createdAt.toISOString(),
            },
        })
    } catch (error) {
        console.error('Session error:', error)
        return NextResponse.json(
            { error: { code: 'session_error', message: 'Failed to get session' } },
            { status: 500 }
        )
    }
}
