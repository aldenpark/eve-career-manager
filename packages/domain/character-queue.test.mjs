import assert from 'node:assert/strict'
import { calculateQueueSkillProgress } from './character-queue.mjs'

assert.deepEqual(calculateQueueSkillProgress(1500, 1000, 2000), {
  currentSp: 1500, levelStartSp: 1000, levelEndSp: 2000, percent: 50,
})
assert.equal(calculateQueueSkillProgress(500, 1000, 2000).percent, 0)
assert.equal(calculateQueueSkillProgress(2500, 1000, 2000).percent, 100)
assert.equal(calculateQueueSkillProgress(1500, 1000, undefined), null)
assert.equal(calculateQueueSkillProgress(1500, 2000, 1000), null)

console.log('Character queue progress fixtures passed')
