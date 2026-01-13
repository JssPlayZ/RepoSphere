/**
 * Repositories Page
 * List all connected repositories with connect functionality
 */

import { getSession } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { RepoCard } from '@/components/dashboard'
import { Card, CardHeader, CardContent } from '@/components/ui'
import { ConnectRepoForm } from './ConnectRepoForm'

async function getRepositories(userId: string) {
    const repositories = await prisma.connectedRepository.findMany({
        where: { userId },
        orderBy: { connectedAt: 'desc' },
        include: {
            _count: {
                select: { contributors: true },
            },
        },
    })

    return repositories.map((repo) => ({
        id: repo.id,
        fullName: repo.fullName,
        name: repo.name,
        description: repo.description,
        language: repo.language,
        isPrivate: repo.isPrivate,
        starCount: repo.starCount,
        forkCount: repo.forkCount,
        contributorCount: repo._count.contributors,
        lastSyncedAt: repo.lastSyncedAt?.toISOString() ?? null,
        syncStatus: repo.syncStatus,
    }))
}

export default async function RepositoriesPage() {
    const session = await getSession()
    if (!session) return null

    const repositories = await getRepositories(session.userId)

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-[var(--foreground)]">Repositories</h1>
                    <p className="text-[var(--foreground-muted)] mt-1">
                        Manage your connected GitHub repositories
                    </p>
                </div>
            </div>

            {/* Connect Repository Form */}
            <ConnectRepoForm />

            {/* Repository List */}
            <Card>
                <CardHeader>
                    <h3 className="text-lg font-semibold text-[var(--foreground)]">
                        Connected Repositories ({repositories.length})
                    </h3>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                    {repositories.length === 0 ? (
                        <div className="text-center py-12">
                            <p className="text-[var(--foreground-muted)] mb-2">
                                No repositories connected yet
                            </p>
                            <p className="text-sm text-[var(--foreground-subtle)]">
                                Use the form above to connect your first repository
                            </p>
                        </div>
                    ) : (
                        repositories.map((repo) => (
                            <RepoCard key={repo.id} repo={repo} />
                        ))
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
