/**
 * Sync Button Component
 * Triggers repository sync and shows status
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, IconSync } from '@/components/ui'

interface SyncButtonProps {
    repoId: string
    status: string
    size?: 'sm' | 'md' | 'lg'
}

export function SyncButton({ repoId, status, size = 'sm' }: SyncButtonProps) {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const handleSync = async (e: React.MouseEvent) => {
        e.preventDefault() // Prevent navigation if inside a link
        e.stopPropagation()

        setLoading(true)
        setError(null)

        try {
            const response = await fetch(`/api/repos/${repoId}/sync`, {
                method: 'POST',
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error?.message || 'Sync failed')
            }

            // Refresh the page to show updated data
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Sync failed')
        } finally {
            setLoading(false)
        }
    }

    const isSyncing = loading || status === 'syncing'

    return (
        <div className="flex items-center gap-2">
            <Button
                variant="secondary"
                size={size}
                onClick={handleSync}
                disabled={isSyncing}
                loading={isSyncing}
                title={error || 'Sync repository data from GitHub'}
            >
                {!isSyncing && <IconSync size={14} />}
                {isSyncing ? 'Syncing...' : 'Sync'}
            </Button>
            {error && (
                <span className="text-xs text-[var(--error)]">{error}</span>
            )}
        </div>
    )
}
