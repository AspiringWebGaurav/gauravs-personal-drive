import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()

function read(relPath) {
  return readFileSync(join(ROOT, relPath), 'utf8')
}

test('security rules files exist and deny by default', () => {
  const firestoreRules = read('firestore.rules')
  assert.match(firestoreRules, /match \/security_otp_limits\/\{id\}[\s\S]*allow read, write:\s*if false;/)
  assert.match(firestoreRules, /match \/sync_logs\/\{id\}[\s\S]*allow read, write:\s*if false;/)
  assert.match(firestoreRules, /match \/\{document=\*\*\}[\s\S]*allow read, write:\s*if false;/)

  const storageRules = read('storage.rules')
  assert.match(storageRules, /request\.auth != null && request\.auth\.uid == userId/)
  assert.match(storageRules, /match \/\{allPaths=\*\*\}[\s\S]*allow read, write:\s*if false;/)

  const rtdbRules = JSON.parse(read('database.rules.json'))
  assert.equal(rtdbRules.rules['.read'], false)
  assert.equal(rtdbRules.rules['.write'], false)
})

test('next.config.mjs defines critical security headers and image formats', () => {
  const nextConfig = read('next.config.mjs')
  assert.match(nextConfig, /Strict-Transport-Security/)
  assert.match(nextConfig, /Content-Security-Policy/)
  assert.match(nextConfig, /Permissions-Policy/)
  assert.match(nextConfig, /X-Content-Type-Options/)
  assert.match(nextConfig, /image\/avif/)
  assert.match(nextConfig, /image\/webp/)
})

test('session route uses seconds for maxAge and hides raw error details', () => {
  const sessionRoute = read('src/app/api/auth/session/route.ts')
  assert.match(sessionRoute, /maxAge:\s*Math\.floor\(expiresIn \/ 1000\)/)
  assert.doesNotMatch(sessionRoute, /details:\s*error\.message/)
  assert.match(sessionRoute, /timingSafeEqual/)
})

test('download route enforces auth, allowlist, timeout, retry, and rate limiting', () => {
  const downloadRoute = read('src/app/api/download/route.ts')
  assert.match(downloadRoute, /getAuthenticatedUser/)
  assert.match(downloadRoute, /checkApiRateLimit/)
  assert.match(downloadRoute, /isAllowedStorageUrl/)
  assert.match(downloadRoute, /AbortSignal\.timeout/)
  assert.match(downloadRoute, /fetchWithRetry/)
})

test('RenameDialog destructures showError and renders inline validation', () => {
  const renameDialog = read('src/components/dashboard/RenameDialog.jsx')
  assert.match(renameDialog, /const\s*\{\s*showSuccess,\s*showError\s*\}\s*=\s*useNotification\(\)/)
  assert.match(renameDialog, /aria-invalid/)
})
