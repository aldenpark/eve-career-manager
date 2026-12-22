import assert from 'node:assert/strict'
import test from 'node:test'
import { canonicalReferenceRows, referenceRevision, validateReferenceRows } from './reference-sheet.mjs'

test('validates stable keys and source URL schemes', () => {
  assert.deepEqual(validateReferenceRows('Activities', [
    { activityId: 'scan', label: 'Scanning', sourceUrl: 'https://www.eveonline.com/' },
  ]), { valid: true, errors: [] })
  assert.equal(validateReferenceRows('Activities', [{ label: 'Missing key' }]).valid, false)
  assert.equal(validateReferenceRows('Activities', [{ activityId: 'scan', sourceUrl: 'javascript:bad' }]).valid, false)
})

test('rejects duplicate stable keys and private fields', () => {
  const result = validateReferenceRows('Fittings', [
    { fitId: 'one', refreshToken: 'never' },
    { fitId: 'one' },
  ])
  assert.equal(result.valid, false)
  assert.match(result.errors.join('\n'), /prohibited private field/)
  assert.match(result.errors.join('\n'), /duplicates stable key/)
})

test('canonical rows are independent of input and property order', () => {
  const first = [{ activityId: 'z', label: 'Z', evidence: { source: 'wiki', rank: 2 } }, { activityId: 'a', label: 'A' }]
  const second = [{ label: 'A', activityId: 'a' }, { evidence: { rank: 2, source: 'wiki' }, label: 'Z', activityId: 'z' }]
  assert.deepEqual(canonicalReferenceRows('Activities', first), canonicalReferenceRows('Activities', second))
  assert.equal(referenceRevision('Activities', first), referenceRevision('Activities', second))
})

test('unknown tabs fail closed', () => {
  const result = validateReferenceRows('Characters', [])
  assert.equal(result.valid, false)
  assert.match(result.errors[0], /Unknown reference tab/)
})
