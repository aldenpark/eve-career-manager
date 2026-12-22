import assert from 'node:assert/strict'
import { buildPrivateLibraryBackup, parsePrivateLibraryBackup } from './private-library-backup.mjs'

const fit = {
  id: 'fit-1',
  schemaVersion: 1,
  name: 'Heron exploration',
  rawText: '[Heron, Exploration]\nCore Probe Launcher I',
  source: 'user-entered',
  sourceFormat: 'eft',
  parseStatus: 'parsed',
  updatedAt: '2026-12-21T00:00:00.000Z',
}
const plan = {
  id: 'plan-1',
  schemaVersion: 1,
  name: 'Explorer start',
  createdAt: '2026-12-21T00:00:00.000Z',
  skills: [{ skillId: 3413, targetLevel: 5 }],
  source: 'user-entered',
  sourceFormat: 'sde-skill-plan',
}

const backup = buildPrivateLibraryBackup({ fits: [fit], plans: [plan], exportedAt: '2026-12-21T01:02:03-07:00' })
assert.equal(backup.schemaVersion, 1)
assert.equal(backup.exportedAt, '2026-12-21T08:02:03.000Z')
assert.deepEqual(parsePrivateLibraryBackup(JSON.parse(JSON.stringify(backup))), backup)

assert.throws(() => parsePrivateLibraryBackup({ ...backup, unexpected: true }), /schema/)
assert.throws(() => parsePrivateLibraryBackup({ ...backup, fits: [{ ...fit, secret: 'nope' }] }), /fit backup entry/)
assert.throws(() => parsePrivateLibraryBackup({ ...backup, fits: [{ ...fit, id: 'fit/unsafe' }] }), /document ID/)
assert.throws(() => parsePrivateLibraryBackup({ ...backup, fits: Array.from({ length: 201 }, () => fit) }), /Too many/)
assert.throws(() => parsePrivateLibraryBackup({ ...backup, plans: [{ ...plan, source: 'official' }] }), /skill plan backup record/)
assert.throws(() => parsePrivateLibraryBackup({ ...backup, plans: [{ ...plan, skills: [{ skillId: 3413, targetLevel: 6 }] }] }), /skill plan backup record/)
assert.throws(() => parsePrivateLibraryBackup({ ...backup, plans: [plan, { ...plan, name: 'Duplicate plan' }] }), /Duplicate/)

console.log('Private library backup domain tests passed')
