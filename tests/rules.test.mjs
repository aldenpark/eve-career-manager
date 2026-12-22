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
  await assertSucceeds(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/plans/plan-1'), {
    schemaVersion: 1,
    name: 'Synthetic plan',
    createdAt: '2026-12-21T00:00:00.000Z',
    skills: [{ skillId: 3413, targetLevel: 5 }],
    source: 'user-entered',
    sourceFormat: 'sde-skill-plan',
  }))
  await assertFails(setDoc(doc(otherDb, 'owners/syntheticowner0000000000000000/plans/plan-2'), {
    schemaVersion: 1,
    name: 'Other plan',
    createdAt: '2026-12-21T00:00:00.000Z',
    skills: [],
    source: 'user-entered',
    sourceFormat: 'sde-skill-plan',
  }))
  await assertFails(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/plans/plan-3'), {
    schemaVersion: 1,
    name: 'Untrusted plan',
    createdAt: '2026-12-21T00:00:00.000Z',
    skills: [],
    source: 'official',
    sourceFormat: 'sde-skill-plan',
  }))
  await assertSucceeds(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/fits/fit-1'), {
    schemaVersion: 1,
    name: 'Synthetic fit',
    rawText: '[Heron, Synthetic]\nCore Probe Launcher I',
    source: 'user-entered',
    sourceFormat: 'eft',
    parseStatus: 'parsed',
    updatedAt: '2026-12-21T00:00:00.000Z',
  }))
  await assertFails(setDoc(doc(otherDb, 'owners/syntheticowner0000000000000000/fits/fit-2'), {
    schemaVersion: 1,
    name: 'Other fit',
    rawText: '[Heron, Other]',
    source: 'user-entered',
    sourceFormat: 'eft',
    parseStatus: 'parsed',
    updatedAt: '2026-12-21T00:00:00.000Z',
  }))
  await assertFails(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/fits/fit-3'), {
    schemaVersion: 1,
    name: 'Untrusted fit',
    rawText: '[Heron, Other]',
    source: 'official',
    sourceFormat: 'eft',
    parseStatus: 'parsed',
    updatedAt: '2026-12-21T00:00:00.000Z',
  }))
  await assertFails(setDoc(doc(ownerDb, 'owners/syntheticowner0000000000000000/syncRuns/run-1'), { status: 'synthetic' }))
  await assertFails(getDoc(doc(ownerDb, 'public/data')))
} finally {
  await testEnv.cleanup()
}

console.log('Firestore Rules tests passed')
