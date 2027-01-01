import { NextRequest, NextResponse } from 'next/server'
import { adminFirestore } from '@/lib/firebaseAdmin'
import { getAuthenticatedUser } from '@/lib/serverAuth'
import { checkApiRateLimit, getClientIp } from '@/lib/otpRateLimit'
import { logger } from '@/lib/logger'

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const parentId = searchParams.get('parentId') || null

    const snap = await adminFirestore
      .collection('folders')
      .where('userId', '==', user.uid)
      .where('parentId', '==', parentId)
      .where('trashed', '==', false)
      .orderBy('createdAt', 'desc')
      .limit(100)
      .get()

    const folders = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    return NextResponse.json({ success: true, folders })
  } catch (error) {
    logger.server('error', 'api.folders_get_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to get folders' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const limit = checkApiRateLimit('folders:write', `${getClientIp(request)}:${user.uid}`, 60, 60_000)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      )
    }

    const { name, parentId } = await request.json()
    const trimmedName = typeof name === 'string' ? name.trim() : ''
    if (!trimmedName || trimmedName.length > 255) {
      return NextResponse.json({ error: 'Valid folder name is required' }, { status: 400 })
    }

    const folderRef = await adminFirestore.collection('folders').add({
      userId: user.uid,
      name: trimmedName,
      parentId: parentId || null,
      trashed: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    return NextResponse.json({
      success: true,
      folderId: folderRef.id,
    })
  } catch (error) {
    logger.server('error', 'api.folders_post_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to create folder' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { folderId } = await request.json()
    if (!folderId || typeof folderId !== 'string') {
      return NextResponse.json({ error: 'Folder ID is required' }, { status: 400 })
    }

    const folderRef = adminFirestore.collection('folders').doc(folderId)
    const folderDoc = await folderRef.get()
    if (!folderDoc.exists) {
      return NextResponse.json({ error: 'Folder not found' }, { status: 404 })
    }
    if (folderDoc.data()?.userId !== user.uid) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await folderRef.delete()
    return NextResponse.json({ success: true })
  } catch (error) {
    logger.server('error', 'api.folders_delete_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to delete folder' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { folderId, newName } = await request.json()
    const trimmedName = typeof newName === 'string' ? newName.trim() : ''
    if (!folderId || typeof folderId !== 'string' || !trimmedName || trimmedName.length > 255) {
      return NextResponse.json(
        { error: 'Folder ID and valid new name are required' },
        { status: 400 }
      )
    }

    const folderRef = adminFirestore.collection('folders').doc(folderId)
    const folderDoc = await folderRef.get()
    if (!folderDoc.exists) {
      return NextResponse.json({ error: 'Folder not found' }, { status: 404 })
    }
    if (folderDoc.data()?.userId !== user.uid) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await folderRef.update({
      name: trimmedName,
      updatedAt: new Date(),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.server('error', 'api.folders_patch_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to rename folder' }, { status: 500 })
  }
}
