import { initializeApp, getApps } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getDatabase } from 'firebase/database'
import { getAnalytics } from 'firebase/analytics'
import { getMessaging, isSupported } from 'firebase/messaging'
import type { FirebaseConfig } from '@/types'
import { logger } from '@/lib/logger'

// Diagnostic logging for environment variables
logger.firebase('Environment Variables Check')
const envVars = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

Object.entries(envVars).forEach(([key, value]) => {
  if (!value) {
    logger.warn(`Missing environment variable: NEXT_PUBLIC_FIREBASE_${key.toUpperCase()}`)
  } else {
    logger.firebase(`${key}: ${value.slice(0, 10)}...`)
  }
})

const hasFirebaseConfig = Boolean(
  envVars.apiKey && envVars.authDomain && envVars.projectId
)

const firebaseConfig: FirebaseConfig = {
  apiKey: envVars.apiKey || '',
  authDomain: envVars.authDomain || '',
  databaseURL: envVars.databaseURL || '',
  projectId: envVars.projectId || '',
  storageBucket: envVars.storageBucket || '',
  messagingSenderId: envVars.messagingSenderId || '',
  appId: envVars.appId || '',
  measurementId: envVars.measurementId || '',
}

// Initialize Firebase only when valid configuration is present
const app = hasFirebaseConfig
  ? getApps().length === 0
    ? initializeApp(firebaseConfig)
    : getApps()[0]
  : null

// Initialize Firebase services safely
export const auth = app ? getAuth(app) : (null as unknown as ReturnType<typeof getAuth>)
export const firestore = app ? getFirestore(app) : (null as unknown as ReturnType<typeof getFirestore>)
export const storage = app ? getStorage(app) : (null as unknown as ReturnType<typeof getStorage>)
export const database = app ? getDatabase(app) : (null as unknown as ReturnType<typeof getDatabase>)

// Initialize Messaging only on client side
export const messaging = async () => {
  if (!app) return null;
  const supported = await isSupported();
  return supported ? getMessaging(app) : null;
};

// Initialize Analytics only on client side
let analytics: ReturnType<typeof getAnalytics> | null = null
if (app && typeof window !== 'undefined' && firebaseConfig.measurementId) {
  analytics = getAnalytics(app)
}

// Google Auth Provider
export const googleProvider = new GoogleAuthProvider()
googleProvider.addScope('email')
googleProvider.addScope('profile')

// Configure Google Provider
googleProvider.setCustomParameters({
  prompt: 'select_account',
})

// Production Firebase services - connecting directly to Firebase Cloud
logger.firebase('Using production Firebase services')

export { analytics }
export default app