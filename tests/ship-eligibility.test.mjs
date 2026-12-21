import assert from 'node:assert/strict'
import { evaluateShipEligibility } from '../src/ship-eligibility.ts'

const prerequisites = [{ skillId: 3330, skillName: 'Caldari Frigate', level: 4 }]

assert.equal(evaluateShipEligibility(prerequisites).status, 'unknown')
assert.deepEqual(evaluateShipEligibility(prerequisites, [{ skillId: 3330, activeLevel: 3, trainedLevel: 5 }]), {
  status: 'ineligible',
  missing: [{ ...prerequisites[0], currentLevel: 3 }],
})
assert.equal(evaluateShipEligibility(prerequisites, [{ skillId: 3330, activeLevel: 4, trainedLevel: 5 }]).status, 'eligible')
assert.equal(evaluateShipEligibility(prerequisites, [{ skillId: 3330, trainedLevel: 5 }]).status, 'unknown')
assert.equal(evaluateShipEligibility(prerequisites, [{ skillId: 3331, activeLevel: 5, trainedLevel: 5 }]).missing[0].currentLevel, 0)
assert.equal(evaluateShipEligibility(prerequisites, [{ skillId: 3331, activeLevel: 5, trainedLevel: 5 }], false).status, 'unknown')
assert.equal(evaluateShipEligibility(prerequisites, [{ skillId: 3330, activeLevel: undefined, trainedLevel: 5 }]).status, 'unknown')

console.log('Ship eligibility fixtures passed')
