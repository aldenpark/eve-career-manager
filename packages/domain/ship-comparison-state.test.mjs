import assert from 'node:assert/strict'
import { maxComparisonShips, parseShipComparisonState, serializeShipComparisonState } from './ship-comparison-state.mjs'

assert.equal(maxComparisonShips, 4)
assert.deepEqual(parseShipComparisonState('?compare=638,17715,638,not-a-number,670'), [638, 17715, 670])
assert.deepEqual(parseShipComparisonState('?compare=1,2,3,4,5'), [1, 2, 3, 4])

const serialized = serializeShipComparisonState([638, 17715, 638, 0, 670, 999])
assert.equal(serialized.toString(), 'compare=638%2C17715%2C670%2C999')
assert.deepEqual(parseShipComparisonState(serialized), [638, 17715, 670, 999])
assert.equal(serializeShipComparisonState([]).toString(), '')

console.log('Ship comparison URL state fixtures passed')
