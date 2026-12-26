import assert from 'node:assert/strict'
import { calculateShipMastery, getShipMasteryProgress } from './ship-mastery.mjs'

const certificates = [
  { certificateId: 1, name: 'Core', skills: [{ skillId: 10, skillName: 'Core skill', basic: 1, standard: 2, improved: 3, advanced: 4, elite: 5 }] },
  { certificateId: 2, name: 'Weapons', skills: [{ skillId: 11, skillName: 'Weapon skill', basic: 1, standard: 1, improved: 2, advanced: 3, elite: 4 }] },
]
const mastery = { typeId: 42, levels: [
  { level: 0, certificateIds: [1] },
  { level: 1, certificateIds: [1, 2] },
  { level: 2, certificateIds: [1, 2] },
  { level: 3, certificateIds: [1, 2] },
  { level: 4, certificateIds: [1, 2] },
] }

assert.equal(calculateShipMastery(mastery, certificates, [{ skillId: 10, activeLevel: 3 }, { skillId: 11, activeLevel: 2 }], true), 3)
assert.equal(calculateShipMastery(mastery, certificates, [{ skillId: 10, activeLevel: 5 }, { skillId: 11, activeLevel: 4 }], true), 5)
assert.equal(calculateShipMastery(mastery, certificates, [{ skillId: 10, activeLevel: 0 }, { skillId: 11, activeLevel: 5 }], true), 0)
assert.equal(calculateShipMastery(mastery, certificates, [{ skillId: 10, activeLevel: 5 }, { skillId: 11, trainedLevel: 5 }], true), 1)
assert.equal(calculateShipMastery({ typeId: 43, levels: [{ level: 0, certificateIds: [3] }] }, [{ certificateId: 3, skills: [{ skillId: 12, basic: 0, standard: 1, improved: 2, advanced: 3, elite: 4 }] }], [], true), 1)
assert.equal(calculateShipMastery({ typeId: 44, levels: [
  { level: 0, certificateIds: [999] },
  { level: 1, certificateIds: [1] },
] }, certificates, [{ skillId: 10, activeLevel: 2 }], true), 2)
const progress = getShipMasteryProgress({ typeId: 45, levels: [{ level: 0, certificateIds: [1] }] }, certificates, [{ skillId: 10, activeLevel: 2, trainedLevel: 1 }], true)
assert.equal(progress[0].certificates[0].skills[0].requiredLevel, 1)
assert.equal(progress[0].certificates[0].skills[0].activeLevel, 2)
assert.equal(progress[0].certificates[0].skills[0].trainedLevel, 1)
assert.equal(progress[0].state, 'met')
const absentOptionalSkill = getShipMasteryProgress({ typeId: 46, levels: [{ level: 0, certificateIds: [3] }] }, [{ certificateId: 3, skills: [{ skillId: 12, skillName: 'Optional', basic: 0, standard: 1, improved: 2, advanced: 3, elite: 4 }] }], [], true)
assert.equal(absentOptionalSkill[0].certificates[0].skills[0].injected, false)
assert.equal(absentOptionalSkill[0].certificates[0].skills[0].state, 'met')
assert.equal(calculateShipMastery(mastery, certificates, [{ skillId: 10, activeLevel: 5 }, { skillId: 11, activeLevel: 5 }], false), undefined)
assert.equal(calculateShipMastery(undefined, certificates, [], true), undefined)

console.log('Ship mastery fixtures passed')
