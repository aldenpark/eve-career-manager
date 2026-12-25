import { mkdir, writeFile } from 'node:fs/promises'

const rootUrl = 'https://sde.evetech.net/tranquility/latest/'
const selectedTables = [
  'categories',
  'groups',
  'types',
  'typeBonus',
  'typeDogma',
  'dogmaAttributes',
  'dogmaEffects',
  'dogmaUnits',
  'factions',
  'metaGroups',
  'shipTreeElements',
  'shipTreeFactions',
  'shipTreeGroups',
  'cloneGrades',
  'skillPlans',
  'masteries',
  'certificates',
]

const response = await fetch(rootUrl, { headers: { accept: 'application/json' } })
if (!response.ok) throw new Error(`SDE manifest request failed: ${response.status}`)

const release = await response.json()
const tables = Object.fromEntries(selectedTables.map((name) => {
  const table = release.tables?.[name]
  if (!table?.jsonl?.url || !table.jsonl.recordSchemaUrl) {
    throw new Error(`SDE manifest missing JSONL metadata for ${name}`)
  }
  return [name, {
    version: table.version,
    jsonlUrl: table.jsonl.url,
    recordSchemaUrl: table.jsonl.recordSchemaUrl,
  }]
}))

const manifest = {
  source: rootUrl,
  release: release.release,
  buildNumber: release.buildNumber,
  releaseDate: release.releaseDate,
  tables,
}

await mkdir('data/sde', { recursive: true })
await writeFile('data/sde/manifest.json', `${JSON.stringify(manifest, null, 2)}\n`)
console.log(`Pinned SDE release ${manifest.release} (build ${manifest.buildNumber})`)
