import { readFile } from 'node:fs/promises'
import { diffSdeManifests, formatManifestDiff, manifestFromRelease, SDE_MANIFEST_URL } from './manifest-diff.mjs'

const pinned = JSON.parse(await readFile('data/sde/manifest.json', 'utf8'))
const response = await fetch(SDE_MANIFEST_URL, { headers: { accept: 'application/json' } })
if (!response.ok) throw new Error(`SDE update check failed: ${response.status}`)

const candidate = manifestFromRelease(await response.json())
const diff = diffSdeManifests(pinned, candidate)
const jsonOutput = process.argv.includes('--json')
if (jsonOutput) {
  console.log(JSON.stringify(diff, null, 2))
} else {
  console.log(formatManifestDiff(diff))
  if (diff.changed) console.log('Pinned manifest was not changed. Review the diff, run the importer, and validate before release.')
}
if (diff.changed) process.exitCode = 2
