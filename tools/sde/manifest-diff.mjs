/**
 * Offline SDE release comparison. The pinned manifest remains untouched; a
 * caller can review this diff before deciding to import a new release.
 */

export const SDE_MANIFEST_URL = 'https://sde.evetech.net/tranquility/latest/'

export const SELECTED_SDE_TABLES = Object.freeze([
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
])

/** Convert the official release response into the small tracked manifest. */
export function manifestFromRelease(release) {
  const tables = Object.fromEntries(SELECTED_SDE_TABLES.map((name) => {
    const table = release?.tables?.[name]
    if (!table?.jsonl?.url || !table.jsonl.recordSchemaUrl) {
      throw new Error(`SDE manifest missing JSONL metadata for ${name}`)
    }
    return [name, {
      version: table.version,
      jsonlUrl: table.jsonl.url,
      recordSchemaUrl: table.jsonl.recordSchemaUrl,
    }]
  }))

  return {
    source: SDE_MANIFEST_URL,
    release: release.release,
    buildNumber: release.buildNumber,
    releaseDate: release.releaseDate,
    tables,
  }
}

function addChange(changes, path, pinned, candidate) {
  if (pinned !== candidate) changes.push({ path, pinned, candidate })
}

/** Return machine-readable changes without mutating either manifest. */
export function diffSdeManifests(pinned, candidate) {
  const changes = []
  addChange(changes, 'release', pinned.release, candidate.release)
  addChange(changes, 'buildNumber', pinned.buildNumber, candidate.buildNumber)
  addChange(changes, 'releaseDate', pinned.releaseDate, candidate.releaseDate)

  const names = new Set([...Object.keys(pinned.tables ?? {}), ...Object.keys(candidate.tables ?? {})])
  for (const name of [...names].sort()) {
    const left = pinned.tables?.[name]
    const right = candidate.tables?.[name]
    if (!left) {
      changes.push({ path: `tables.${name}`, pinned: null, candidate: right })
      continue
    }
    if (!right) {
      changes.push({ path: `tables.${name}`, pinned: left, candidate: null })
      continue
    }
    for (const field of ['version', 'jsonlUrl', 'recordSchemaUrl']) {
      addChange(changes, `tables.${name}.${field}`, left[field], right[field])
    }
  }

  return { changed: changes.length > 0, changes }
}

export function formatManifestDiff(diff) {
  if (!diff.changed) return 'SDE update check: no selected-table changes'
  return [
    `SDE update check: ${diff.changes.length} change(s) detected`,
    ...diff.changes.map(({ path, pinned, candidate }) => `- ${path}: ${JSON.stringify(pinned)} -> ${JSON.stringify(candidate)}`),
  ].join('\n')
}
