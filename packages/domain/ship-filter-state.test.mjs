import assert from 'node:assert/strict'
import { defaultShipFilterState, parseShipFilterState, serializeShipFilterState } from './ship-filter-state.mjs'

const parsed = parseShipFilterState('?q=Heron&career=Explorer&tree=123&clone=1&characteristics=shield-capacity,shield-capacity&mode=or&onlyFly=true')
assert.deepEqual(parsed, {
  ...defaultShipFilterState,
  search: 'Heron',
  career: 'Explorer',
  treeGroup: '123',
  cloneGrade: '1',
  characteristics: ['shield-capacity'],
  characteristicMode: 'or',
  onlyFly: true,
})

const withGroup = { ...parsed, group: '27' }
const serialized = serializeShipFilterState(withGroup)
assert.equal(serialized.toString(), 'q=Heron&career=Explorer&group=27&tree=123&clone=1&characteristics=shield-capacity&mode=or&onlyFly=true')
assert.deepEqual(parseShipFilterState(serialized), withGroup)
assert.equal(serializeShipFilterState(defaultShipFilterState).toString(), '')
assert.equal(parseShipFilterState('?mode=or').characteristicMode, 'and')

console.log('Ship filter URL state fixtures passed')
