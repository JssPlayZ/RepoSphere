/**
 * Dashboard Layout
 * Protected layout with sidebar navigation
 */

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { Sidebar } from '@/components/layout/Sidebar'
import prisma from '@/lib/prisma'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await getSession()

    if (!session) {
        redirect('/api/auth/login')
    }

    // Get user data for sidebar
    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: {
            username: true,
            avatarUrl: true,
        },
    })

    return (
        <div className="min-h-screen bg-[var(--background)]">
            <Sidebar user={user} />
            <main className="ml-64 min-h-screen">
                <div className="p-8">
                    {children}
                </div>
            </main>
        </div>
    )
}
