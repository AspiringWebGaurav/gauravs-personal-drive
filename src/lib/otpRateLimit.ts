import { createHash } from 'node:crypto'
import { adminFirestore } from '@/lib/firebaseAdmin'

export const MAX_OTP_ATTEMPTS = 3
const LOCKOUT_LADDER_MS = [
  15 * 60 * 1000, // 1st: 15 min
  30 * 60 * 1000, // 2nd: 30 min
  60 * 60 * 1000, // 3rd: 1 hour
  3 * 60 * 60 * 1000, // 4th: 3 hours
  6 * 60 * 60 * 1000, // 5th: 6 hours
  12 * 60 * 60 * 1000, // 6th: 12 hours
  24 * 60 * 60 * 1000, // 7th: 24 hours
] as const
const MAX_LOCKOUT_MS = 30 * 24 * 60 * 60 * 1000 // 30 days hard cap
const ABUSE_PENALTY_BASE_MS = 5 * 60 * 1000 // +5m * lockoutCount per OTP attempt while locked
const ATTEMPT_WINDOW_MS = 30 * 60 * 1000 // 30 minutes rolling window
const LOCKOUT_DECAY_MS = 7 * 24 * 60 * 60 * 1000 // Reset escalation ladder after 7 clean days
const RECORD_TTL_MS = 30 * 24 * 60 * 60 * 1000 // TTL for stale Firestore/memory records
const MEMORY_PRUNE_THRESHOLD = 250

const IP_BURST_MAX = 10
const IP_BURST_WINDOW_MS = 60 * 1000 // 10 req / 60s

const COLLECTION = 'security_otp_limits'

interface OtpLimitRecord {
  failures: number
  lockoutCount: number
  lockedUntil: number | null
  lastFailureAt: number
  updatedAt: number
  expiresAt: number
}

interface BurstRecord {
  count: number
  resetAt: number
}

const memoryOtpStore = new Map<string, OtpLimitRecord>()
const memoryBurstStore = new Map<string, BurstRecord>()

export interface OtpLimitState {
  locked: boolean
  attemptsRemaining: number
  maxAttempts: number
  lockedUntil: number | null
  retryAfterSec: number
  lockoutCount: number
  serverNow: number
}

function pruneMemoryStores(now: number): void {
  if (memoryBurstStore.size >= MEMORY_PRUNE_THRESHOLD) {
    for (const [key, entry] of memoryBurstStore) {
      if (entry.resetAt <= now) {
        memoryBurstStore.delete(key)
      }
    }
  }
  if (memoryOtpStore.size >= MEMORY_PRUNE_THRESHOLD) {
    for (const [key, entry] of memoryOtpStore) {
      const expiredLock = !entry.lockedUntil || entry.lockedUntil <= now
      if (expiredLock && entry.expiresAt <= now) {
        memoryOtpStore.delete(key)
      }
    }
  }
}

export function getClientIp(request: Request): string {
  const vercelIp = request.headers.get('x-vercel-forwarded-for')
  if (vercelIp?.trim()) {
    const first = vercelIp.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = request.headers.get('x-real-ip')
  if (realIp?.trim()) return realIp.trim()
  const cfIp = request.headers.get('cf-connecting-ip')
  if (cfIp?.trim()) return cfIp.trim()
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded?.trim()) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return 'unknown'
}

function hashKey(prefix: 'ip' | 'acct', value: string): string {
  return `${prefix}_${createHash('sha256').update(value.toLowerCase().trim()).digest('hex').slice(0, 32)}`
}

function computeLockoutDurationMs(lockoutCount: number): number {
  const safeCount = Math.max(1, Math.floor(lockoutCount))
  if (safeCount <= LOCKOUT_LADDER_MS.length) {
    return LOCKOUT_LADDER_MS[safeCount - 1]
  }
  const extraSteps = safeCount - LOCKOUT_LADDER_MS.length
  const scaled = LOCKOUT_LADDER_MS[LOCKOUT_LADDER_MS.length - 1] * Math.pow(2, extraSteps)
  return Math.min(MAX_LOCKOUT_MS, Math.round(scaled))
}

function emptyRecord(now: number): OtpLimitRecord {
  return {
    failures: 0,
    lockoutCount: 0,
    lockedUntil: null,
    lastFailureAt: 0,
    updatedAt: now,
    expiresAt: now + RECORD_TTL_MS,
  }
}

function normalizeRecord(raw: Partial<OtpLimitRecord> | undefined, now: number): OtpLimitRecord {
  if (!raw) return emptyRecord(now)
  const record: OtpLimitRecord = {
    failures: typeof raw.failures === 'number' ? raw.failures : 0,
    lockoutCount: typeof raw.lockoutCount === 'number' ? raw.lockoutCount : 0,
    lockedUntil: typeof raw.lockedUntil === 'number' ? raw.lockedUntil : null,
    lastFailureAt: typeof raw.lastFailureAt === 'number' ? raw.lastFailureAt : 0,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
    expiresAt: typeof raw.expiresAt === 'number' ? raw.expiresAt : now + RECORD_TTL_MS,
  }

  // If a lockout expired, clear lockedUntil and reset active failure counter
  // while keeping lockoutCount for escalation if abuse resumes.
  if (record.lockedUntil && record.lockedUntil <= now) {
    record.lockedUntil = null
    record.failures = 0
  } else if (!record.lockedUntil && record.lastFailureAt > 0 && now - record.lastFailureAt > ATTEMPT_WINDOW_MS) {
    record.failures = 0
  }

  // Decay escalation ladder after a clean period with no active lockout or failures.
  if (!record.lockedUntil && record.lastFailureAt > 0 && now - record.lastFailureAt > LOCKOUT_DECAY_MS) {
    record.lockoutCount = 0
    record.failures = 0
  }

  return record
}

async function readRecord(key: string, now: number): Promise<OtpLimitRecord> {
  const cached = memoryOtpStore.get(key)
  if (cached) {
    const normalized = normalizeRecord(cached, now)
    memoryOtpStore.set(key, normalized)
    if (normalized.lockedUntil && normalized.lockedUntil > now) {
      return normalized
    }
  }

  try {
    const snap = await adminFirestore.collection(COLLECTION).doc(key).get()
    if (snap.exists) {
      const normalized = normalizeRecord(snap.data() as Partial<OtpLimitRecord>, now)
      memoryOtpStore.set(key, normalized)
      return normalized
    }
  } catch {
    // Fall back to in-memory record if Firestore is temporarily unavailable.
  }

  return cached ? normalizeRecord(cached, now) : emptyRecord(now)
}

async function writeRecord(key: string, record: OtpLimitRecord): Promise<void> {
  pruneMemoryStores(record.updatedAt)
  memoryOtpStore.set(key, record)
  try {
    await adminFirestore.collection(COLLECTION).doc(key).set(record, { merge: true })
  } catch {
    // Best-effort persistence; in-memory guard still enforces locally.
  }
}

function toLimitState(a: OtpLimitRecord, b: OtpLimitRecord, now: number): OtpLimitState {
  const lockedUntilA = a.lockedUntil && a.lockedUntil > now ? a.lockedUntil : null
  const lockedUntilB = b.lockedUntil && b.lockedUntil > now ? b.lockedUntil : null
  const lockedUntil =
    lockedUntilA && lockedUntilB
      ? Math.max(lockedUntilA, lockedUntilB)
      : lockedUntilA || lockedUntilB

  const maxFailures = Math.max(a.failures, b.failures)
  const locked = Boolean(lockedUntil)
  const attemptsRemaining = locked ? 0 : Math.max(0, MAX_OTP_ATTEMPTS - maxFailures)
  const retryAfterSec = lockedUntil ? Math.max(1, Math.ceil((lockedUntil - now) / 1000)) : 0

  return {
    locked,
    attemptsRemaining,
    maxAttempts: MAX_OTP_ATTEMPTS,
    lockedUntil,
    retryAfterSec,
    lockoutCount: Math.max(a.lockoutCount, b.lockoutCount),
    serverNow: now,
  }
}

export interface BurstLimitResult {
  allowed: boolean
  retryAfterSec: number
}

const apiBurstStore = new Map<string, BurstRecord>()

/**
 * Lightweight per-key sliding-window burst limit for general API routes.
 * Note: module-local in serverless runtimes; pair with Vercel WAF for global enforcement.
 */
export function checkApiRateLimit(
  scope: string,
  keyId: string,
  maxRequests = 60,
  windowMs = 60 * 1000
): BurstLimitResult {
  const now = Date.now()
  if (apiBurstStore.size >= MEMORY_PRUNE_THRESHOLD) {
    for (const [k, entry] of apiBurstStore) {
      if (entry.resetAt <= now) apiBurstStore.delete(k)
    }
  }
  const key = `${scope}:${createHash('sha256').update(keyId.toLowerCase().trim()).digest('hex').slice(0, 24)}`
  const existing = apiBurstStore.get(key)
  if (!existing || existing.resetAt <= now) {
    apiBurstStore.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSec: 0 }
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }
  existing.count += 1
  apiBurstStore.set(key, existing)
  return { allowed: true, retryAfterSec: 0 }
}

/**
 * Burst rate limit for POST /api/auth/session per client IP.
 * Prevents unknown users from hammering the session endpoint.
 */
export function checkIpBurstLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  pruneMemoryStores(now)
  const key = hashKey('ip', ip)
  const existing = memoryBurstStore.get(key)

  if (!existing || existing.resetAt <= now) {
    memoryBurstStore.set(key, { count: 1, resetAt: now + IP_BURST_WINDOW_MS })
    return { allowed: true, retryAfterSec: 0 }
  }

  if (existing.count >= IP_BURST_MAX) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }

  existing.count += 1
  memoryBurstStore.set(key, existing)
  return { allowed: true, retryAfterSec: 0 }
}

export async function getOtpLimitState(params: {
  ip: string
  identifier: string
}): Promise<OtpLimitState> {
  const now = Date.now()
  const ipKey = hashKey('ip', params.ip)
  const acctKey = hashKey('acct', params.identifier)
  const [ipRec, acctRec] = await Promise.all([
    readRecord(ipKey, now),
    readRecord(acctKey, now),
  ])
  return toLimitState(ipRec, acctRec, now)
}

export async function recordOtpFailure(params: {
  ip: string
  identifier: string
}): Promise<OtpLimitState> {
  const now = Date.now()
  const ipKey = hashKey('ip', params.ip)
  const acctKey = hashKey('acct', params.identifier)

  const [ipRec, acctRec] = await Promise.all([
    readRecord(ipKey, now),
    readRecord(acctKey, now),
  ])

  const advance = (rec: OtpLimitRecord): OtpLimitRecord => {
    // If the user keeps submitting OTPs while already locked, dynamically extend lockout
    if (rec.lockedUntil && rec.lockedUntil > now) {
      const penaltyMs = Math.min(
        MAX_LOCKOUT_MS,
        ABUSE_PENALTY_BASE_MS * Math.max(1, rec.lockoutCount)
      )
      const nextLockedUntil = Math.min(now + MAX_LOCKOUT_MS, rec.lockedUntil + penaltyMs)
      return {
        ...rec,
        lockedUntil: nextLockedUntil,
        lastFailureAt: now,
        updatedAt: now,
        expiresAt: Math.max(now + RECORD_TTL_MS, nextLockedUntil + LOCKOUT_DECAY_MS),
      }
    }
    const nextFailures = rec.failures + 1
    if (nextFailures >= MAX_OTP_ATTEMPTS) {
      const nextLockoutCount = rec.lockoutCount + 1
      const nextLockedUntil = now + computeLockoutDurationMs(nextLockoutCount)
      return {
        failures: nextFailures,
        lockoutCount: nextLockoutCount,
        lockedUntil: nextLockedUntil,
        lastFailureAt: now,
        updatedAt: now,
        expiresAt: Math.max(now + RECORD_TTL_MS, nextLockedUntil + LOCKOUT_DECAY_MS),
      }
    }
    return {
      failures: nextFailures,
      lockoutCount: rec.lockoutCount,
      lockedUntil: null,
      lastFailureAt: now,
      updatedAt: now,
      expiresAt: now + RECORD_TTL_MS,
    }
  }

  const nextIp = advance(ipRec)
  const nextAcct = advance(acctRec)

  await Promise.all([writeRecord(ipKey, nextIp), writeRecord(acctKey, nextAcct)])
  return toLimitState(nextIp, nextAcct, now)
}

export async function resetOtpLimits(params: {
  ip: string
  identifier: string
}): Promise<void> {
  const now = Date.now()
  const ipKey = hashKey('ip', params.ip)
  const acctKey = hashKey('acct', params.identifier)
  const clean = emptyRecord(now)
  await Promise.all([writeRecord(ipKey, clean), writeRecord(acctKey, clean)])
}

export function formatLockoutDuration(retryAfterSec: number): string {
  if (retryAfterSec >= 86400) {
    const days = Math.ceil(retryAfterSec / 86400)
    return `${days} day${days === 1 ? '' : 's'}`
  }
  if (retryAfterSec >= 3600) {
    const hrs = Math.ceil(retryAfterSec / 3600)
    return `${hrs} hour${hrs === 1 ? '' : 's'}`
  }
  const mins = Math.max(1, Math.ceil(retryAfterSec / 60))
  return `${mins} minute${mins === 1 ? '' : 's'}`
}
