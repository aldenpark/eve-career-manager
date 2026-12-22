import assert from 'node:assert/strict'
import test from 'node:test'
import { estimateTrainingTime, evaluateReadiness } from './readiness.mjs'

test('readiness stays unknown when clone, fit or activity evidence is missing', () => {
  assert.deepEqual(evaluateReadiness({ skillEligibility: { status: 'eligible' } }), {
    status: 'unknown',
    blockers: ['fit-structure-unknown', 'clone-policy-unknown', 'activity-readiness-unknown'],
  })
})

test('hard blockers are distinct from unknown evidence', () => {
  assert.deepEqual(evaluateReadiness({
    skillEligibility: { status: 'ineligible' },
    fitStatus: 'invalid',
    cloneStatus: 'restricted',
    activityStatus: 'verified',
  }), {
    status: 'blocked',
    blockers: ['missing-skills', 'fit-structure-invalid', 'clone-restricted'],
  })
})

test('all verified evidence is ready', () => {
  assert.deepEqual(evaluateReadiness({
    skillEligibility: { status: 'eligible' },
    fitStatus: 'valid',
    cloneStatus: 'verified',
    activityStatus: 'verified',
  }), { status: 'ready', blockers: [] })
})

test('training estimate requires an explicitly validated rate', () => {
  assert.deepEqual(estimateTrainingTime({ currentSp: 100, targetSp: 200, spPerMinute: 10 }), {
    status: 'unknown', reason: 'training-rate-unvalidated',
  })
  assert.deepEqual(estimateTrainingTime({ currentSp: 100, targetSp: 201, spPerMinute: 10, rateEvidence: 'validated' }), {
    status: 'estimated', remainingSp: 101, minutes: 11,
  })
  assert.deepEqual(estimateTrainingTime({ currentSp: 200, targetSp: 100, spPerMinute: 10, rateEvidence: 'unknown' }), {
    status: 'complete', remainingSp: 0, minutes: 0,
  })
})
