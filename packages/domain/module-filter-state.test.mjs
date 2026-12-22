import assert from 'node:assert/strict'
import { defaultModuleFilterState, parseModuleFilterState, serializeModuleFilterState } from './module-filter-state.mjs'

const parsed = parseModuleFilterState('?moduleQ=afterburner&moduleGroup=46&moduleTech=2&moduleMeta=Faction&moduleClone=1&onlyUsable=true')
assert.deepEqual(parsed, { search: 'afterburner', group: '46', tech: '2', meta: 'Faction', cloneGrade: '1' })

const serialized = serializeModuleFilterState(parsed)
assert.equal(serialized.toString(), 'moduleQ=afterburner&moduleGroup=46&moduleTech=2&moduleMeta=Faction&moduleClone=1')
assert.deepEqual(parseModuleFilterState(serialized), parsed)
assert.equal(serializeModuleFilterState({ ...parsed, onlyUsable: true }).has('onlyUsable'), false)
assert.equal(serializeModuleFilterState(defaultModuleFilterState).toString(), '')

console.log('Module filter URL state fixtures passed')
