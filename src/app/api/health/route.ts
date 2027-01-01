import { NextResponse } from 'next/server'
import { adminFirestore } from '@/lib/firebaseAdmin'
import { logger } from '@/lib/logger'

export async function GET() {
  const timestamp = new Date().toISOString()
  let database: 'ok' | 'degraded' = 'ok'

  try {
    await Promise.race([
      adminFirestore.collection('usage_snapshots').limit(1).get(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('health_timeout')), 3000)
      ),
    ])
  } catch (error) {
    database = 'degraded'
    logger.server('error', 'health.firestore_check_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
  }

  const healthy = database === 'ok'
  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      timestamp,
      services: {
        database,
      },
    },
    { status: healthy ? 200 : 503 }
  )
}