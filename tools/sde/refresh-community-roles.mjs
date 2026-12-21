import { readFile, writeFile } from 'node:fs/promises'
import { buildCommunityRoleSnapshot, COMMUNITY_ROLE_SOURCE } from './community-ship-roles.mjs'

const catalog = JSON.parse(await readFile('data/generated/ship-catalog.json', 'utf8'))
const response = await fetch(`${COMMUNITY_ROLE_SOURCE.url}?action=raw`, { headers: { accept: 'text/plain' } })
if (!response.ok) throw new Error(`Community role source request failed: ${response.status}`)
const rawWikitext = await response.text()
const retrievedAt = process.env.COMMUNITY_ROLE_RETRIEVED_AT ?? new Date().toISOString().slice(0, 10)
const snapshot = buildCommunityRoleSnapshot(rawWikitext, catalog.ships, retrievedAt)
await writeFile('data/curated/community-ship-roles.json', `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Generated ${snapshot.ships.length} community role records from ${COMMUNITY_ROLE_SOURCE.title}; ${snapshot.unmatchedShipNames.length} source names did not resolve to the current SDE catalog.`)
