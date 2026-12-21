import assert from 'node:assert/strict'
import { buildCommunityRoleSnapshot, COMMUNITY_ROLE_SOURCE } from './community-ship-roles.mjs'

const raw = `{| class="wikitable sortable"
|-
! Ship !! Empire !! Class !! Tank !! DPS !! Drones !! Notes
|-
| [[Heron]] || Caldari || Frigate || Shield || Missiles || 0 || Scan Str
|-
| [[Venture]] || ORE || Frigate || Shield || Hybrid || 10 || Mining & gas yield
|-
| [[Unknown Hull]] || None || Hauler || None || None || 0 ||
|}`
const snapshot = buildCommunityRoleSnapshot(raw, [
  { typeId: 1, name: 'Heron' },
  { typeId: 2, name: 'Venture' },
], '2026-12-20')

assert.equal(snapshot.status, 'community-evidence-snapshot')
assert.equal(snapshot.retrievedAt, '2026-12-20')
assert.equal(snapshot.source.id, COMMUNITY_ROLE_SOURCE.id)
assert.deepEqual(snapshot.ships.map((ship) => ship.name), ['Heron', 'Venture'])
assert.deepEqual(snapshot.ships.find((ship) => ship.name === 'Heron').roles, ['Exploration'])
assert.deepEqual(snapshot.ships.find((ship) => ship.name === 'Venture').roles, ['Mining'])
assert.deepEqual(snapshot.unmatchedShipNames, ['Unknown Hull'])
assert.match(snapshot.ships[0].evidence[0].text, /Scan Str/)

console.log('Community ship-role parser tests passed')
