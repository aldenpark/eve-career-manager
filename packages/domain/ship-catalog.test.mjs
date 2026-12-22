import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { allShipTraits, buildSdeBonusRecords, getShipCharacteristicOptions, getShipFilterOptions, shipHasCharacteristic, shipMatchesFilters } from './ship-catalog.ts'

const catalog = JSON.parse(await readFile('data/generated/ship-catalog.json', 'utf8'))
const ships = catalog.ships
const options = getShipFilterOptions(ships)
const characteristicOptions = getShipCharacteristicOptions(ships)

assert.equal(ships.length, 430)
assert.equal(catalog.skills.length, 513)
assert.equal(new Set(catalog.skills.map((skill) => skill.skillId)).size, catalog.skills.length)
assert.ok(catalog.skills.some((skill) => skill.name === 'Caldari Frigate'))
assert.ok(catalog.skills.every((skill) => skill.training?.rank > 0 && skill.training.primaryAttribute && skill.training.secondaryAttribute))
assert.equal(catalog.shipTreeGroups.length, 52)
assert.ok(catalog.shipTreeFactions.length > 0)
assert.equal(catalog.cloneGrades.length, 4)
assert.deepEqual(catalog.cloneGrades.map((grade) => grade.name), ['Alpha Caldari', 'Alpha Minmatar', 'Alpha Amarr', 'Alpha Gallente'])
assert.ok(catalog.cloneGrades.every((grade) => grade.skills.length === 175))
assert.equal(options.treeGroups.length, 52)
assert.equal(options.factions.length, 19)
assert.equal(options.groups.length, 48)
assert.equal(options.communityRoles.length, 10)
assert.equal(characteristicOptions.length, 18)
assert.equal(characteristicOptions.find((entry) => entry.id === 'shield-capacity').count, 430)
assert.equal(catalog.communityRoleSource.id, 'eve-university-ship-type-quick-reference')
assert.equal(catalog.communityRoleRetrievedAt, '2026-12-20')
assert.ok(ships.filter((ship) => ship.communityRoles.length > 0).length >= 120)

const covertOps = options.treeGroups.find((entry) => entry.name === 'Covert Ops')
assert.ok(covertOps)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { treeGroup: covertOps.id })).length, 9)

const expectedFactions = [
  'Amarr Empire',
  'Angel Cartel',
  'Blood Raider Covenant',
  'Caldari State',
  'CONCORD Assembly',
  'Deathless Circle',
  'EDENCOM',
  'Gallente Federation',
  'Guristas Pirates',
  'Jove Empire',
  'Minmatar Republic',
  "Mordu's Legion Command",
  'ORE',
  "Sansha's Nation",
  'Serpentis',
  'Servant Sisters of EVE',
  'The Society of Conscious Thought',
  'The Syndicate',
  'Triglavian Collective',
]
assert.deepEqual(options.factions.map((entry) => entry.name), expectedFactions.sort((left, right) => left.localeCompare(right)))

assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { career: 'Explorer' })).length, 3)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { faction: '500003' })).length, 76)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { tech: '2' })).length, 142)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { communityRole: 'Exploration' })).length, 15)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { characteristics: ['shield-capacity'] })).length, 430)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { characteristics: ['shield-capacity', 'launcher-hardpoints'], characteristicMode: 'and' })).length, 184)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { characteristics: ['launcher-hardpoints', 'drone-capacity'], characteristicMode: 'or' })).length, 311)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { search: 'exploration' })).length, 27)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { onlyFly: true }, 'eligible')).length, 430)
assert.equal(ships.filter((ship) => shipMatchesFilters(ship, { onlyFly: true }, 'unknown')).length, 0)
const alphaCaldari = catalog.cloneGrades.find((grade) => grade.name === 'Alpha Caldari')
assert.ok(alphaCaldari)
const alphaCaldariCount = ships.filter((ship) => {
  const maximums = new Map(alphaCaldari.skills.map((skill) => [skill.skillId, skill.maxLevel]))
  const status = ship.prerequisites.every((requirement) => (maximums.get(requirement.skillId) ?? 0) >= requirement.level) ? 'eligible' : 'ineligible'
  return shipMatchesFilters(ship, { cloneGrade: String(alphaCaldari.cloneGradeId) }, 'unknown', status)
}).length
assert.ok(alphaCaldariCount > 0 && alphaCaldariCount < ships.length)

const syntheticCuratedFields = { ...ships[0], careers: ['Test-only career'], activities: ['Test-only activity'] }
assert.equal(shipMatchesFilters(syntheticCuratedFields, { search: 'test-only activity' }), false)
assert.equal(shipMatchesFilters(syntheticCuratedFields, { search: ships[0].name }), true)
const syntheticCommunityFields = { ...ships[0], communityRoles: ['Test-only role'], communityRoleEvidence: [{ role: 'Test-only role', sourceId: 'test', text: 'Test-only evidence' }] }
assert.equal(shipMatchesFilters(syntheticCommunityFields, { communityRole: 'Test-only role' }), true)
assert.equal(shipMatchesFilters(syntheticCommunityFields, { search: 'test-only evidence' }), true)
assert.equal(allShipTraits(ships[0]).length, ships[0].roleBonuses.length + ships[0].miscBonuses.length + ships[0].skillBonuses.flatMap((entry) => entry.bonuses).length)

const hecate = ships.find((ship) => ship.name === 'Hecate')
assert.ok(hecate)
assert.ok(hecate.miscBonuses.some((bonus) => bonus.text.includes('Small Hybrid Turret damage')))
assert.equal(hecate.fitting.cpuOutput, 230)
assert.equal(hecate.fitting.powergridOutput, 54)
assert.equal(hecate.fitting.highSlots, 6)
assert.equal(hecate.attributes['263'], 650)
assert.equal(shipHasCharacteristic(hecate, 'shield-capacity'), true)
assert.equal(shipHasCharacteristic(hecate, 'cpu-output'), true)
assert.ok(hecate.effects.some((effect) => effect.effectId === 6148))

const bonusRecords = buildSdeBonusRecords(ships)
assert.equal(bonusRecords.length, 1025)
const probeRecord = bonusRecords.find((entry) => entry.kind === 'perLevel' && entry.value === 7.5 && entry.unitId === 105 && entry.text === 'bonus to Core and Combat Scanner Probe strength')
assert.ok(probeRecord)
assert.ok(probeRecord.skills.includes('Caldari Frigate'))
assert.ok(probeRecord.ships.includes('Heron'))
assert.ok(bonusRecords.every((entry) => !('category' in entry) && !('whatImproves' in entry)))

console.log('Ship catalog unit tests passed: 430 ships, 17 Ship Tree factions, 52 Ship Tree classes, 1,025 SDE bonus records')
