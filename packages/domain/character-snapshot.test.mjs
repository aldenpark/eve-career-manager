import assert from 'node:assert/strict'
import { validateCharacterSnapshot } from './character-snapshot.mjs'

const snapshot = validateCharacterSnapshot({
  characterId: 90000001,
  characterName: 'Synthetic Capsuleer',
  revision: 1,
  skills: [{ skillId: 3329, trainedLevel: 4, activeLevel: 4, skillPoints: 123456 }],
})
assert.equal(snapshot.skills[0].activeLevel, 4)
assert.equal(snapshot.skills[0].skillPoints, 123456)
assert.equal(snapshot.skillsStatus, 'unknown')
assert.deepEqual(snapshot.queue, [])
assert.equal(snapshot.attributes, null)
assert.throws(() => validateCharacterSnapshot({ ...snapshot, characterId: 0 }), /Invalid character ID/)
assert.throws(() => validateCharacterSnapshot({ ...snapshot, skills: null }), /Skills must be an array/)
assert.throws(() => validateCharacterSnapshot({ ...snapshot, skillsStatus: 'partial' }), /Invalid skills status/)
const queueSnapshot = validateCharacterSnapshot({ ...snapshot, skillsStatus: 'available', queueStatus: 'available', attributesStatus: 'available', queue: [{ queuePosition: 0, skillId: 3329, finishedLevel: 5, finishDate: '2026-12-21T00:00:00Z' }], attributes: { perception: 27 } })
assert.equal(queueSnapshot.queue[0].finishedLevel, 5)
assert.equal(queueSnapshot.attributes.perception, 27)
const missingPointsSnapshot = validateCharacterSnapshot({ ...snapshot, skills: [{ skillId: 3329, trainedLevel: 1, activeLevel: null }] })
assert.equal(missingPointsSnapshot.skills[0].skillPoints, null)
console.log('Character snapshot fixtures passed')
