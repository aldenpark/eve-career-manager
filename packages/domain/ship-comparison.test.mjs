import assert from 'node:assert/strict'
import { toggleShipComparisonSelection } from './ship-comparison.mjs'

assert.deepEqual(toggleShipComparisonSelection([], 9001), [9001])
assert.deepEqual(toggleShipComparisonSelection([9001, 9002], 9001), [9002])
assert.deepEqual(toggleShipComparisonSelection([9001, 9002, 9003, 9004], 9005), [9001, 9002, 9003, 9004])
assert.deepEqual(toggleShipComparisonSelection([9001], 'bad'), [9001])
assert.deepEqual(toggleShipComparisonSelection([9001, 9002], 9003, 2), [9001, 9002])

console.log('Ship comparison selection fixtures passed')
