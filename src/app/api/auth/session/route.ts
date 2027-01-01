import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { adminAuth } from '@/lib/firebaseAdmin'
import { cookies } from 'next/headers'
import { logger } from '@/lib/logger'
import { isOwnerEmail } from '@/lib/auth-access'
import {
  checkIpBurstLimit,
  formatLockoutDuration,
  getClientIp,
  getOtpLimitState,
  recordOtpFailure,
  resetOtpLimits,
} from '@/lib/otpRateLimit'

function verifySpecialOtp(provided?: unknown): boolean {
  const expected = process.env.GPD_SPECIAL_ACCESS_OTP?.trim()
  if (!expected || typeof provided !== 'string') return false
  const clean = provided.trim()
  if (clean.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(clean), Buffer.from(expected))
}

// Set session cookie
export async function POST(request: NextRequest) {
  logger.log('Session API: POST request received')
  const startTime = Date.now()
  
  try {
    const clientIp = getClientIp(request)
    const burst = checkIpBurstLimit(clientIp)
    if (!burst.allowed) {
      return NextResponse.json(
        {
          error: `Too many requests. Please wait ${formatLockoutDuration(burst.retryAfterSec)} and try again.`,
          code: 'RATE_LIMITED',
          retryAfterSec: burst.retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(burst.retryAfterSec) },
        }
      )
    }

    const requestBody = await request.json()
    logger.log('Session API: Request body parsed in', Date.now() - startTime, 'ms')
    const { token, specialOtp } = requestBody

    if (!token) {
      logger.error('Session API: No token provided')
      return NextResponse.json(
        { error: 'Token is required', code: 'NO_TOKEN' },
        { status: 400 }
      )
    }

    const verifyStartTime = Date.now()
    // Verify the ID token
    const decodedToken = await adminAuth.verifyIdToken(token)
    logger.log('Session API: Token verified for user:', decodedToken.uid, 'in', Date.now() - verifyStartTime, 'ms')

    // Fail-closed owner lock: only gauravpatil9262@gmail.com may enter without a special OTP
    if (!isOwnerEmail(decodedToken.email)) {
      const cookieStore = await cookies()
      const clearSessionCookie = () => {
        cookieStore.set('session', '', {
          maxAge: 0,
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
        })
      }

      const identifier = (decodedToken.email || decodedToken.uid).trim().toLowerCase()
      const hasSubmittedOtp = typeof specialOtp === 'string' && specialOtp.trim().length > 0
      const currentLimit = await getOtpLimitState({ ip: clientIp, identifier })

      if (currentLimit.locked) {
        clearSessionCookie()
        const activeLimit = hasSubmittedOtp
          ? await recordOtpFailure({ ip: clientIp, identifier })
          : currentLimit
        return NextResponse.json(
          {
            error: hasSubmittedOtp
              ? `Locked out. Repeated attempts extended lock to ${formatLockoutDuration(activeLimit.retryAfterSec)}.`
              : `Too many failed OTP attempts. Locked for ${formatLockoutDuration(activeLimit.retryAfterSec)}.`,
            code: 'SPECIAL_OTP_LOCKED',
            email: decodedToken.email || null,
            attemptsRemaining: 0,
            maxAttempts: activeLimit.maxAttempts,
            lockedUntil: activeLimit.lockedUntil,
            retryAfterSec: activeLimit.retryAfterSec,
            lockoutCount: activeLimit.lockoutCount,
            serverNow: activeLimit.serverNow,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(activeLimit.retryAfterSec) },
          }
        )
      }

      if (!verifySpecialOtp(specialOtp)) {
        clearSessionCookie()

        if (!hasSubmittedOtp) {
          return NextResponse.json(
            {
              error: "This drive is locked to Gaurav. Enter Gaurav's special permission OTP to continue.",
              code: 'SPECIAL_OTP_REQUIRED',
              email: decodedToken.email || null,
              attemptsRemaining: currentLimit.attemptsRemaining,
              maxAttempts: currentLimit.maxAttempts,
              lockedUntil: currentLimit.lockedUntil,
              retryAfterSec: currentLimit.retryAfterSec,
              lockoutCount: currentLimit.lockoutCount,
              serverNow: currentLimit.serverNow,
            },
            { status: 403 }
          )
        }

        const updatedLimit = await recordOtpFailure({ ip: clientIp, identifier })
        if (updatedLimit.locked) {
          return NextResponse.json(
            {
              error: `Maximum attempts reached. Locked for ${formatLockoutDuration(updatedLimit.retryAfterSec)}.`,
              code: 'SPECIAL_OTP_LOCKED',
              email: decodedToken.email || null,
              attemptsRemaining: 0,
              maxAttempts: updatedLimit.maxAttempts,
              lockedUntil: updatedLimit.lockedUntil,
              retryAfterSec: updatedLimit.retryAfterSec,
              lockoutCount: updatedLimit.lockoutCount,
              serverNow: updatedLimit.serverNow,
            },
            {
              status: 429,
              headers: { 'Retry-After': String(updatedLimit.retryAfterSec) },
            }
          )
        }

        const left = updatedLimit.attemptsRemaining
        return NextResponse.json(
          {
            error: `Invalid OTP. ${left} attempt${left === 1 ? '' : 's'} remaining before lockout.`,
            code: 'SPECIAL_OTP_INVALID',
            email: decodedToken.email || null,
            attemptsRemaining: left,
            maxAttempts: updatedLimit.maxAttempts,
            lockedUntil: null,
            retryAfterSec: 0,
            lockoutCount: updatedLimit.lockoutCount,
            serverNow: updatedLimit.serverNow,
          },
          { status: 403 }
        )
      }

      await resetOtpLimits({ ip: clientIp, identifier })
    }

    // Create session cookie
    const expiresIn = 60 * 60 * 24 * 5 * 1000 // 5 days
    const cookieStartTime = Date.now()
    const sessionCookie = await adminAuth.createSessionCookie(token, {
      expiresIn,
    })
    logger.log('Session API: Session cookie created in', Date.now() - cookieStartTime, 'ms')

    const cookieStore = await cookies()

    // Set the session cookie (maxAge is in seconds, createSessionCookie expiresIn is in ms)
    cookieStore.set('session', sessionCookie, {
      maxAge: Math.floor(expiresIn / 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })

    logger.log('Session API: Session cookie set successfully')
    logger.log('Session API: Total request time:', Date.now() - startTime, 'ms')
    return NextResponse.json(
      { success: true, uid: decodedToken.uid },
      { status: 200 }
    )
  } catch (error: any) {
    logger.error('Session API: Error creating session:', error)
    logger.error('Session API: Error occurred after', Date.now() - startTime, 'ms')
    logger.error('Session API: Error stack:', error.stack)
    
    // Provide more specific error responses
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json(
        { error: 'Token expired', code: 'TOKEN_EXPIRED' },
        { status: 401 }
      )
    }
    
    if (error.code === 'auth/id-token-revoked') {
      return NextResponse.json(
        { error: 'Token revoked', code: 'TOKEN_REVOKED' },
        { status: 401 }
      )
    }
    
    if (error.code === 'auth/invalid-id-token') {
      return NextResponse.json(
        { error: 'Invalid token', code: 'INVALID_TOKEN' },
        { status: 401 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create session', code: 'SESSION_ERROR' },
      { status: 500 }
    )
  }
}

// Clear session cookie
export async function DELETE() {
  try {
    logger.log('Session API: Clearing session cookie...')
    const cookieStore = await cookies()
    
    // Clear the session cookie
    cookieStore.set('session', '', {
      maxAge: 0,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    })

    logger.log('Session API: Session cookie cleared successfully')
    return NextResponse.json(
      { success: true },
      { status: 200 }
    )
  } catch (error) {
    logger.error('Session API: Error clearing session:', error)
    return NextResponse.json(
      { error: 'Failed to clear session', code: 'CLEAR_ERROR' },
      { status: 500 }
    )
  }
}

// Verify session
export async function GET() {
  try {
    const cookieStore = await cookies()
    const session = cookieStore.get('session')

    if (!session?.value) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      )
    }

    // Verify the session cookie
    const decodedClaims = await adminAuth.verifySessionCookie(
      session.value,
      true // checkRevoked
    )

    return NextResponse.json(
      { 
        authenticated: true, 
        uid: decodedClaims.uid,
        email: decodedClaims.email 
      },
      { status: 200 }
    )
  } catch (error) {
    logger.error('Error verifying session:', error)
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    )
  }
}