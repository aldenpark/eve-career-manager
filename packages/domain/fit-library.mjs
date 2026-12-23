import { normalizeFitSelection } from './fit-workbench.mjs'

const MAX_FIT_NAME_LENGTH = 80

export function normalizeFitLibrary(value) {
  if (!Array.isArray(value)) return []
  return value.flatMap((fit) => {
    if (!fit || typeof fit !== 'object' || typeof fit.id !== 'string' || typeof fit.name !== 'string') return []
    const name = fit.name.trim().slice(0, MAX_FIT_NAME_LENGTH)
    const shipTypeId = Number(fit.shipTypeId)
    if (!name || !Number.isInteger(shipTypeId) || shipTypeId <= 0) return []
    return [{
      id: fit.id,
      name,
      shipTypeId,
      selection: normalizeFitSelection(fit.selection),
      createdAt: typeof fit.createdAt === 'string' ? fit.createdAt : null,
    }]
  })
}

export function upsertSavedFit(fits, fit) {
  const normalized = normalizeFitLibrary([fit])[0]
  if (!normalized) return normalizeFitLibrary(fits)
  return [...normalizeFitLibrary(fits).filter((entry) => entry.id !== normalized.id), normalized]
}

export function removeSavedFit(fits, fitId) {
  return normalizeFitLibrary(fits).filter((fit) => fit.id !== fitId)
}
