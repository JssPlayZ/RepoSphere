/**
 * Avatar Component
 * User/contributor avatar with fallback
 */

import Image from 'next/image'

interface AvatarProps {
    src?: string | null
    alt: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
    className?: string
}

const sizeMap = {
    sm: 24,
    md: 32,
    lg: 40,
    xl: 56,
}

const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-10 h-10 text-base',
    xl: 'w-14 h-14 text-lg',
}

export function Avatar({ src, alt, size = 'md', className = '' }: AvatarProps) {
    const initials = alt
        .split(' ')
        .map((word) => word[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()

    if (src) {
        return (
            <Image
                src={src}
                alt={alt}
                width={sizeMap[size]}
                height={sizeMap[size]}
                className={`rounded-full object-cover ${sizeClasses[size]} ${className}`}
            />
        )
    }

    return (
        <div
            className={`
        inline-flex items-center justify-center
        rounded-full
        bg-[var(--accent-subtle)]
        text-[var(--accent)]
        font-medium
        ${sizeClasses[size]}
        ${className}
      `}
        >
            {initials}
        </div>
    )
}
