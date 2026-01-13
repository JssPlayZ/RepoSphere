/**
 * Activity Feed Component
 * Recent activity list for dashboard
 */

import { Card, CardHeader, CardContent } from '@/components/ui'
import type { ActivityItem } from '@/lib/types/api'

interface ActivityFeedProps {
    activities: ActivityItem[]
    title?: string
}

const eventTypeLabels: Record<string, string> = {
    commit_pushed: 'Commit pushed',
    pr_opened: 'PR opened',
    pr_merged: 'PR merged',
    pr_closed: 'PR closed',
    issue_opened: 'Issue opened',
    issue_closed: 'Issue closed',
    review_submitted: 'Review submitted',
    repo_connected: 'Repository connected',
    repo_synced: 'Repository synced',
    user_joined: 'User joined',
}

function formatTimeAgo(dateString: string): string {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
}

export function ActivityFeed({ activities, title = 'Recent Activity' }: ActivityFeedProps) {
    if (activities.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <h3 className="text-lg font-semibold text-[var(--foreground)]">{title}</h3>
                </CardHeader>
                <CardContent>
                    <p className="text-[var(--foreground-muted)] text-sm text-center py-8">
                        No recent activity
                    </p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <h3 className="text-lg font-semibold text-[var(--foreground)]">{title}</h3>
            </CardHeader>
            <CardContent className="p-0">
                <ul className="divide-y divide-[var(--border)]">
                    {activities.map((activity) => (
                        <li key={activity.id} className="px-6 py-3 hover:bg-[var(--background-tertiary)] transition-colors">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-[var(--foreground)]">
                                        {eventTypeLabels[activity.eventType] || activity.eventType}
                                    </p>
                                    <p className="text-xs text-[var(--foreground-muted)] mt-0.5">
                                        {activity.repositoryName}
                                    </p>
                                </div>
                                <span className="text-xs text-[var(--foreground-subtle)]">
                                    {formatTimeAgo(activity.occurredAt)}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    )
}
