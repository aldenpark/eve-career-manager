import assert from 'node:assert/strict'
import { normalizeFitSelection, resolveFitModules, updateFitSelection } from './fit-workbench.mjs'

assert.deepEqual(normalizeFitSelection([
  { typeId: 20, quantity: 2 },
  { typeId: 10, quantity: 1 },
  { typeId: 20, quantity: 1 },
  { typeId: 'bad', quantity: 4 },
  { typeId: 30, quantity: 0 },
]), [
  { typeId: 10, quantity: 1 },
  { typeId: 20, quantity: 3 },
])

assert.deepEqual(updateFitSelection([{ typeId: 10, quantity: 1 }], 10, 1), [{ typeId: 10, quantity: 2 }])
assert.deepEqual(updateFitSelection([{ typeId: 10, quantity: 1 }], 10, -1), [])
assert.deepEqual(updateFitSelection([{ typeId: 10, quantity: 1 }], 20, 2), [{ typeId: 10, quantity: 1 }, { typeId: 20, quantity: 2 }])

assert.deepEqual(resolveFitModules([
  { typeId: 10, name: 'First' },
  { typeId: 20, name: 'Second' },
], [{ typeId: 20, quantity: 2 }, { typeId: 99, quantity: 1 }]), [
  { typeId: 20, name: 'Second', quantity: 2 },
])

console.log('Fit workbench fixtures passed')
