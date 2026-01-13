/**
 * Home Page
 * Redirects to dashboard if authenticated, otherwise shows login
 */

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { Button, IconGitHub } from '@/components/ui'
import Link from 'next/link'

export default async function HomePage() {
  const session = await getSession()

  if (session) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
      <div className="text-center max-w-md px-6">
        <div className="w-16 h-16 rounded-2xl bg-[var(--accent)] flex items-center justify-center mx-auto mb-6">
          <IconGitHub size={32} className="text-white" />
        </div>
        <h1 className="text-3xl font-bold text-[var(--foreground)] mb-3">
          RepoSphere
        </h1>
        <p className="text-[var(--foreground-muted)] mb-8">
          GitHub-Integrated Project Management & Contribution Analytics Platform
        </p>
        <Link href="/api/auth/login">
          <Button size="lg" className="w-full">
            <IconGitHub size={20} />
            Sign in with GitHub
          </Button>
        </Link>
        <p className="text-xs text-[var(--foreground-subtle)] mt-6">
          We&apos;ll request access to your repositories, user profile, and organization info
        </p>
      </div>
    </div>
  )
}
