import { NextRequest, NextResponse } from 'next/server'
import { adminFirestore, adminStorage } from '@/lib/firebaseAdmin'
import { getAuthenticatedUser } from '@/lib/serverAuth'
import { checkApiRateLimit, getClientIp } from '@/lib/otpRateLimit'
import { logger } from '@/lib/logger'

async function logQuotaActivity(userId: string, action: 'upload' | 'delete', bytes: number) {
  try {
    const safeBytes = Number.isFinite(bytes) && bytes > 0 ? Math.floor(bytes) : 0
    const at = new Date()
    const key = `${at.getUTCFullYear()}-${String(at.getUTCMonth() + 1).padStart(2, '0')}`

    await adminFirestore.collection('usage_events').add({
      projectId: 'default',
      userId,
      action,
      bytes: safeBytes,
      at,
      monthKey: key,
    })

    const snapRef = adminFirestore.collection('usage_snapshots').doc(key)
    await adminFirestore.runTransaction(async (tx) => {
      const snap = await tx.get(snapRef)
      const data: {
        usedPhysicalBytes: number
        deletedBytesAccrued: number
        updatedAt: Date
      } = snap.exists
        ? {
            usedPhysicalBytes: snap.data()?.usedPhysicalBytes || 0,
            deletedBytesAccrued: snap.data()?.deletedBytesAccrued || 0,
            updatedAt: at,
          }
        : { usedPhysicalBytes: 0, deletedBytesAccrued: 0, updatedAt: at }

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
  } catch (error) {
    console.warn('Failed to log quota activity directly:', error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const limit = checkApiRateLimit('files:write', `${getClientIp(request)}:${user.uid}`, 60, 60_000)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      )
    }

    const body = await request.json()
    const { fileName, fileSize, storagePath, downloadURL } = body

    if (
      typeof fileName !== 'string' ||
      !fileName.trim() ||
      typeof storagePath !== 'string' ||
      !storagePath.trim() ||
      typeof downloadURL !== 'string' ||
      !downloadURL.trim() ||
      fileSize === undefined ||
      fileSize === null
    ) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const numericSize = Number(fileSize)
    if (!Number.isFinite(numericSize) || numericSize < 0 || !Number.isSafeInteger(Math.floor(numericSize))) {
      return NextResponse.json({ error: 'Invalid file size' }, { status: 400 })
    }

    await logQuotaActivity(user.uid, 'upload', numericSize)

    return NextResponse.json({
      success: true,
      message: 'Upload validated successfully',
      userId: user.uid,
    })
  } catch (error) {
    logger.server('error', 'api.files_post_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json(
      { error: 'Server error during upload validation' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const folderId = searchParams.get('folderId') || null

    const snap = await adminFirestore
      .collection('files')
      .where('userId', '==', user.uid)
      .where('folderId', '==', folderId)
      .where('trashed', '==', false)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get()

    const files = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    return NextResponse.json({ success: true, files })
  } catch (error) {
    logger.server('error', 'api.files_get_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to get files' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { fileId } = await request.json()
    if (!fileId || typeof fileId !== 'string') {
      return NextResponse.json({ error: 'File ID is required' }, { status: 400 })
    }

    const fileRef = adminFirestore.collection('files').doc(fileId)
    const fileDoc = await fileRef.get()
    if (!fileDoc.exists) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    const fileData = fileDoc.data()
    if (fileData?.userId !== user.uid) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const deletionSize = typeof fileData?.size === 'number' ? fileData.size : 0
    const storagePath = typeof fileData?.storagePath === 'string' ? fileData.storagePath : null

    await fileRef.delete()

    if (storagePath && !storagePath.includes('..')) {
      try {
        await adminStorage.bucket().file(storagePath).delete()
      } catch (storageError) {
        console.warn('File may not exist in storage:', storageError)
      }
    }

    if (deletionSize > 0) {
      await logQuotaActivity(user.uid, 'delete', deletionSize)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.server('error', 'api.files_delete_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { fileId, newName } = await request.json()
    const trimmedName = typeof newName === 'string' ? newName.trim() : ''
    if (!fileId || typeof fileId !== 'string' || !trimmedName || trimmedName.length > 255) {
      return NextResponse.json(
        { error: 'File ID and valid new name are required' },
        { status: 400 }
      )
    }

    const fileRef = adminFirestore.collection('files').doc(fileId)
    const fileDoc = await fileRef.get()
    if (!fileDoc.exists) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }
    if (fileDoc.data()?.userId !== user.uid) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await fileRef.update({
      filename: trimmedName,
      updatedAt: new Date(),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.server('error', 'api.files_patch_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to rename file' }, { status: 500 })
  }
}
