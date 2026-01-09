/**
 * Session Management
 * Based on approved design in docs/02-oauth-design.md
 * 
 * Uses JWT stored in HTTP-only cookie for stateless sessions
 */

import { cookies } from 'next/headers'
import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import { getNextAuthSecret } from './github'

const SESSION_COOKIE_NAME = 'reposphere_session'
const SESSION_DURATION_DAYS = 7

export interface SessionPayload extends JWTPayload {
    userId: string
    githubId: string
    username: string
}

/**
 * Get the secret key for JWT signing
 */
function getSecretKey(): Uint8Array {
    return new TextEncoder().encode(getNextAuthSecret())
}

/**
 * Create a new session JWT
 */
export async function createSession(payload: Omit<SessionPayload, 'iat' | 'exp'>): Promise<string> {
    const token = await new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(`${SESSION_DURATION_DAYS}d`)
        .sign(getSecretKey())

    return token
}

/**
 * Verify and decode a session JWT
 */
export async function verifySession(token: string): Promise<SessionPayload | null> {
    try {
        const { payload } = await jwtVerify(token, getSecretKey())
        return payload as SessionPayload
    } catch {
        return null
    }
}

/**
 * Get the current session from cookies
 */
export async function getSession(): Promise<SessionPayload | null> {
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)

    if (!sessionCookie?.value) {
        return null
    }

    return verifySession(sessionCookie.value)
}

/**
 * Set the session cookie
 */
export async function setSessionCookie(token: string): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: SESSION_DURATION_DAYS * 24 * 60 * 60, // days to seconds
        path: '/',
    })
}

/**
 * Clear the session cookie
 */
export async function clearSessionCookie(): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.delete(SESSION_COOKIE_NAME)
}

/**
 * Generate a secure random state token for CSRF protection
 */
export function generateStateToken(): string {
    const array = new Uint8Array(32)
    crypto.getRandomValues(array)
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * State cookie management for OAuth CSRF protection
 */
const STATE_COOKIE_NAME = 'oauth_state'
const STATE_COOKIE_MAX_AGE = 600 // 10 minutes

export async function setStateCookie(state: string): Promise<void> {
    const cookieStore = await cookies()
    cookieStore.set(STATE_COOKIE_NAME, state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: STATE_COOKIE_MAX_AGE,
        path: '/',
    })
}

export async function getAndClearStateCookie(): Promise<string | null> {
    const cookieStore = await cookies()
    const stateCookie = cookieStore.get(STATE_COOKIE_NAME)

    if (stateCookie?.value) {
        cookieStore.delete(STATE_COOKIE_NAME)
        return stateCookie.value
    }

    return null
}
