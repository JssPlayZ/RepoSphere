/**
 * Sidebar Component
 * Navigation sidebar for dashboard
 */

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconDashboard, IconRepo, IconGitHub, IconLogout } from '@/components/ui'
import { Avatar } from '@/components/ui'

interface SidebarProps {
    user: {
        username: string
        avatarUrl: string | null
    } | null
}

const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: IconDashboard },
    { href: '/repos', label: 'Repositories', icon: IconRepo },
]

export function Sidebar({ user }: SidebarProps) {
    const pathname = usePathname()

    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-[var(--background-secondary)] border-r border-[var(--border)] flex flex-col">
            {/* Logo */}
            <div className="h-16 flex items-center px-6 border-b border-[var(--border)]">
                <Link href="/dashboard" className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center">
                        <IconGitHub size={18} className="text-white" />
                    </div>
                    <span className="font-semibold text-[var(--foreground)]">RepoSphere</span>
                </Link>
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 px-3">
                <ul className="space-y-1">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
                        return (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg
                    text-sm font-medium
                    transition-colors duration-150
                    ${isActive
                                            ? 'bg-[var(--accent-subtle)] text-[var(--accent)]'
                                            : 'text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:bg-[var(--background-tertiary)]'
                                        }
                  `}
                                >
                                    <item.icon size={18} />
                                    {item.label}
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            </nav>

            {/* User section */}
            <div className="p-4 border-t border-[var(--border)]">
                {user ? (
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Avatar src={user.avatarUrl} alt={user.username} size="md" />
                            <span className="text-sm font-medium text-[var(--foreground)] truncate max-w-[100px]">
                                {user.username}
                            </span>
                        </div>
                        <Link
                            href="/api/auth/logout"
                            className="p-2 rounded-lg text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:bg-[var(--background-tertiary)] transition-colors"
                            title="Logout"
                        >
                            <IconLogout size={18} />
                        </Link>
                    </div>
                ) : (
                    <Link
                        href="/api/auth/login"
                        className="flex items-center justify-center gap-2 w-full px-4 py-2 bg-[var(--accent)] text-white rounded-lg font-medium hover:bg-[var(--accent-hover)] transition-colors"
                    >
                        <IconGitHub size={18} />
                        Sign in with GitHub
                    </Link>
                )}
            </div>
        </aside>
    )
}
