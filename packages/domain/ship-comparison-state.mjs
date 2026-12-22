export const maxComparisonShips = 4

/**
 * Comparison links contain public SDE type IDs only. Character snapshots,
 * selected character IDs and credentials remain in the authenticated app state.
 */
export function parseShipComparisonState(search = '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search)
  const ids = (params.get('compare') ?? '').split(',').map((entry) => Number(entry.trim())).filter((id) => Number.isInteger(id) && id > 0)
  return [...new Set(ids)].slice(0, maxComparisonShips)
}

export function serializeShipComparisonState(selectedIds) {
  const params = new URLSearchParams()
  const ids = selectedIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)
  const uniqueIds = [...new Set(ids)].slice(0, maxComparisonShips)
  if (uniqueIds.length > 0) params.set('compare', uniqueIds.join(','))
  return params
}
