import assert from 'node:assert/strict'
import test from 'node:test'
import { dateValueMillis } from './date-value.mjs'

test('parses ISO date strings', () => {
  assert.equal(dateValueMillis('2026-12-21T12:00:00.000Z'), Date.parse('2026-12-21T12:00:00.000Z'))
})

test('parses Firestore Timestamp-like values', () => {
  const date = new Date('2026-12-21T12:00:00.000Z')
  assert.equal(dateValueMillis({ toDate: () => date }), date.getTime())
})

test('returns NaN for missing or unsupported values', () => {
  assert.ok(Number.isNaN(dateValueMillis()))
  assert.ok(Number.isNaN(dateValueMillis('not-a-date')))
  assert.ok(Number.isNaN(dateValueMillis({ seconds: 1 })))
})
