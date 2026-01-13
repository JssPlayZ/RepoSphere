/**
 * Button Component
 * Clean, minimal button with variants
 */

import { ButtonHTMLAttributes, forwardRef } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant
    size?: ButtonSize
    loading?: boolean
}

const variantStyles: Record<ButtonVariant, string> = {
    primary: `
    bg-[var(--accent)] text-white
    hover:bg-[var(--accent-hover)]
    active:bg-[var(--accent-muted)]
  `,
    secondary: `
    bg-[var(--background-tertiary)] text-[var(--foreground)]
    border border-[var(--border)]
    hover:bg-[var(--background-secondary)] hover:border-[var(--border-hover)]
  `,
    ghost: `
    bg-transparent text-[var(--foreground-muted)]
    hover:bg-[var(--background-tertiary)] hover:text-[var(--foreground)]
  `,
    danger: `
    bg-[var(--error)] text-white
    hover:bg-red-600
  `,
}

const sizeStyles: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className = '', variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
        return (
            <button
                ref={ref}
                disabled={disabled || loading}
                className={`
          inline-flex items-center justify-center gap-2
          font-medium rounded-lg
          transition-colors duration-150
          disabled:opacity-50 disabled:cursor-not-allowed
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${className}
        `}
                {...props}
            >
                {loading && (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                )}
                {children}
            </button>
        )
    }
)

Button.displayName = 'Button'
