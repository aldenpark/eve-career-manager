import assert from 'node:assert/strict'
import { estimateSkillTraining, skillPointsForLevel } from './skill-training.mjs'

assert.equal(skillPointsForLevel(1, 1), 250)
assert.equal(Math.round(skillPointsForLevel(2, 5)), 512000)
assert.equal(skillPointsForLevel(1, 6), null)

const training = { rank: 1, primaryAttribute: 'perception', secondaryAttribute: 'willpower' }
const estimate = estimateSkillTraining({ training, currentSkill: { skillPoints: 0 }, targetLevel: 1, attributes: { perception: 20, willpower: 10 } })
assert.equal(estimate.status, 'estimated')
assert.equal(estimate.minutes, 10)
assert.equal(estimate.spPerMinute, 25)
assert.deepEqual(estimateSkillTraining({ training, currentSkill: { skillPoints: 250 }, targetLevel: 1, attributes: { perception: 20, willpower: 10 } }), { status: 'complete', targetSp: 250, remainingSp: 0, spPerMinute: 25, minutes: 0 })
assert.deepEqual(estimateSkillTraining({ training, currentSkill: { skillPoints: 0 }, targetLevel: 1, attributes: {} }), { status: 'unknown' })

console.log('Skill training fixtures passed')
