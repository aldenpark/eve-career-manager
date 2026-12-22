import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// This validator is deliberately offline. The module catalogue must be safe to
// check in CI even when the public SDE endpoint is unavailable.
const manifest = JSON.parse(await readFile('data/sde/manifest.json', 'utf8'))
const catalog = JSON.parse(await readFile('data/generated/module-catalog.json', 'utf8'))

assert.equal(catalog.status, 'verified-sde-module-catalog')
assert.equal(catalog.sdeRelease, manifest.release)
assert.equal(catalog.sdeBuild, manifest.buildNumber)
assert.match(catalog.coverage, /SDE Module category/)
assert.ok(Array.isArray(catalog.modules) && catalog.modules.length > 0)
assert.equal(new Set(catalog.modules.map((module) => module.typeId)).size, catalog.modules.length)

for (const module of catalog.modules) {
  assert.ok(Number.isInteger(module.typeId), 'Module has no integer ID')
  assert.ok(module.name, `Module ${module.typeId} has no name`)
  assert.ok(Number.isInteger(module.groupId), `Module ${module.name} has no group ID`)
  assert.ok(Array.isArray(module.prerequisites), `Module ${module.name} prerequisites are not an array`)
  assert.ok(module.attributes && typeof module.attributes === 'object' && !Array.isArray(module.attributes), `${module.name} attributes are not an object`)
  assert.ok(Array.isArray(module.effects), `${module.name} effects are not an array`)
  assert.ok(module.fitting && typeof module.fitting === 'object', `${module.name} fitting is not an object`)
  assert.ok(['high', 'medium', 'low', 'rig', 'service', 'subsystem', null].includes(module.slot), `${module.name} has an invalid slot classification`)
  assert.equal(typeof module.requiresTurretHardpoint, 'boolean', `${module.name} has no turret hardpoint classification`)
  assert.equal(typeof module.requiresLauncherHardpoint, 'boolean', `${module.name} has no launcher hardpoint classification`)
  for (const requirement of module.prerequisites) {
    assert.ok(Number.isInteger(requirement.skillId), `${module.name} prerequisite has no skill ID`)
    assert.ok(requirement.skillName, `${module.name} prerequisite has no name`)
    assert.ok(Number.isInteger(requirement.level) && requirement.level >= 1 && requirement.level <= 5, `${module.name} has invalid prerequisite level`)
  }
}

console.log(`Validated ${catalog.modules.length} generated SDE modules`)
