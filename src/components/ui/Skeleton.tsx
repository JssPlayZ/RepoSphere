/**
 * Skeleton Component
 * Loading placeholder
 */

interface SkeletonProps {
    className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
    return (
        <div
            className={`
        animate-pulse
        bg-[var(--background-tertiary)]
        rounded
        ${className}
      `}
        />
    )
}

export function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }) {
    return (
        <div className={`space-y-2 ${className}`}>
            {Array.from({ length: lines }).map((_, i) => (
                <Skeleton
                    key={i}
                    className={`h-4 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`}
                />
            ))}
        </div>
    )
}

export function SkeletonCard({ className = '' }: { className?: string }) {
    return (
        <div className={`p-6 rounded-xl border border-[var(--border)] bg-[var(--background-secondary)] ${className}`}>
            <div className="flex items-center gap-4 mb-4">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/2" />
                </div>
            </div>
            <SkeletonText lines={2} />
        </div>
    )
}
