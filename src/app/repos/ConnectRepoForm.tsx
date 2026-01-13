/**
 * Connect Repository Form
 * Client component for connecting a GitHub repository
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, Button } from '@/components/ui'
import { IconRepo } from '@/components/ui'

export function ConnectRepoForm() {
    const [fullName, setFullName] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const response = await fetch('/api/repos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName: fullName.trim() }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error?.message || 'Failed to connect repository')
            }

            setFullName('')
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card>
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                        <label htmlFor="fullName" className="sr-only">
                            Repository name
                        </label>
                        <div className="relative">
                            <IconRepo
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-subtle)]"
                            />
                            <input
                                id="fullName"
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="owner/repository (e.g., facebook/react)"
                                className="
                  w-full pl-10 pr-4 py-2.5
                  bg-[var(--background-tertiary)]
                  border border-[var(--border)]
                  rounded-lg
                  text-[var(--foreground)]
                  placeholder:text-[var(--foreground-subtle)]
                  focus:outline-none focus:border-[var(--accent)]
                  transition-colors
                "
                                disabled={loading}
                            />
                        </div>
                        {error && (
                            <p className="mt-2 text-sm text-[var(--error)]">{error}</p>
                        )}
                    </div>
                    <Button type="submit" loading={loading} disabled={!fullName.trim()}>
                        Connect Repository
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}
