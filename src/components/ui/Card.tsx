/**
 * Card Component
 * Container with consistent styling
 */

import { HTMLAttributes, forwardRef } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    hover?: boolean
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
    ({ className = '', hover = false, children, ...props }, ref) => {
        return (
            <div
                ref={ref}
                className={`
          bg-[var(--background-secondary)]
          border border-[var(--border)]
          rounded-xl
          ${hover ? 'hover:border-[var(--border-hover)] transition-colors' : ''}
          ${className}
        `}
                {...props}
            >
                {children}
            </div>
        )
    }
)

Card.displayName = 'Card'

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    ({ className = '', children, ...props }, ref) => {
        return (
            <div
                ref={ref}
                className={`px-6 py-4 border-b border-[var(--border)] ${className}`}
                {...props}
            >
                {children}
            </div>
        )
    }
)

CardHeader.displayName = 'CardHeader'

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    ({ className = '', children, ...props }, ref) => {
        return (
            <div ref={ref} className={`px-6 py-4 ${className}`} {...props}>
                {children}
            </div>
        )
    }
)

CardContent.displayName = 'CardContent'
