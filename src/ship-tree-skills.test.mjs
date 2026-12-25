import assert from 'node:assert/strict'
import { filledSkillBoxes, primaryHullRequirement, shipTreeGroupRequirementsMet, shipTreeSkillProgress, skillLevelLabel } from './ship-tree-skills.ts'

const requirements = [
  { skillId: 3328, skillName: 'Gallente Frigate', level: 5 },
  { skillId: 12093, skillName: 'Covert Ops', level: 1 },
]

const progress = shipTreeSkillProgress(requirements, [
  { skillId: 3328, activeLevel: 5, trainedLevel: 5 },
  { skillId: 12093, activeLevel: 2, trainedLevel: 2 },
], true)

assert.deepEqual(progress.map((entry) => [entry.trainedLevel, entry.state]), [[5, 'met'], [2, 'met']])
assert.equal(shipTreeSkillProgress(requirements, [{ skillId: 3328, activeLevel: 5, trainedLevel: 5 }], true)[1].trainedLevel, 0)
assert.equal(shipTreeSkillProgress(requirements, undefined, false)[0].state, 'unknown')
assert.equal(shipTreeSkillProgress(requirements, [{ skillId: 3328 }], true)[0].state, 'unknown')
assert.equal(shipTreeGroupRequirementsMet(progress, true), true)
assert.equal(shipTreeGroupRequirementsMet(progress.map((entry, index) => index === 0 ? { ...entry, state: 'missing' } : entry), true), false)
assert.equal(shipTreeGroupRequirementsMet(progress, false), false)
assert.equal(shipTreeGroupRequirementsMet([], true), false)
assert.equal(primaryHullRequirement([{ skillId: 12093, skillName: 'Covert Ops', level: 1 }, requirements[0]]).skillName, 'Gallente Frigate')
assert.equal(primaryHullRequirement([]), undefined)
assert.deepEqual([filledSkillBoxes(), filledSkillBoxes(0), filledSkillBoxes(2), filledSkillBoxes(5), filledSkillBoxes(8)], [0, 0, 2, 5, 5])
assert.deepEqual([skillLevelLabel(), skillLevelLabel(0), skillLevelLabel(3), skillLevelLabel(5)], ['', '', 'III', 'V'])

console.log('Ship Tree skill fixtures passed')
