import assert from 'node:assert/strict'
import { characterActivityMillis, selectCharacterId } from './character-selection.mjs'

const characters = [
  { id: 'older', name: 'Older', syncedAt: '2026-12-20T00:00:00.000Z' },
  { id: 'newer', name: 'Newer', lastSyncAttemptAt: '2026-12-22T00:00:00.000Z' },
]

assert.equal(selectCharacterId(characters, 'older'), 'older')
assert.equal(selectCharacterId(characters, '', 'older'), 'older')
assert.equal(selectCharacterId(characters), 'newer')
assert.equal(selectCharacterId([], 'older'), '')
assert.equal(selectCharacterId([{ id: 'only' }], 'revoked'), 'only')
assert.equal(characterActivityMillis({ id: 'missing' }), 0)

const original = JSON.stringify(characters)
selectCharacterId(characters)
assert.equal(JSON.stringify(characters), original)

console.log('Character selection fixtures passed')
