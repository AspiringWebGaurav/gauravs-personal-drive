import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { adminAuth } from '@/lib/firebaseAdmin'

export interface VerifiedSessionUser {
  uid: string
  email: string | null
  source: 'bearer' | 'session'
}

/**
 * Verifies the caller via either an `Authorization: Bearer <idToken>` header
 * or the HTTP-only Firebase `session` cookie (checking revocation).
 * Returns null when unauthenticated or invalid.
 */
export async function getAuthenticatedUser(
  request?: NextRequest
): Promise<VerifiedSessionUser | null> {
  const authHeader = request?.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim()
    if (!token) return null
    try {
      const decoded = await adminAuth.verifyIdToken(token, true)
      return {
        uid: decoded.uid,
        email: decoded.email ?? null,
        source: 'bearer',
      }
    } catch {
      return null
    }
  }

  try {
    const cookieStore = await cookies()
    const session = cookieStore.get('session')?.value
    if (!session) return null
    const decoded = await adminAuth.verifySessionCookie(session, true)
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      source: 'session',
    }
  } catch {
    return null
  }
}
