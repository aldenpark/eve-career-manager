function normalizedName(value) {
  return value.normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('en-US')
}

function resolveName(name, records) {
  const matches = records.filter((record) => normalizedName(record.name) === normalizedName(name))
  if (matches.length === 1) return { status: 'resolved', typeId: matches[0].typeId, name: matches[0].name, candidates: [] }
  if (matches.length > 1) return { status: 'ambiguous', typeId: null, name, candidates: matches.map((record) => ({ typeId: record.typeId, name: record.name })) }
  return { status: 'unknown', typeId: null, name, candidates: [] }
}

/**
 * Resolves only exact normalized public names. Localization, charges, drones,
 * duplicate quantities and ship/module legality remain explicit follow-up work.
 */
export function resolveEftFit(fit, ships, modules) {
  const hull = fit.hullName == null ? { status: 'unknown', typeId: null, name: null, candidates: [] } : resolveName(fit.hullName, ships)
  const slotEntries = Object.entries(fit.slots).flatMap(([slot, entries]) => entries.map((entry) => ({ slot, entry, resolution: resolveName(entry.name, modules) })))
  const inventory = [...fit.drones, ...fit.cargo, ...fit.unclassifiedItems].map((entry) => ({ entry, resolution: { status: 'unknown', typeId: null, name: entry.name, candidates: [] } }))
  const unresolvedModules = slotEntries.filter(({ resolution }) => resolution.status !== 'resolved').length
  const status = hull.status === 'resolved' && unresolvedModules === 0 ? 'resolved' : 'partial'
  return { status, hull, modules: slotEntries, inventory, unresolvedModules }
}

