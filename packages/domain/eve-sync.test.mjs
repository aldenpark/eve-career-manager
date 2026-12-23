import assert from 'node:assert/strict'
import test from 'node:test'
import { buildEveManagementUrl, buildEveSyncUrl, parseEveSyncMessage, recoverClosedSyncResult } from './eve-sync.mjs'

test('builds the existing Apps Script sync route', () => {
  const result = new URL(buildEveSyncUrl('https://script.google.com/macros/s/deployment-id/exec'))
  assert.equal(result.hostname, 'script.google.com')
  assert.equal(result.pathname, '/macros/s/deployment-id/exec')
  assert.equal(result.searchParams.get('action'), 'sync')
})

test('preserves existing deployment query parameters', () => {
  const result = new URL(buildEveSyncUrl('https://script.google.com/macros/s/deployment-id/exec?source=web'))
  assert.equal(result.searchParams.get('source'), 'web')
  assert.equal(result.searchParams.get('action'), 'sync')
})

test('passes a numeric selected character ID', () => {
  const result = new URL(buildEveSyncUrl('https://script.google.com/macros/s/deployment-id/exec', '2115345306'))
  assert.equal(result.searchParams.get('characterId'), '2115345306')
  assert.throws(() => buildEveSyncUrl('https://script.google.com/macros/s/deployment-id/exec', 'not-an-id'), /must be numeric/)
})

test('binds the sync request to a browser callback ID', () => {
  const result = new URL(buildEveSyncUrl('https://script.google.com/macros/s/deployment-id/exec', '2115345306', 'request-123'))
  assert.equal(result.searchParams.get('requestId'), 'request-123')
  assert.throws(() => buildEveSyncUrl('https://script.google.com/macros/s/deployment-id/exec', '2115345306', 'request id'), /request ID is invalid/)
})

test('parses only the expected sync callback payload', () => {
  assert.deepEqual(parseEveSyncMessage({ type: 'eve-sync-result', status: 'success', requestId: 'request-123', characterId: 2115345306 }), {
    status: 'success', requestId: 'request-123', characterId: '2115345306',
  })
  assert.equal(parseEveSyncMessage({ type: 'other', status: 'success', requestId: 'request-123' }), null)
  assert.equal(parseEveSyncMessage({ type: 'eve-sync-result', status: 'success', requestId: 'request 123' }), null)
  assert.equal(parseEveSyncMessage({ type: 'eve-sync-result', status: 'success', requestId: 'request-123', characterId: 'not-numeric' }), null)
})

test('recovers a closed-popup result only from a newer sync attempt', () => {
  assert.equal(recoverClosedSyncResult('success', 200, 100), 'success')
  assert.equal(recoverClosedSyncResult('failed', 200, 200), 'failed')
  assert.equal(recoverClosedSyncResult('success', 99, 100), null)
  assert.equal(recoverClosedSyncResult('unknown', 200, 100), null)
  assert.equal(recoverClosedSyncResult('success', Number.NaN, 100), null)
})

test('builds the owner-only management route without character state', () => {
  const result = new URL(buildEveManagementUrl('https://script.google.com/macros/s/deployment-id/exec?characterId=2115345306'))
  assert.equal(result.searchParams.get('action'), 'manage')
  assert.equal(result.searchParams.has('characterId'), false)
})

test('rejects missing or unsafe sync URLs', () => {
  assert.throws(() => buildEveSyncUrl(), /not configured/)
  assert.throws(() => buildEveSyncUrl('not-a-url'), /invalid/)
  assert.throws(() => buildEveSyncUrl('http://script.google.com/macros/s/deployment-id/exec'), /HTTPS Apps Script/)
  assert.throws(() => buildEveSyncUrl('https://example.com/macros/s/deployment-id/exec'), /HTTPS Apps Script/)
  assert.throws(() => buildEveSyncUrl('https://script.google.com/other/deployment-id/exec'), /HTTPS Apps Script/)
})
