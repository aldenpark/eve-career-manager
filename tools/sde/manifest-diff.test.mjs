import assert from 'node:assert/strict'
import test from 'node:test'
import { diffSdeManifests, formatManifestDiff, manifestFromRelease } from './manifest-diff.mjs'

const base = {
  release: '20261217T111834Z',
  buildNumber: 3857798,
  releaseDate: '2026-12-17T11:18:34Z',
  tables: {
    types: { version: 'types-v1', jsonlUrl: 'types.jsonl', recordSchemaUrl: 'types.schema.json' },
  },
}

test('identical manifests produce an empty diff', () => {
  const diff = diffSdeManifests(base, structuredClone(base))
  assert.deepEqual(diff, { changed: false, changes: [] })
  assert.equal(formatManifestDiff(diff), 'SDE update check: no selected-table changes')
})

test('metadata and table changes are reported without mutating the pinned manifest', () => {
  const candidate = structuredClone(base)
  candidate.buildNumber = 3857799
  candidate.tables.types.version = 'types-v2'
  const diff = diffSdeManifests(base, candidate)
  assert.equal(diff.changed, true)
  assert.deepEqual(diff.changes.map((entry) => entry.path), ['buildNumber', 'tables.types.version'])
  assert.equal(base.buildNumber, 3857798)
  assert.match(formatManifestDiff(diff), /2 change\(s\) detected/)
})

test('added and removed tables are visible', () => {
  const candidate = structuredClone(base)
  candidate.tables.extra = { version: 'new' }
  delete candidate.tables.types
  const paths = diffSdeManifests(base, candidate).changes.map((entry) => entry.path)
  assert.deepEqual(paths, ['tables.extra', 'tables.types'])
})

test('official release responses are reduced to the selected manifest', () => {
  const release = {
    release: base.release,
    buildNumber: base.buildNumber,
    releaseDate: base.releaseDate,
    tables: Object.fromEntries([
      'categories', 'groups', 'types', 'typeBonus', 'typeDogma', 'dogmaAttributes',
      'dogmaEffects', 'dogmaUnits', 'factions', 'metaGroups', 'shipTreeElements',
      'shipTreeFactions', 'shipTreeGroups', 'cloneGrades', 'skillPlans', 'masteries', 'certificates',
    ].map((name) => [name, { version: `${name}-v1`, jsonl: { url: `${name}.jsonl`, recordSchemaUrl: `${name}.schema.json` } }])),
  }
  assert.equal(Object.keys(manifestFromRelease(release).tables).length, 17)
  assert.throws(() => manifestFromRelease({ tables: {} }), /missing JSONL metadata/)
})
