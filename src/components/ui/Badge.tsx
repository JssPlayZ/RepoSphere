/**
 * Badge Component
 * Status and label badges
 */

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info'

interface BadgeProps {
    children: React.ReactNode
    variant?: BadgeVariant
    className?: string
}

const variantStyles: Record<BadgeVariant, string> = {
    default: 'bg-[var(--background-tertiary)] text-[var(--foreground-muted)]',
    success: 'bg-green-500/10 text-green-400',
    warning: 'bg-yellow-500/10 text-yellow-400',
    error: 'bg-red-500/10 text-red-400',
    info: 'bg-blue-500/10 text-blue-400',
}

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
    return (
        <span
            className={`
        inline-flex items-center
        px-2 py-0.5
        text-xs font-medium
        rounded-md
        ${variantStyles[variant]}
        ${className}
      `}
        >
            {children}
        </span>
    )
}
