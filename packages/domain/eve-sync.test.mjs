import assert from 'node:assert/strict'
import test from 'node:test'
import { buildEveActionUrl, buildEveAuthorizeUrl, buildEveDisconnectUrl, buildEveSyncUrl } from './eve-sync.mjs'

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

test('builds the owner-only authorize and disconnect routes', () => {
  const authorize = new URL(buildEveAuthorizeUrl('https://script.google.com/macros/s/deployment-id/exec'))
  assert.equal(authorize.searchParams.get('action'), 'authorize')
  const disconnect = new URL(buildEveDisconnectUrl('https://script.google.com/macros/s/deployment-id/exec', '2115345306'))
  assert.equal(disconnect.searchParams.get('action'), 'disconnect')
  assert.equal(disconnect.searchParams.get('characterId'), '2115345306')
  assert.throws(() => buildEveActionUrl('https://script.google.com/macros/s/deployment-id/exec', 'unknown'), /not supported/)
})

test('rejects missing or unsafe sync URLs', () => {
  assert.throws(() => buildEveSyncUrl(), /not configured/)
  assert.throws(() => buildEveSyncUrl('not-a-url'), /invalid/)
  assert.throws(() => buildEveSyncUrl('http://script.google.com/macros/s/deployment-id/exec'), /HTTPS Apps Script/)
  assert.throws(() => buildEveSyncUrl('https://example.com/macros/s/deployment-id/exec'), /HTTPS Apps Script/)
  assert.throws(() => buildEveSyncUrl('https://script.google.com/other/deployment-id/exec'), /HTTPS Apps Script/)
})
