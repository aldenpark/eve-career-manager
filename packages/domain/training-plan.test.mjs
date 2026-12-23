import assert from 'node:assert/strict'
import test from 'node:test'
import { estimateTrainingPlan } from './training-plan.mjs'

test('uses an available queue finish timestamp as the ETA', () => {
  const result = estimateTrainingPlan({
    skillId: 3330,
    targetLevel: 4,
    currentLevel: 3,
    queueAvailable: true,
    queueEntry: { finishDate: '2026-12-22T01:00:00.000Z' },
    now: Date.parse('2026-12-22T00:00:00.000Z'),
  })
  assert.deepEqual(result, {
    status: 'queued',
    skillId: 3330,
    targetLevel: 4,
    minutes: 60,
    finishDate: '2026-12-22T01:00:00.000Z',
    reason: null,
  })
})

test('does not infer an unqueued ETA without validated inputs', () => {
  const result = estimateTrainingPlan({ skillId: 3330, targetLevel: 4, currentLevel: 3 })
  assert.equal(result.status, 'unknown')
  assert.equal(result.reason, 'target-skill-points-unknown')
})

test('estimates unqueued time only from validated SP per minute', () => {
  const result = estimateTrainingPlan({
    skillId: 3330,
    targetLevel: 4,
    currentSkillPoints: 100,
    targetSkillPoints: 700,
    rateEvidence: 'validated',
    spPerMinute: 100,
  })
  assert.equal(result.status, 'estimated')
  assert.equal(result.minutes, 6)
})

test('returns complete when the target level or target SP is already met', () => {
  assert.equal(estimateTrainingPlan({ skillId: 3330, targetLevel: 4, currentLevel: 4 }).status, 'complete')
  assert.equal(estimateTrainingPlan({ skillId: 3330, currentSkillPoints: 700, targetSkillPoints: 700 }).status, 'complete')
})
