import { readFile } from 'node:fs/promises'

const manifest = JSON.parse(await readFile('data/sde/manifest.json', 'utf8'))
const releaseUrl = `https://sde.evetech.net/tranquility/${manifest.release}/`
const response = await fetch(releaseUrl, { headers: { accept: 'application/json' } })
if (!response.ok) throw new Error(`Pinned SDE request failed: ${response.status}`)
const current = await response.json()

if (current.release !== manifest.release || current.buildNumber !== manifest.buildNumber) {
  throw new Error('Pinned SDE release metadata changed')
}

for (const [name, expected] of Object.entries(manifest.tables)) {
  const actual = current.tables?.[name]
  if (!actual || actual.version !== expected.version || actual.jsonl?.url !== expected.jsonlUrl) {
    throw new Error(`Pinned SDE table metadata changed: ${name}`)
  }
}

console.log(`Validated pinned SDE release ${manifest.release}`)
