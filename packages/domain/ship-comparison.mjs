/**
 * Keep comparison selection independent from the current browser filter. A
 * user can narrow the catalogue after selecting a hull without losing the
 * comparison context; the UI resolves the retained IDs against the catalogue.
 */
export function toggleShipComparisonSelection(selectedIds, shipId, maxShips = 4) {
  const id = Number(shipId)
  if (!Number.isInteger(id) || id <= 0) return [...selectedIds]
  if (selectedIds.includes(id)) return selectedIds.filter((selectedId) => selectedId !== id)
  if (selectedIds.length >= maxShips) return [...selectedIds]
  return [...selectedIds, id]
}
