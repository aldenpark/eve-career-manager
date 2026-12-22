import assert from 'node:assert/strict'
import { evaluateCloneSkillEligibility } from './clone-eligibility.mjs'

const alpha = {
  cloneGradeId: 1,
  name: 'Alpha example',
  skills: [
    { skillId: 3300, maxLevel: 5 },
    { skillId: 3301, maxLevel: 3 },
  ],
}

assert.deepEqual(evaluateCloneSkillEligibility([{ skillId: 3300, level: 5 }], alpha), { status: 'eligible', missing: [] })
assert.equal(evaluateCloneSkillEligibility([{ skillId: 3301, level: 4 }], alpha).status, 'ineligible')
assert.equal(evaluateCloneSkillEligibility([{ skillId: 3302, level: 1 }], alpha).status, 'ineligible')
assert.deepEqual(evaluateCloneSkillEligibility([{ skillId: 3300, level: 5 }]), { status: 'unknown', missing: [] })

console.log('Clone eligibility fixtures passed')
