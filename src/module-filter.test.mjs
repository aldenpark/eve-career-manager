import assert from 'node:assert/strict'
import { filterModules } from './module-filter.ts'

const modules = [
  { name: '1MN Afterburner II', description: 'Propulsion module', group: 'Propulsion Module', groupId: 46, techLevel: 2, metaGroup: 'Tech II', prerequisites: [{ skillId: 3450, skillName: 'Afterburner', level: 4 }] },
  { name: '5MN Microwarpdrive I', description: 'Propulsion module', group: 'Propulsion Module', groupId: 46, techLevel: 1, metaGroup: 'Tech I', prerequisites: [{ skillId: 3450, skillName: 'Afterburner', level: 1 }] },
  { name: 'Small Shield Booster II', description: 'Shield repair module', group: 'Shield Booster', groupId: 40, techLevel: 2, metaGroup: 'Faction', prerequisites: [{ skillId: 3424, skillName: 'Shield Operation', level: 4 }] },
]
const alpha = { cloneGradeId: 1, name: 'Alpha example', skills: [{ skillId: 3450, maxLevel: 1 }, { skillId: 3424, maxLevel: 3 }] }

assert.deepEqual(filterModules(modules, { search: 'afterburner' }).map((module) => module.name), ['1MN Afterburner II'])
assert.deepEqual(filterModules(modules, { group: '46', tech: '2' }).map((module) => module.name), ['1MN Afterburner II'])
assert.deepEqual(filterModules(modules, { meta: 'Faction' }).map((module) => module.name), ['Small Shield Booster II'])
assert.deepEqual(filterModules(modules, { onlyUsable: true }, [{ skillId: 3450, activeLevel: 4 }], true).map((module) => module.name), ['1MN Afterburner II', '5MN Microwarpdrive I'])
assert.deepEqual(filterModules(modules, { onlyUsable: true }, [{ skillId: 3450, activeLevel: 3 }], true).map((module) => module.name), ['5MN Microwarpdrive I'])
assert.deepEqual(filterModules(modules, { onlyUsable: true }, [{ skillId: 3450, activeLevel: 3 }], false).map((module) => module.name), ['5MN Microwarpdrive I'])
assert.deepEqual(filterModules(modules, { cloneGrade: alpha }).map((module) => module.name), ['5MN Microwarpdrive I'])

console.log('Module filter fixtures passed')
