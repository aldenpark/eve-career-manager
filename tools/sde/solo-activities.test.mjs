import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/curated/solo-activities.json'), 'utf8'))
const guidance = JSON.parse(fs.readFileSync(path.join(root, 'data/curated/activity-ship-guidance.json'), 'utf8'))
const shipCatalog = JSON.parse(fs.readFileSync(path.join(root, 'data/generated/ship-catalog.json'), 'utf8'))
const sdeShipNames = new Set(shipCatalog.ships.map((ship) => ship.name))
const guidanceByName = new Map(guidance.entries.map((entry) => [entry.shipName, entry]))
const ids = catalog.entries.map((entry) => entry.id)

assert.equal(catalog.schemaVersion, 2)
assert.equal(catalog.entries.length, 8)
assert.equal(new Set(ids).size, ids.length)
for (const entry of catalog.entries) {
  assert.ok(entry.career)
  assert.ok(entry.label)
  assert.ok(entry.summary)
  assert.ok(entry.howItWorks)
  assert.ok(entry.sessionLoop.length > 0)
  assert.ok(entry.valueModel)
  assert.ok(entry.decisionFactors.length > 0)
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
      assert.ok(tier.shipNames.length >= 3)
      for (const shipName of tier.shipNames) {
        assert.ok(sdeShipNames.has(shipName), `${entry.id} ${mode} references missing SDE ship: ${shipName}`)
        assert.ok(guidanceByName.has(shipName), `${entry.id} ${mode} references ship without curated guidance: ${shipName}`)
      }
    }
  }
  if (entry.incomeEvidence) {
    assert.ok(entry.incomeEvidence.label)
    assert.ok(entry.incomeEvidence.summary)
    assert.ok(entry.incomeEvidence.breakdown.length > 0)
    assert.ok(entry.incomeEvidence.caveats.length > 0)
    for (const row of entry.incomeEvidence.breakdown) {
      assert.ok(row.label)
      assert.ok(row.estimate)
      assert.ok(row.notes)
    }
    for (const source of entry.incomeEvidence.sources) assert.match(source.url, /^https:\/\//)
  }
  assert.ok(entry.sources.length > 0)
  for (const source of entry.sources) assert.match(source.url, /^https:\/\//)
}
assert.ok(catalog.entries.find((entry) => entry.id === 'wormhole-operations')?.incomeEvidence)
assert.ok(catalog.entries.find((entry) => entry.id === 'mining-and-resource-gathering')?.incomeEvidence)
assert.equal(guidance.entries.length, guidanceByName.size)
for (const entry of guidance.entries) {
  assert.ok(sdeShipNames.has(entry.shipName), `guidance references missing SDE ship: ${entry.shipName}`)
  assert.ok(entry.role)
  assert.ok(entry.pros.length > 0)
  assert.ok(entry.cons.length > 0)
}
console.log('Solo activity advisor fixtures passed')
