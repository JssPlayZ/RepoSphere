/**
 * Contributors Leaderboard Component
 * Shows top contributors with scores and stats
 */

import { Avatar, Badge } from '@/components/ui'

interface ContributorItem {
    id: string
    username: string
    avatarUrl: string | null
    commits: number
    prs: number
    issues: number
    score: number
    rank: number
}

interface ContributorsLeaderboardProps {
    contributors: ContributorItem[]
    compact?: boolean
}

export function ContributorsLeaderboard({ contributors, compact = false }: ContributorsLeaderboardProps) {
    if (contributors.length === 0) {
        return (
            <div className="text-center py-8 text-[var(--foreground-muted)]">
                No contributors yet. Sync the repository to fetch contributor data.
            </div>
        )
    }

    return (
        <div className="space-y-2">
            {contributors.map((contributor) => (
                <div
                    key={contributor.id}
                    className="flex items-center gap-4 p-3 rounded-lg hover:bg-[var(--background-tertiary)] transition-colors"
                >
                    {/* Rank */}
                    <div className="w-8 text-center">
                        {contributor.rank <= 3 ? (
                            <span className={`text-lg font-bold ${contributor.rank === 1 ? 'text-yellow-400' :
                                    contributor.rank === 2 ? 'text-gray-400' :
                                        'text-amber-600'
                                }`}>
                                {contributor.rank === 1 ? '🥇' : contributor.rank === 2 ? '🥈' : '🥉'}
                            </span>
                        ) : (
                            <span className="text-sm text-[var(--foreground-subtle)]">
                                #{contributor.rank}
                            </span>
                        )}
                    </div>

                    {/* Avatar & Name */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <Avatar
                            src={contributor.avatarUrl}
                            alt={contributor.username}
                            size="md"
                        />
                        <div className="truncate">
                            <p className="text-sm font-medium text-[var(--foreground)] truncate">
                                {contributor.username}
                            </p>
                            {!compact && (
                                <p className="text-xs text-[var(--foreground-subtle)]">
                                    Score: {contributor.score.toLocaleString()}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Stats */}
                    {!compact && (
                        <div className="flex items-center gap-3">
                            <div className="text-center">
                                <p className="text-sm font-semibold text-[var(--foreground)]">
                                    {contributor.commits}
                                </p>
                                <p className="text-xs text-[var(--foreground-subtle)]">commits</p>
                            </div>
                            <div className="text-center">
                                <p className="text-sm font-semibold text-[var(--foreground)]">
                                    {contributor.prs}
                                </p>
                                <p className="text-xs text-[var(--foreground-subtle)]">PRs</p>
                            </div>
                            <div className="text-center">
                                <p className="text-sm font-semibold text-[var(--foreground)]">
                                    {contributor.issues}
                                </p>
                                <p className="text-xs text-[var(--foreground-subtle)]">issues</p>
                            </div>
                        </div>
                    )}

                    {/* Compact score */}
                    {compact && (
                        <Badge variant="default">
                            {contributor.commits} commits
                        </Badge>
                    )}
                </div>
            ))}
        </div>
    )
}
