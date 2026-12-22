import { readFile } from 'node:fs/promises'
import { diffSdeManifests, formatManifestDiff, manifestFromRelease, SDE_MANIFEST_URL } from './manifest-diff.mjs'

const pinned = JSON.parse(await readFile('data/sde/manifest.json', 'utf8'))
const response = await fetch(SDE_MANIFEST_URL, { headers: { accept: 'application/json' } })
if (!response.ok) throw new Error(`SDE update check failed: ${response.status}`)

const candidate = manifestFromRelease(await response.json())
const diff = diffSdeManifests(pinned, candidate)
console.log(process.argv.includes('--json') ? JSON.stringify(diff, null, 2) : formatManifestDiff(diff))
if (diff.changed) {
  console.log('Pinned manifest was not changed. Review the diff, run the importer, and validate before release.')
  process.exitCode = 2
}
