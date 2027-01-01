'use client'

import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { onAuthStateChange, getAuthToken, signOut } from '@/lib/auth'
import type { User } from 'firebase/auth'
import { useRouter } from 'next/navigation'


import { logger } from '@/lib/logger'

interface AuthContextType {
  user: User | null
  loading: boolean
  error: string | null
  specialOtpRequired: boolean
  pendingEmail: string | null
  otpAttemptsRemaining: number
  otpMaxAttempts: number
  otpLockedUntil: number | null
  otpClockOffsetMs: number
  submitSpecialOtp: (otp: string) => Promise<{ ok: boolean; error?: string }>
  completeSpecialOtp: () => void
  cancelSpecialOtp: () => Promise<void>
  signOut: () => Promise<void>
  refreshToken: () => Promise<string | null>
  clearError: () => void
  retryAuth: () => void
  isTokenReady: boolean
  getValidToken: () => Promise<string | null>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: React.ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [pendingUser, setPendingUser] = useState<User | null>(null)
  const [specialOtpRequired, setSpecialOtpRequired] = useState(false)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const [otpAttemptsRemaining, setOtpAttemptsRemaining] = useState(3)
  const [otpMaxAttempts, setOtpMaxAttempts] = useState(3)
  const [otpLockedUntil, setOtpLockedUntil] = useState<number | null>(null)
  const [clockOffsetMs, setClockOffsetMs] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [isTokenReady, setIsTokenReady] = useState(false)
  const verifiedPendingUserRef = useRef<User | null>(null)
  const router = useRouter()

  const persistOtpState = (state: {
    email: string | null
    attemptsRemaining: number
    maxAttempts: number
    lockedUntil: number | null
  }) => {
    try {
      window.localStorage.setItem('gpd_auth_hint', '0')
      window.localStorage.setItem('gpd_otp_pending', state.email || '1')
      window.localStorage.setItem('gpd_otp_state', JSON.stringify(state))
      document.documentElement.dataset.authHint = '0'
      document.documentElement.dataset.otpPending = '1'
    } catch {}
  }

  const clearOtpState = () => {
    try {
      window.localStorage.removeItem('gpd_otp_pending')
      window.localStorage.removeItem('gpd_otp_state')
      delete document.documentElement.dataset.otpPending
    } catch {}
  }

  const syncServerClock = (serverNow: unknown) => {
    if (typeof serverNow === 'number' && Number.isFinite(serverNow)) {
      setClockOffsetMs(serverNow - Date.now())
    }
  }

  // Exact dynamic unlock lifecycle: schedules a single timeout for the remaining lockout
  // and reconciles immediately on tab visibility/focus (e.g. waking from sleep).
  useEffect(() => {
    if (!otpLockedUntil) return

    const reconcile = () => {
      const serverAlignedNow = Date.now() + clockOffsetMs
      const remaining = otpLockedUntil - serverAlignedNow
      if (remaining <= 0) {
        setOtpLockedUntil(null)
        setOtpAttemptsRemaining(otpMaxAttempts)
        persistOtpState({
          email: pendingEmail,
          attemptsRemaining: otpMaxAttempts,
          maxAttempts: otpMaxAttempts,
          lockedUntil: null,
        })
        return true
      }
      return false
    }

    if (reconcile()) return

    const delayMs = Math.max(0, Math.min(2_147_483_647, otpLockedUntil - (Date.now() + clockOffsetMs)))
    const timeoutId = window.setTimeout(reconcile, delayMs + 50)
    const onWake = () => {
      if (document.visibilityState === 'visible') reconcile()
    }
    window.addEventListener('focus', onWake)
    document.addEventListener('visibilitychange', onWake)

    return () => {
      window.clearTimeout(timeoutId)
      window.removeEventListener('focus', onWake)
      document.removeEventListener('visibilitychange', onWake)
    }
  }, [otpLockedUntil, otpMaxAttempts, pendingEmail, clockOffsetMs])

  // Hydrate pending OTP/lockout state immediately on client mount so hard refresh
  // shows the OTP/locked screen right away without waiting for Firebase + network.
  useEffect(() => {
    try {
      const pending = window.localStorage.getItem('gpd_otp_pending')
      if (!pending) return
      const rawState = window.localStorage.getItem('gpd_otp_state')
      if (rawState) {
        const parsed = JSON.parse(rawState) as {
          email?: string | null
          attemptsRemaining?: number
          maxAttempts?: number
          lockedUntil?: number | null
        }
        setPendingEmail(parsed.email || (pending !== '1' ? pending : null))
        if (typeof parsed.maxAttempts === 'number') setOtpMaxAttempts(parsed.maxAttempts)
        if (typeof parsed.attemptsRemaining === 'number') setOtpAttemptsRemaining(parsed.attemptsRemaining)
        setOtpLockedUntil(typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null)
      } else if (pending !== '1') {
        setPendingEmail(pending)
      }
      setSpecialOtpRequired(true)
    } catch {}
  }, [])

  const clearError = () => setError(null)

  const retryAuth = () => {
    setRetryCount(prev => prev + 1)
    setError(null)
    setLoading(true)
  }

  // Helper function to get a valid authentication token
  const getValidToken = async (): Promise<string | null> => {
    try {
      const currentUser = user
      if (!currentUser) {
        logger.warn('No authenticated user for token retrieval')
        return null
      }

      const token = await currentUser.getIdToken(true) // Force refresh
      return token
    } catch (error) {
      logger.error('Error getting valid token:', error)
      return null
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChange(async (firebaseUser) => {
      logger.auth('Auth state change detected:', firebaseUser ? `User: ${firebaseUser.email}` : 'No user')

      // Keep loading state true until all operations complete
      setLoading(true)
      setError(null)
      setIsTokenReady(false)

      if (firebaseUser) {
        logger.auth('Setting up authentication for user:', firebaseUser.email)

        try {
          // Step 1: Get and verify the authentication token
          logger.auth('Step 1: Getting authentication token...')
          const tokenPromise = firebaseUser.getIdToken(true) // Force refresh
          const tokenTimeout = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('TOKEN_TIMEOUT')), 8000)
          )

          const token = await Promise.race([tokenPromise, tokenTimeout])
          logger.auth('Authentication token obtained successfully')

          // Step 2: Set up session cookie with timeout
          logger.auth('Step 2: Setting up session cookie...')
          const controller = new AbortController()
          const sessionTimeout = setTimeout(() => {
            logger.error('Session setup timeout')
            controller.abort()
          }, 10000)

          const response = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
            signal: controller.signal,
          })

          clearTimeout(sessionTimeout)

          if (response.ok) {
            logger.auth('Session cookie set successfully')
            clearOtpState()
            try {
              window.localStorage.setItem('gpd_auth_hint', '1')
              document.documentElement.dataset.authHint = '1'
            } catch {}
            setPendingUser(null)
            setSpecialOtpRequired(false)
            setPendingEmail(null)
            // Step 3: Verify token is ready for Firestore
            const verifyToken = await firebaseUser.getIdToken()
            if (verifyToken) {
              logger.auth('Token verified and ready for Firestore operations')
              setUser(firebaseUser)
              setIsTokenReady(true)
              setRetryCount(0)
            } else {
              throw new Error('TOKEN_VERIFICATION_FAILED')
            }
          } else {
            // Handle session setup errors
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))

            // Owner lock: non-owner account requires Gaurav's special permission OTP
            if (
              (response.status === 403 &&
                (errorData.code === 'SPECIAL_OTP_REQUIRED' ||
                  errorData.code === 'SPECIAL_OTP_INVALID')) ||
              (response.status === 429 && errorData.code === 'SPECIAL_OTP_LOCKED')
            ) {
              const resolvedPendingEmail = errorData.email || firebaseUser.email || null
              syncServerClock(errorData.serverNow)
              const nextMaxAttempts =
                typeof errorData.maxAttempts === 'number' ? errorData.maxAttempts : 3
              const nextAttemptsRemaining =
                typeof errorData.attemptsRemaining === 'number'
                  ? errorData.attemptsRemaining
                  : nextMaxAttempts
              const nextLockedUntil =
                typeof errorData.lockedUntil === 'number' ? errorData.lockedUntil : null
              persistOtpState({
                email: resolvedPendingEmail,
                attemptsRemaining: nextAttemptsRemaining,
                maxAttempts: nextMaxAttempts,
                lockedUntil: nextLockedUntil,
              })
              setUser(null)
              setIsTokenReady(false)
              setPendingUser(firebaseUser)
              setPendingEmail(resolvedPendingEmail)
              setOtpMaxAttempts(nextMaxAttempts)
              setOtpAttemptsRemaining(nextAttemptsRemaining)
              setOtpLockedUntil(nextLockedUntil)
              setSpecialOtpRequired(true)
              setLoading(false)
              return
            }

            logger.error('Session setup failed:', errorData)

            // Try token refresh for specific errors
            if (errorData.code === 'TOKEN_EXPIRED' || errorData.code === 'TOKEN_REVOKED') {
              logger.auth('Attempting token refresh...')
              const newToken = await firebaseUser.getIdToken(true)
              const retryResponse = await fetch('/api/auth/session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: newToken }),
              })

              if (retryResponse.ok) {
                logger.auth('Token refresh successful')
                setUser(firebaseUser)
                setIsTokenReady(true)
                setError(null)
              } else {
                logger.error('Token refresh failed')
                setError('TOKEN_REFRESH_FAILED')
                // Still set user for Firebase operations
                setUser(firebaseUser)
                setIsTokenReady(true)
              }
            } else {
              setError('SESSION_ERROR')
              // Still set user for Firebase operations
              setUser(firebaseUser)
              setIsTokenReady(true)
            }
          }
        } catch (error: any) {
          logger.error('Authentication setup error:', error.message)

          // Categorize errors
          if (error.message === 'TOKEN_TIMEOUT') {
            setError('TIMEOUT')
          } else if (error.name === 'AbortError') {
            setError('TIMEOUT')
          } else if (error.message.includes('network')) {
            setError('NETWORK_ERROR')
          } else {
            setError('AUTH_SETUP_ERROR')
          }

          // Always set user for Firebase auth operations, even if session setup fails
          setUser(firebaseUser)
          setIsTokenReady(true) // Allow Firestore queries to proceed
        }
      } else {
        logger.auth('No authenticated user - clearing session')
        clearOtpState()
        try {
          window.localStorage.setItem('gpd_auth_hint', '0')
          document.documentElement.dataset.authHint = '0'
        } catch {}
        // Clear session cookie when user is not authenticated
        try {
          await fetch('/api/auth/session', { method: 'DELETE' })
        } catch (error) {
          logger.error('Error clearing session:', error)
        }
        setUser(null)
        setPendingUser(null)
        setSpecialOtpRequired(false)
        setPendingEmail(null)
        setIsTokenReady(false)
      }

      // Always set loading to false after operations complete
      setLoading(false)
      logger.auth('Authentication flow completed')
    })

    return unsubscribe
  }, [retryCount])

  const handleSignOut = async () => {
    try {
      setLoading(true)

      // Clear session cookie first
      await fetch('/api/auth/session', { method: 'DELETE' })

      try {
        window.localStorage.setItem('gpd_auth_hint', '0')
        document.documentElement.dataset.authHint = '0'
      } catch {}

      // Then sign out from Firebase
      await signOut()

      router.push('/logged-out')
    } catch (error) {
      logger.error('Error signing out:', error)
    } finally {
      setLoading(false)
    }
  }

  const refreshToken = async () => {
    try {
      return await getAuthToken()
    } catch (error) {
      logger.error('Error refreshing token:', error)
      return null
    }
  }

  const submitSpecialOtp = async (otp: string): Promise<{ ok: boolean; error?: string }> => {
    if (!pendingUser) {
      return { ok: false, error: 'Please sign in with Google first.' }
    }
    try {
      const token = await pendingUser.getIdToken(true)
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, specialOtp: otp }),
      })
      if (res.ok) {
        verifiedPendingUserRef.current = pendingUser
        setOtpAttemptsRemaining(otpMaxAttempts)
        setOtpLockedUntil(null)
        return { ok: true }
      }
      const data = await res.json().catch(() => ({}))
      syncServerClock(data.serverNow)
      const nextMaxAttempts =
        typeof data.maxAttempts === 'number' ? data.maxAttempts : otpMaxAttempts
      const nextAttemptsRemaining =
        typeof data.attemptsRemaining === 'number'
          ? data.attemptsRemaining
          : otpAttemptsRemaining
      const nextLockedUntil =
        typeof data.lockedUntil === 'number'
          ? data.lockedUntil
          : data.code === 'SPECIAL_OTP_INVALID'
            ? null
            : otpLockedUntil
      setOtpMaxAttempts(nextMaxAttempts)
      setOtpAttemptsRemaining(nextAttemptsRemaining)
      setOtpLockedUntil(nextLockedUntil)
      if (
        data.code === 'SPECIAL_OTP_INVALID' ||
        data.code === 'SPECIAL_OTP_LOCKED'
      ) {
        persistOtpState({
          email: data.email || pendingEmail || pendingUser.email || null,
          attemptsRemaining: nextAttemptsRemaining,
          maxAttempts: nextMaxAttempts,
          lockedUntil: nextLockedUntil,
        })
      }
      return {
        ok: false,
        error: data.error || "Invalid or unissued OTP. Contact Gaurav for a permission code.",
      }
    } catch {
      return { ok: false, error: 'Connection failed while verifying OTP.' }
    }
  }

  const completeSpecialOtp = () => {
    const verifiedUser = verifiedPendingUserRef.current || pendingUser
    verifiedPendingUserRef.current = null
    clearOtpState()
    try {
      window.localStorage.setItem('gpd_auth_hint', '1')
      document.documentElement.dataset.authHint = '1'
    } catch {}
    if (verifiedUser) {
      setUser(verifiedUser)
      setIsTokenReady(true)
    }
    setPendingUser(null)
    setSpecialOtpRequired(false)
    setPendingEmail(null)
    router.replace('/dashboard')
  }

  const cancelSpecialOtp = async () => {
    verifiedPendingUserRef.current = null
    setPendingUser(null)
    setSpecialOtpRequired(false)
    setPendingEmail(null)
    setOtpAttemptsRemaining(3)
    setOtpLockedUntil(null)
    setUser(null)
    setIsTokenReady(false)
    clearOtpState()
    try {
      window.localStorage.setItem('gpd_auth_hint', '0')
      document.documentElement.dataset.authHint = '0'
    } catch {}
    await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {})
    await signOut().catch(() => {})
  }

  const value: AuthContextType = {
    user,
    loading,
    error,
    specialOtpRequired,
    pendingEmail,
    otpAttemptsRemaining,
    otpMaxAttempts,
    otpLockedUntil,
    otpClockOffsetMs: clockOffsetMs,
    submitSpecialOtp,
    completeSpecialOtp,
    cancelSpecialOtp,
    signOut: handleSignOut,
    refreshToken,
    clearError,
    retryAuth,
    isTokenReady,
    getValidToken,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Hook to protect pages that require authentication
export function useRequireAuth() {
  const { user, loading, isTokenReady, getValidToken, error, clearError, retryAuth } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login')
    }
  }, [user, loading, router])

  return {
    user,
    loading,
    isTokenReady,
    getValidToken,
    error,
    clearError,
    retryAuth
  }
}

// Hook to redirect authenticated users (for login page)
export function useRedirectIfAuthenticated() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) {
      // Use replace instead of push to prevent back button issues
      router.replace('/dashboard')
    }
  }, [user, loading, router])

  return { user, loading }
}