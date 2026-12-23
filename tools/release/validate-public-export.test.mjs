import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPublicBackupManifest, validatePublicExportEntries } from './validate-public-export.mjs'

test('accepts public text and creates a deterministic manifest', () => {
  const first = buildPublicBackupManifest([
    { path: 'docs/README.md', content: '# Reference' },
    { path: 'data/curated/roles.json', content: '{"roles":[]}' },
  ])
  const second = buildPublicBackupManifest([
    { path: 'data/curated/roles.json', content: '{"roles":[]}' },
    { path: 'docs/README.md', content: '# Reference' },
  ])
  assert.equal(first.revision, second.revision)
  assert.deepEqual(first.files, second.files)
})

test('rejects private paths and credential values', () => {
  const refreshTokenField = ['refresh', 'token'].join('_')
  const clientSecretField = ['EVE', '_CLIENT', '_SECRET'].join('')
  const result = validatePublicExportEntries([
    { path: '.env.local', content: `${clientSecretField}=secret` },
    { path: 'private/character.json', content: '{}' },
    { path: 'safe.txt', content: JSON.stringify({ [refreshTokenField]: 'secret' }) },
  ])
  assert.equal(result.valid, false)
  assert.equal(result.errors.length, 3)
})

test('rejects unsafe traversal and non-text inputs', () => {
  assert.throws(() => validatePublicExportEntries([{ path: '../private.json', content: '{}' }]), /Invalid export path/)
  const result = validatePublicExportEntries([{ path: 'binary.bin', content: null }])
  assert.equal(result.valid, false)
  assert.match(result.errors[0], /content must be text/)
})
