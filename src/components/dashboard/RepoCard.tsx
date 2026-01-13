/**
 * Repository Card Component
 * Compact repo display for dashboard list with sync button
 */

import Link from 'next/link'
import { Card } from '@/components/ui'
import { Badge } from '@/components/ui'
import { IconStar, IconFork, IconUsers } from '@/components/ui'
import { SyncButton } from '@/components/repo'
import type { RepositorySummary } from '@/lib/types/api'

interface RepoCardProps {
    repo: RepositorySummary
    showSyncButton?: boolean
}

const syncStatusBadge: Record<string, { variant: 'default' | 'success' | 'warning' | 'error' | 'info'; label: string }> = {
    pending: { variant: 'warning', label: 'Pending' },
    syncing: { variant: 'info', label: 'Syncing...' },
    synced: { variant: 'success', label: 'Synced' },
    error: { variant: 'error', label: 'Error' },
}

export function RepoCard({ repo, showSyncButton = true }: RepoCardProps) {
    const status = syncStatusBadge[repo.syncStatus] || syncStatusBadge.pending
    const needsSync = repo.syncStatus === 'pending' || repo.syncStatus === 'error'

    return (
        <Card hover className="p-4">
            <div className="flex items-start justify-between gap-4">
                <Link href={`/repos/${repo.id}`} className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h4 className="text-sm font-medium text-[var(--foreground)] truncate hover:text-[var(--accent)] transition-colors">
                            {repo.fullName}
                        </h4>
                        {repo.isPrivate && (
                            <Badge variant="default">Private</Badge>
                        )}
                    </div>
                    {repo.description && (
                        <p className="text-xs text-[var(--foreground-muted)] mt-1 line-clamp-2">
                            {repo.description}
                        </p>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-xs text-[var(--foreground-subtle)]">
                        {repo.language && (
                            <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                                {repo.language}
                            </span>
                        )}
                        <span className="flex items-center gap-1">
                            <IconStar size={12} />
                            {repo.starCount}
                        </span>
                        <span className="flex items-center gap-1">
                            <IconFork size={12} />
                            {repo.forkCount}
                        </span>
                        <span className="flex items-center gap-1">
                            <IconUsers size={12} />
                            {repo.contributorCount}
                        </span>
                    </div>
                </Link>
                <div className="flex items-center gap-2 flex-shrink-0">
                    {showSyncButton && needsSync && (
                        <SyncButton repoId={repo.id} status={repo.syncStatus} />
                    )}
                    <Badge variant={status.variant}>{status.label}</Badge>
                </div>
            </div>
        </Card>
    )
}
