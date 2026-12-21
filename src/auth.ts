import {
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import { firebaseApp } from './firebase'

export const auth = getAuth(firebaseApp)
const ownerUid = import.meta.env.VITE_OWNER_UID as string | undefined
const authReady = new Promise<User | null>((resolve) => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    unsubscribe()
    resolve(user)
  })
})

export function isConfiguredOwner(user: User | null): boolean {
  return user != null && ownerUid != null && user.uid === ownerUid
}

export async function signInOwner(): Promise<User> {
  const existingUser = auth.currentUser ?? await authReady
  if (existingUser && isConfiguredOwner(existingUser)) return existingUser
  await setPersistence(auth, browserSessionPersistence)
  const result = await signInWithPopup(auth, new GoogleAuthProvider())
  if (!isConfiguredOwner(result.user)) {
    await signOut(auth)
    throw new Error('This Google account is not configured as the owner.')
  }
  return result.user
}

export async function getSignedInOwner(): Promise<User | null> {
  const existingUser = auth.currentUser ?? await authReady
  return existingUser && isConfiguredOwner(existingUser) ? existingUser : null
}

export { signOut }
