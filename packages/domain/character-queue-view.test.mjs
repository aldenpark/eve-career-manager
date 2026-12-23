import assert from 'node:assert/strict'
import { buildCharacterQueueRows, summarizeCharacterQueueRows } from './character-queue-view.mjs'

const snapshot = {
  skills: [
    { skillId: 3330, activeLevel: 3, trainedLevel: 4, skillPoints: 1500 },
    { skillId: 3331, activeLevel: 2, trainedLevel: 2, skillPoints: 900 },
  ],
  queue: [
    { queuePosition: 2, skillId: 3331, finishedLevel: 3, levelStartSp: 500, levelEndSp: 1000, finishDate: '2026-12-23T00:00:00.000Z' },
    { queuePosition: 0, skillId: 3330, finishedLevel: 5, levelStartSp: 1000, levelEndSp: 2000, finishDate: '2026-12-22T12:00:00.000Z' },
  ],
}

const rows = buildCharacterQueueRows(snapshot, Date.parse('2026-12-22T00:00:00.000Z'))
assert.deepEqual(rows.map((row) => row.queuePosition), [0, 2])
assert.equal(rows[0].skill.activeLevel, 3)
assert.equal(rows[0].skill.trainedLevel, 4)
assert.deepEqual(rows[0].progress, { currentSp: 1500, levelStartSp: 1000, levelEndSp: 2000, percent: 50 })
assert.equal(rows[0].remainingSp, 500)
assert.equal(rows[0].finishMillis, Date.parse('2026-12-22T12:00:00.000Z'))
assert.equal(rows[0].remainingMillis, 12 * 60 * 60 * 1000)
assert.equal(snapshot.queue[0].queuePosition, 2)

const unknownRow = buildCharacterQueueRows({ skills: [], queue: [{ queuePosition: 0, skillId: 9999, finishedLevel: 1, finishDate: 'not-a-date' }] })[0]
assert.equal(unknownRow.skill, null)
assert.equal(unknownRow.progress, null)
assert.equal(unknownRow.remainingSp, null)
assert.equal(unknownRow.finishMillis, null)
assert.equal(unknownRow.remainingMillis, null)
assert.deepEqual(summarizeCharacterQueueRows(rows), {
  count: 2,
  activeQueuePosition: 0,
  queuedSp: 600,
  nextFinishMillis: Date.parse('2026-12-22T12:00:00.000Z'),
  unknownSpRows: 0,
  unknownEtaRows: 0,
})
assert.deepEqual(summarizeCharacterQueueRows([unknownRow]), {
  count: 1,
  activeQueuePosition: 0,
  queuedSp: null,
  nextFinishMillis: null,
  unknownSpRows: 1,
  unknownEtaRows: 1,
})

console.log('Character queue view fixtures passed')
