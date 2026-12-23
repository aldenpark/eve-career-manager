import assert from 'node:assert/strict'
import test from 'node:test'
import { evaluateActivityEvidence, normalizeCloneEvidence } from './evidence-readiness.mjs'

test('keeps official clone evidence separate from an owner declaration', () => {
  assert.deepEqual(normalizeCloneEvidence({ accountType: 'omega', source: 'official' }), {
    status: 'verified', accountType: 'omega', source: 'official', reason: null,
  })
  assert.deepEqual(normalizeCloneEvidence({ accountType: 'alpha', source: 'owner-declared' }), {
    status: 'declared', accountType: 'alpha', source: 'owner-declared', reason: 'owner-declared',
  })
})

test('does not invent a clone type or trust an unknown source', () => {
  assert.equal(normalizeCloneEvidence().reason, 'clone-type-unknown')
  assert.equal(normalizeCloneEvidence({ accountType: 'omega', source: 'community' }).reason, 'clone-source-unverified')
  assert.equal(normalizeCloneEvidence({ accountType: 'omega', source: 'unknown' }).status, 'unknown')
})

test('returns unknown when no activity is selected or the source is unverified', () => {
  assert.deepEqual(evaluateActivityEvidence({}), {
    status: 'unknown', selectedActivityIds: [], missingActivityIds: [], reason: 'activity-not-selected',
  })
  const result = evaluateActivityEvidence({ selectedActivityIds: ['scan'], supportedActivityIds: ['scan'], source: 'community' })
  assert.equal(result.status, 'unknown')
  assert.deepEqual(result.missingActivityIds, ['scan'])
})

test('reports missing activity evidence and verifies complete explicit coverage', () => {
  const missing = evaluateActivityEvidence({ selectedActivityIds: ['scan', 'mine', 'scan'], supportedActivityIds: ['scan'], source: 'curated' })
  assert.deepEqual(missing, {
    status: 'unsupported', selectedActivityIds: ['scan', 'mine'], missingActivityIds: ['mine'], reason: 'activity-evidence-missing',
  })
  assert.deepEqual(evaluateActivityEvidence({ selectedActivityIds: ['scan'], supportedActivityIds: ['scan'], source: 'official' }), {
    status: 'verified', selectedActivityIds: ['scan'], missingActivityIds: [], reason: null,
  })
})
