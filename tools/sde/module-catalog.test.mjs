import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const catalog = JSON.parse(await readFile('data/generated/module-catalog.json', 'utf8'))

// Anchor the generated catalogue to a real published SDE record so a broad
// shape check cannot hide a regression in prerequisite or fitting extraction.
const afterburner = catalog.modules.find((module) => module.typeId === 438)
assert.ok(afterburner, '1MN Afterburner II is missing from the generated catalogue')
assert.equal(afterburner.name, '1MN Afterburner II')
assert.equal(afterburner.group, 'Propulsion Module')
assert.equal(afterburner.techLevel, 2)
assert.deepEqual(afterburner.prerequisites, [{ skillId: 3450, skillName: 'Afterburner', level: 4 }])
assert.deepEqual(afterburner.fitting, { cpuUsage: 15, powergridUsage: 11, calibrationCost: null })
assert.equal(afterburner.slot, 'medium')
assert.equal(afterburner.requiresTurretHardpoint, false)
assert.equal(afterburner.requiresLauncherHardpoint, false)

console.log('SDE module catalogue fixture passed')
