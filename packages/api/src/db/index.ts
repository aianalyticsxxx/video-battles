import pg from 'pg'
import { createClient } from 'redis'

const { Pool } = pg

// PostgreSQL connection pool
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

// Redis client
export const redis = createClient({
  url: process.env.REDIS_URL,
})

redis.on('error', (err) => {
  console.error('Redis Client Error', err)
})

export async function initDatabase() {
  try {
    // Test PostgreSQL connection
    const client = await pool.connect()
    console.log('PostgreSQL connected')
    client.release()

    // Connect Redis
    await redis.connect()
    console.log('Redis connected')
  } catch (error) {
    console.error('Database initialization error:', error)
    throw error
  }
}

// Helper to convert snake_case to camelCase
export function toCamelCase<T>(row: Record<string, unknown>): T {
  const result: Record<string, unknown> = {}
  for (const key in row) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
      letter.toUpperCase()
    )
    result[camelKey] = row[key]
  }
  return result as T
}

// Helper for parameterized queries
export async function query<T>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await pool.query(text, params)
  return result.rows.map((row) => toCamelCase<T>(row))
}

export async function queryOne<T>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const results = await query<T>(text, params)
  return results[0] || null
}

// Raw query without camelCase conversion
export async function queryRaw<T>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await pool.query(text, params)
  return result.rows as T[]
}
