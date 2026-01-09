import { Pool } from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

// Create PostgreSQL connection pool
const connectionString = process.env.DATABASE_URL

// Prevent multiple instances of Prisma Client in development
const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined
    pool: Pool | undefined
}

function createPrismaClient(): PrismaClient {
    if (!connectionString) {
        throw new Error('DATABASE_URL environment variable is not set')
    }

    const pool = globalForPrisma.pool ?? new Pool({ connectionString })
    const adapter = new PrismaPg(pool)

    const client = new PrismaClient({
        adapter,
        log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    })

    if (process.env.NODE_ENV !== 'production') {
        globalForPrisma.pool = pool
    }

    return client
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma
}

export default prisma
