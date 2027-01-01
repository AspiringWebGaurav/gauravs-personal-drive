import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/serverAuth'
import { checkApiRateLimit, getClientIp } from '@/lib/otpRateLimit'
import { logger } from '@/lib/logger'

const ALLOWED_STORAGE_HOSTS = new Set([
  'firebasestorage.googleapis.com',
  'storage.googleapis.com',
])

function isAllowedStorageUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:') return null
    if (!ALLOWED_STORAGE_HOSTS.has(parsed.hostname)) return null

    const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim()
    if (bucket) {
      const encodedBucket = encodeURIComponent(bucket)
      const matchesFirebase =
        parsed.hostname === 'firebasestorage.googleapis.com' &&
        (parsed.pathname.startsWith(`/v0/b/${bucket}/`) ||
          parsed.pathname.startsWith(`/v0/b/${encodedBucket}/`))
      const matchesGcs =
        parsed.hostname === 'storage.googleapis.com' &&
        parsed.pathname.startsWith(`/${bucket}/`)
      if (!matchesFirebase && !matchesGcs) return null
    }

    return parsed
  } catch {
    return null
  }
}

function sanitizeFilename(input: string): string {
  const cleaned = input
    .replace(/[\r\n"\\/]/g, '_')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim()
  return cleaned.slice(0, 180) || 'download'
}

async function fetchWithRetry(url: string, attempts = 2): Promise<Response> {
  let lastError: unknown
  for (let i = 0; i <= attempts; i++) {
    try {
      const response = await fetch(url, {
        redirect: 'error',
        signal: AbortSignal.timeout(15_000),
      })
      if (response.status !== 429 && response.status < 500) {
        return response
      }
      if (i === attempts) return response
    } catch (error) {
      lastError = error
      if (i === attempts) throw error
    }
    const jitterMs = Math.floor(Math.random() * 150)
    await new Promise((resolve) => setTimeout(resolve, 200 * (i + 1) + jitterMs))
  }
  throw lastError instanceof Error ? lastError : new Error('Upstream fetch failed')
}

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser(req)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const limit = checkApiRateLimit('download', `${getClientIp(req)}:${user.uid}`, 40, 60_000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many download requests. Please retry shortly.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
    )
  }

  const { searchParams } = new URL(req.url)
  const fileUrl = searchParams.get('url')
  const rawFilename = searchParams.get('filename') || 'download'

  if (!fileUrl) {
    return NextResponse.json({ error: 'Missing file URL' }, { status: 400 })
  }

  const parsedUrl = isAllowedStorageUrl(fileUrl)
  if (!parsedUrl) {
    return NextResponse.json({ error: 'Invalid or disallowed file URL' }, { status: 400 })
  }

  try {
    const response = await fetchWithRetry(parsedUrl.toString())

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch file from storage' },
        { status: response.status === 404 ? 404 : 502 }
      )
    }

    const safeName = sanitizeFilename(rawFilename)
    const headers = new Headers()
    headers.set('Content-Disposition', `attachment; filename="${safeName}"`)
    headers.set(
      'Content-Type',
      response.headers.get('Content-Type') || 'application/octet-stream'
    )
    const contentLength = response.headers.get('Content-Length')
    if (contentLength) {
      headers.set('Content-Length', contentLength)
    }
    headers.set('X-Content-Type-Options', 'nosniff')

    return new NextResponse(response.body, {
      status: 200,
      headers,
    })
  } catch (error) {
    logger.server('error', 'api.download_failed', {
      message: error instanceof Error ? error.message : 'unknown',
    })
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 })
  }
}
