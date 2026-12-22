import assert from 'node:assert/strict'
import { defaultShipTreeState, parseShipTreeState, serializeShipTreeState } from './ship-tree-state.mjs'

assert.deepEqual(parseShipTreeState('?treeFaction=500004&view=tree'), { factionId: '500004' })
assert.deepEqual(parseShipTreeState('?treeFaction=-1'), defaultShipTreeState)
assert.deepEqual(parseShipTreeState('?treeFaction=Gallente'), defaultShipTreeState)

const serialized = serializeShipTreeState({ factionId: '500004' })
assert.equal(serialized.toString(), 'treeFaction=500004')
assert.deepEqual(parseShipTreeState(serialized), { factionId: '500004' })
assert.equal(serializeShipTreeState(defaultShipTreeState).toString(), '')

console.log('Ship Tree URL state fixtures passed')
