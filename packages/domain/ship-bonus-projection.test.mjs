import assert from 'node:assert/strict'
import { projectShipBonus } from './ship-bonus-projection.mjs'

const bonus = { value: 7.5 }
assert.deepEqual(projectShipBonus(bonus, 4), { status: 'supported', currentValue: 30, nextValue: 37.5, maximumValue: 37.5, activeLevel: 4, maxLevel: 5 })
assert.deepEqual(projectShipBonus(bonus, 5), { status: 'supported', currentValue: 37.5, nextValue: null, maximumValue: 37.5, activeLevel: 5, maxLevel: 5 })
assert.deepEqual(projectShipBonus(bonus, null), { status: 'unknown', currentValue: null, nextValue: null, maximumValue: 37.5, activeLevel: null, maxLevel: 5 })
assert.equal(projectShipBonus({ text: 'role text' }, 4).status, 'unsupported')
assert.equal(projectShipBonus(bonus, 6).status, 'unknown')

console.log('Ship bonus projection fixtures passed')
