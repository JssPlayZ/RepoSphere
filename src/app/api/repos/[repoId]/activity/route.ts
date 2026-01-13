/**
 * Activity Timeline API
 * GET /api/repos/[repoId]/activity - Get activity timeline data
 */

import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { getActivityTimeline } from '@/lib/analytics'
import { PeriodType } from '@prisma/client'
import type { ActivityTimelineResponse, ErrorResponse } from '@/lib/types/api'

interface RouteParams {
    params: Promise<{ repoId: string }>
}

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const session = await getSession()
        if (!session) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'unauthorized', message: 'Not authenticated' } },
                { status: 401 }
            )
        }

        const { repoId } = await params
        const searchParams = request.nextUrl.searchParams

        const period = (searchParams.get('period') || 'daily') as PeriodType
        const startDateStr = searchParams.get('startDate')
        const endDateStr = searchParams.get('endDate')

        // Default to last 30 days
        const endDate = endDateStr ? new Date(endDateStr) : new Date()
        const startDate = startDateStr
            ? new Date(startDateStr)
            : new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000)

        // Verify repository ownership
        const repository = await prisma.connectedRepository.findFirst({
            where: {
                id: repoId,
                userId: session.userId,
            },
        })

        if (!repository) {
            return NextResponse.json<ErrorResponse>(
                { error: { code: 'not_found', message: 'Repository not found' } },
                { status: 404 }
            )
        }

        // Get timeline data from snapshots
        const dataPoints = await getActivityTimeline(repoId, period, startDate, endDate)

        const response: ActivityTimelineResponse = {
            period,
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            dataPoints: dataPoints.map((dp) => ({
                date: dp.date.toISOString().split('T')[0],
                commits: dp.commits,
                prsOpened: dp.prsOpened,
                prsMerged: dp.prsMerged,
                issuesOpened: dp.issuesOpened,
                issuesClosed: dp.issuesClosed,
                reviewsSubmitted: dp.reviewsSubmitted,
            })),
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('Error fetching activity:', error)
        return NextResponse.json<ErrorResponse>(
            { error: { code: 'internal_error', message: 'Failed to fetch activity' } },
            { status: 500 }
        )
    }
}
