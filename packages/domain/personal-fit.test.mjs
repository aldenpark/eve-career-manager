import assert from 'node:assert/strict'
import { buildPersonalFitRecord, normalizePersonalFitRecord } from './personal-fit.mjs'

const record = buildPersonalFitRecord({ name: ' Exploration fit ', rawText: '[Heron, Scan]\nCore Probe Launcher I', parseStatus: 'parsed', updatedAt: '2026-12-21T00:00:00.000Z' })
assert.equal(record.schemaVersion, 1)
assert.equal(record.name, 'Exploration fit')
assert.equal(record.source, 'user-entered')
assert.equal(normalizePersonalFitRecord(record)?.rawText, record.rawText)
assert.equal(normalizePersonalFitRecord({ ...record, source: 'official' }), null)
assert.throws(() => buildPersonalFitRecord({ ...record, rawText: '' }), /empty or too large/)
assert.throws(() => buildPersonalFitRecord({ ...record, name: '' }), /name is required/)
assert.throws(() => buildPersonalFitRecord({ ...record, parseStatus: 'unknown' }), /parse status/)

console.log('Personal fit record fixtures passed')

