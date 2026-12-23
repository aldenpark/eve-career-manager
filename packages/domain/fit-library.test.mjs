import assert from 'node:assert/strict'
import { normalizeFitLibrary, removeSavedFit, upsertSavedFit } from './fit-library.mjs'

const initial = normalizeFitLibrary([
  { id: 'one', name: '  Exploration  ', shipTypeId: '37', selection: [{ typeId: 20, quantity: 2 }, { typeId: 20, quantity: 1 }], createdAt: '2026-12-22T00:00:00Z' },
  { id: 'bad', name: '', shipTypeId: 37 },
])
assert.deepEqual(initial, [{
  id: 'one',
  name: 'Exploration',
  shipTypeId: 37,
  selection: [{ typeId: 20, quantity: 3 }],
  createdAt: '2026-12-22T00:00:00Z',
}])

assert.deepEqual(upsertSavedFit(initial, { id: 'two', name: 'Combat', shipTypeId: 38, selection: [], createdAt: null }).map((fit) => fit.id), ['one', 'two'])
assert.deepEqual(upsertSavedFit(initial, { id: 'one', name: 'Updated', shipTypeId: 39, selection: [], createdAt: null }), [{
  id: 'one',
  name: 'Updated',
  shipTypeId: 39,
  selection: [],
  createdAt: null,
}])
assert.deepEqual(removeSavedFit(initial, 'one'), [])
console.log('Fit library fixtures passed')
