import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/firebaseAdmin'
import { getAuthenticatedUser } from '@/lib/serverAuth'
import { checkApiRateLimit, getClientIp } from '@/lib/otpRateLimit'
import { logger } from '@/lib/logger'
import { formatInTimeZone } from 'date-fns-tz'

function monthKey(now = new Date()) {
  const tz = process.env.QUOTA_TZ || 'UTC'
  return formatInTimeZone(now, tz, 'yyyy-MM')
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const limit = checkApiRateLimit('quota:activity', `${getClientIp(req)}:${user.uid}`, 60, 60_000)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      )
    }

    const body = await req.json().catch(() => ({}))
    const { projectId = 'default', action, bytes = 0 } = body

    if (!['upload', 'delete'].includes(action)) {
      return NextResponse.json({ error: 'invalid action' }, { status: 400 })
    }

    const numericBytes = Number(bytes)
    if (!Number.isFinite(numericBytes) || numericBytes < 0 || !Number.isSafeInteger(Math.floor(numericBytes))) {
      return NextResponse.json({ error: 'invalid bytes' }, { status: 400 })
    }
    const safeBytes = Math.floor(numericBytes)

    const db = getDb()
    const at = new Date()
    const key = monthKey(at)

    await db.collection('usage_events').add({
      projectId,
      userId: user.uid,
      action,
      bytes: safeBytes,
      at,
      monthKey: key,
    })

    const snapRef = db.collection('usage_snapshots').doc(key)
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(snapRef)
      const data = snap.exists
        ? {
            usedPhysicalBytes: snap.data()?.usedPhysicalBytes || 0,
            deletedBytesAccrued: snap.data()?.deletedBytesAccrued || 0,
            updatedAt: at,
          }
        : {
            usedPhysicalBytes: 0,
            deletedBytesAccrued: 0,
            updatedAt: at,
          }

      if (action === 'upload') {
        data.usedPhysicalBytes += safeBytes
      }
      if (action === 'delete') {
        data.usedPhysicalBytes = Math.max(0, data.usedPhysicalBytes - safeBytes)
        data.deletedBytesAccrued += safeBytes
      }
      data.updatedAt = at

      tx.set(snapRef, data, { merge: true })
    })

    return NextResponse.json({ ok: true, monthKey: key })
  } catch (error) {
    logger.server('error', 'api.quota_activity_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to log activity' }, { status: 500 })
  }
}
