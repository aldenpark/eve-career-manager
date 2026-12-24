import assert from 'node:assert/strict'
import { getShipTreeLayout, layoutGroupIds } from './ship-tree-layout.mjs'

const factions = [500001, 500002, 500003, 500004, 500006, 500010, 500011, 500012, 500014, 500016, 500017, 500018, 500019, 500020, 500026, 500027, 500029]

for (const factionId of factions) {
  const layout = getShipTreeLayout(factionId)
  assert.ok(layout.nodes.length > 0, `${factionId} must have layout nodes`)
  assert.equal(layout.edges.length, layout.nodes.length, `${factionId} must have one edge per node`)
  assert.ok(layout.nodes.some((node) => node.groupId != null), `${factionId} must expose a ship group`)
}

assert.deepEqual(getShipTreeLayout(500001), getShipTreeLayout(500004), 'empire factions share the ISIS layout')
assert.ok(layoutGroupIds(getShipTreeLayout(500001)).has(8), 'empire layout includes the frigate group')
assert.ok(layoutGroupIds(getShipTreeLayout(500014)).has(43), 'ORE layout includes the exhumer group')
assert.ok(getShipTreeLayout(500010).nodes.some((node) => node.factionId === 500001), 'pirate layout includes its Caldari prerequisite link')
