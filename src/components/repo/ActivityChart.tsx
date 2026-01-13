/**
 * Activity Chart Component
 * Line chart showing activity over time using Recharts
 */

'use client'

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from 'recharts'

interface ActivityDataPoint {
    date: string
    commits: number
    prsOpened: number
    issuesOpened: number
}

interface ActivityChartProps {
    data: ActivityDataPoint[]
    height?: number
}

export function ActivityChart({ data, height = 300 }: ActivityChartProps) {
    if (data.length === 0) {
        return (
            <div
                className="flex items-center justify-center text-[var(--foreground-muted)]"
                style={{ height }}
            >
                No activity data yet
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                    dataKey="date"
                    stroke="var(--foreground-subtle)"
                    fontSize={12}
                    tickFormatter={(value) => {
                        const date = new Date(value)
                        return `${date.getMonth() + 1}/${date.getDate()}`
                    }}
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
                <Line
                    type="monotone"
                    dataKey="commits"
                    name="Commits"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                />
                <Line
                    type="monotone"
                    dataKey="prsOpened"
                    name="PRs"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                />
                <Line
                    type="monotone"
                    dataKey="issuesOpened"
                    name="Issues"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                />
            </LineChart>
        </ResponsiveContainer>
    )
}
