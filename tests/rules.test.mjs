import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const rules = await readFile(new URL('../firestore.rules.generated', import.meta.url), 'utf8')
const testEnv = await initializeTestEnvironment({
  projectId: 'eve-career-manager',
  firestore: { rules },
})

try {
  const ownerDb = testEnv.authenticatedContext('syntheticowner0000000000000000').firestore()
  const otherDb = testEnv.authenticatedContext('other-test').firestore()
  const anonymousDb = testEnv.unauthenticatedContext().firestore()
  const ownerDoc = doc(ownerDb, 'owners/syntheticowner0000000000000000')

  await assertSucceeds(setDoc(ownerDoc, { schemaVersion: 1 }))
  await assertSucceeds(getDoc(ownerDoc))
  await assertFails(getDoc(doc(otherDb, 'owners/syntheticowner0000000000000000')))
  await assertFails(getDoc(doc(anonymousDb, 'owners/syntheticowner0000000000000000')))
  await assertFails(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/characters/123'), { name: 'synthetic' }))
  await assertFails(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/characters/123/snapshots/1'), { skills: [] }))
  await assertSucceeds(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/plans/plan-1'), { target: 'synthetic' }))
  await assertFails(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/syncRuns/run-1'), { status: 'synthetic' }))
  await assertFails(getDoc(doc(ownerDb, 'public/data')))
} finally {
  await testEnv.cleanup()
}

console.log('Firestore Rules tests passed')
