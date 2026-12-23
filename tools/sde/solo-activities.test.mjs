import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/curated/solo-activities.json'), 'utf8'))
const shipCatalog = JSON.parse(fs.readFileSync(path.join(root, 'data/generated/ship-catalog.json'), 'utf8'))
const shipNames = new Set(shipCatalog.ships.map((ship) => ship.name))
const ids = catalog.entries.map((entry) => entry.id)

assert.equal(catalog.schemaVersion, 2)
assert.equal(catalog.entries.length, 7)
assert.equal(new Set(ids).size, ids.length)
for (const entry of catalog.entries) {
  assert.ok(entry.career)
  assert.ok(entry.label)
  assert.ok(entry.summary)
  assert.ok(entry.howItWorks)
  assert.ok(entry.requirements.length > 0)
  assert.ok(entry.watchOutFor.length > 0)
  assert.ok(entry.pros.length > 0)
  assert.ok(entry.cons.length > 0)
  assert.ok(['gate', 'not-documented'].includes(entry.standing.status))
  for (const mode of ['solo', 'group']) {
    const tiers = entry.modes[mode].tiers
    assert.deepEqual(tiers.map((tier) => tier.label), ['Tier I', 'Tier II', 'Tier III'])
    for (const tier of tiers) {
      assert.ok(tier.purpose)
      assert.ok(tier.shipNames.length > 0)
      for (const shipName of tier.shipNames) assert.ok(shipNames.has(shipName), `${entry.id} ${mode} references missing SDE ship: ${shipName}`)
    }
  }
  assert.ok(entry.sources.length > 0)
  for (const source of entry.sources) assert.match(source.url, /^https:\/\//)
}
console.log('Solo activity advisor fixtures passed')
