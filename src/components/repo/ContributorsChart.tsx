/**
 * Contributors Bar Chart Component
 * Bar chart showing top contributors using Recharts
 */

'use client'

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from 'recharts'

interface ContributorData {
    username: string
    commits: number
    prs: number
    issues: number
}

interface ContributorsChartProps {
    data: ContributorData[]
    height?: number
}

export function ContributorsChart({ data, height = 300 }: ContributorsChartProps) {
    if (data.length === 0) {
        return (
            <div
                className="flex items-center justify-center text-[var(--foreground-muted)]"
                style={{ height }}
            >
                No contributor data yet
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                    dataKey="username"
                    stroke="var(--foreground-subtle)"
                    fontSize={12}
                    tickFormatter={(value) => value.length > 10 ? `${value.slice(0, 10)}...` : value}
                />
                <YAxis
                    stroke="var(--foreground-subtle)"
                    fontSize={12}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: 'var(--background-secondary)',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        color: 'var(--foreground)',
                    }}
                    labelStyle={{ color: 'var(--foreground)' }}
                />
                <Legend
                    wrapperStyle={{ fontSize: 12 }}
                />
                <Bar
                    dataKey="commits"
                    name="Commits"
                    fill="#6366f1"
                    radius={[4, 4, 0, 0]}
                />
                <Bar
                    dataKey="prs"
                    name="PRs"
                    fill="#22c55e"
                    radius={[4, 4, 0, 0]}
                />
                <Bar
                    dataKey="issues"
                    name="Issues"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                />
            </BarChart>
        </ResponsiveContainer>
    )
}
