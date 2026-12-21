import assert from 'node:assert/strict'
import { buildSkillReadiness } from './skill-readiness.mjs'

const requirement = { skillId: 3330, skillName: 'Caldari Frigate', level: 4, currentLevel: 2 }
const queued = buildSkillReadiness([requirement], [{ skillId: 3330, activeLevel: 2, trainedLevel: 3 }], [{ skillId: 3330, finishDate: '2026-12-21T00:00:00Z' }])
assert.deepEqual(queued[0], { ...requirement, activeLevel: 2, trainedLevel: 3, finishDate: '2026-12-21T00:00:00Z' })
const notQueued = buildSkillReadiness([requirement], [{ skillId: 3330, activeLevel: 2, trainedLevel: 3 }], [])
assert.equal(notQueued[0].finishDate, undefined)
const unknown = buildSkillReadiness([requirement])
assert.equal(unknown[0].activeLevel, undefined)
assert.equal(unknown[0].trainedLevel, undefined)

console.log('Skill readiness fixtures passed')
