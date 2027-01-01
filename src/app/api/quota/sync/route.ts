import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { getDb } from '@/lib/firebaseAdmin'
import { getAuthenticatedUser } from '@/lib/serverAuth'
import { isOwnerEmail } from '@/lib/auth-access'
import { formatInTimeZone } from 'date-fns-tz'

function monthKey(now = new Date()) {
  const tz = process.env.QUOTA_TZ || 'UTC'
  return formatInTimeZone(now, tz, 'yyyy-MM')
}

function hasValidSyncApiKey(req: NextRequest): boolean {
  const apiKey = process.env.QUOTA_SYNC_API_KEY?.trim()
  if (!apiKey) return false
  const authHeader = req.headers.get('authorization') || ''
  const expected = `Bearer ${apiKey}`
  if (authHeader.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected))
}

async function authorizeSync(req: NextRequest): Promise<boolean> {
  if (hasValidSyncApiKey(req)) return true
  const user = await getAuthenticatedUser(req)
  return Boolean(user && isOwnerEmail(user.email))
}

async function calculateActualUsageFromFiles() {
  const db = getDb()
  const filesSnapshot = await db.collection('files').get()
  let usedPhysicalBytes = 0
  let fileCount = 0

  filesSnapshot.docs.forEach((doc) => {
    const data = doc.data()
    if (data.size && typeof data.size === 'number') {
      usedPhysicalBytes += data.size
      fileCount++
    }
  })

  return { usedPhysicalBytes, fileCount }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await authorizeSync(req))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const db = getDb()
    const key = monthKey()
    const now = new Date()

    const { usedPhysicalBytes, fileCount } = await calculateActualUsageFromFiles()

    const snapRef = db.collection('usage_snapshots').doc(key)
    const snap = await snapRef.get()

    const currentData = snap.exists ? snap.data() : {}
    const deletedBytesAccrued = currentData?.deletedBytesAccrued || 0

    const updatedData = {
      usedPhysicalBytes,
      deletedBytesAccrued,
      fileCount,
      updatedAt: now,
      lastSyncAt: now,
      syncMethod: 'background-job',
    }

    await snapRef.set(updatedData, { merge: true })

    await db.collection('sync_logs').add({
      monthKey: key,
      syncedAt: now,
      usedPhysicalBytes,
      fileCount,
      deletedBytesAccrued,
      status: 'success',
    })

    return NextResponse.json({
      success: true,
      monthKey: key,
      usedPhysicalBytes,
      deletedBytesAccrued,
      fileCount,
      totalBillable: usedPhysicalBytes + deletedBytesAccrued,
      syncedAt: now.toISOString(),
    })
  } catch (error) {
    console.error('Error in background sync:', error)

    try {
      const db = getDb()
      await db.collection('sync_logs').add({
        monthKey: monthKey(),
        syncedAt: new Date(),
        error: error instanceof Error ? error.message : String(error),
        status: 'error',
      })
    } catch (logError) {
      console.error('Failed to log sync error:', logError)
    }

    return NextResponse.json({ error: 'Sync failed' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    if (!(await authorizeSync(req))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const currentMonth = searchParams.get('month') || monthKey()

    const db = getDb()
    const snap = await db.collection('usage_snapshots').doc(currentMonth).get()
    const snapshotData = snap.exists ? snap.data() : null

    const logsSnapshot = await db
      .collection('sync_logs')
      .where('monthKey', '==', currentMonth)
      .orderBy('syncedAt', 'desc')
      .limit(5)
      .get()

    const logs = logsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }))

    return NextResponse.json({
      monthKey: currentMonth,
      snapshot: snapshotData,
      recentSyncs: logs,
      lastSync: logs.length > 0 ? (logs[0] as { syncedAt?: unknown }).syncedAt : null,
    })
  } catch (error) {
    console.error('Error getting sync status:', error)
    return NextResponse.json({ error: 'Failed to get sync status' }, { status: 500 })
  }
}
