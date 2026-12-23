import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/curated/ship-activity-guidance.json'), 'utf8'))
const shipCatalog = JSON.parse(fs.readFileSync(path.join(root, 'data/generated/ship-catalog.json'), 'utf8'))
const sdeShipNames = new Set(shipCatalog.ships.map((ship) => ship.name))
const sdeShipsByName = new Map(shipCatalog.ships.map((ship) => [ship.name, ship]))
const guidanceByTypeId = new Map(catalog.ships.map((entry) => [entry.typeId, entry]))
const activityIds = new Set(catalog.activities.map((entry) => entry.id))
const ids = catalog.activities.map((entry) => entry.id)

assert.equal(catalog.schemaVersion, 1)
assert.equal(catalog.activities.length, 8)
assert.equal(catalog.ships.length, shipCatalog.ships.length)
assert.equal(new Set(ids).size, ids.length)
for (const entry of catalog.activities) {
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
        const ship = sdeShipsByName.get(shipName)
        const record = guidanceByTypeId.get(ship.typeId)
        const guidance = record.activities.find((activity) => activity.activityId === entry.id)
        assert.ok(guidance, `${entry.id} ${mode} references ship without activity guidance: ${shipName}`)
        assert.ok(guidance.contexts.includes(mode))
        assert.ok(guidance.tiersByContext[mode].includes(tier.label))
        assert.ok(guidance.role)
        assert.ok(guidance.pros.length > 0)
        assert.ok(guidance.cons.length > 0)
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
assert.ok(catalog.activities.find((entry) => entry.id === 'wormhole-operations')?.incomeEvidence)
assert.ok(catalog.activities.find((entry) => entry.id === 'mining-and-resource-gathering')?.incomeEvidence)
assert.equal(guidanceByTypeId.size, shipCatalog.ships.length)
for (const entry of catalog.ships) {
  assert.ok(Number.isInteger(entry.typeId))
  assert.equal(sdeShipsByName.get(entry.shipName)?.typeId, entry.typeId)
  assert.ok(['curated', 'unknown'].includes(entry.activityStatus))
  for (const activity of entry.activities) {
    assert.ok(activityIds.has(activity.activityId), `${entry.shipName} references unknown activity ${activity.activityId}`)
    assert.ok(activity.contexts.length > 0)
    assert.ok(activity.role)
    assert.ok(activity.pros.length > 0)
    assert.ok(activity.cons.length > 0)
    assert.equal(activity.evidence.kind, 'curated-planning')
    for (const context of activity.contexts) assert.ok(['solo', 'group'].includes(context))
  }
  assert.equal(entry.activityStatus === 'unknown', entry.activities.length === 0)
}
console.log('Solo activity advisor fixtures passed')
