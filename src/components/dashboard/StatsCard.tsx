/**
 * Stats Card Component
 * Dashboard stat display with icon and value
 */

import { Card } from '@/components/ui'

interface StatsCardProps {
    title: string
    value: number | string
    icon: React.ReactNode
    subtitle?: string
    trend?: {
        value: number
        isPositive: boolean
    }
}

export function StatsCard({ title, value, icon, subtitle, trend }: StatsCardProps) {
    return (
        <Card className="p-6">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-[var(--foreground-muted)]">{title}</p>
                    <p className="text-3xl font-semibold text-[var(--foreground)] mt-1">
                        {typeof value === 'number' ? value.toLocaleString() : value}
                    </p>
                    {subtitle && (
                        <p className="text-sm text-[var(--foreground-subtle)] mt-1">{subtitle}</p>
                    )}
                    {trend && (
                        <p className={`text-sm mt-2 ${trend.isPositive ? 'text-green-400' : 'text-red-400'}`}>
                            {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}% from last month
                        </p>
                    )}
                </div>
                <div className="p-3 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent)]">
                    {icon}
                </div>
            </div>
        </Card>
    )
}
