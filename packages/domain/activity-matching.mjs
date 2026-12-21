export function matchesActivity(entry, selectedIds, mode = 'ANY') {
  if (selectedIds.length === 0) return true
  const selected = new Set(selectedIds)
  const entryIds = new Set(entry.activityIds ?? [])
  if (mode === 'ALL') return [...selected].every((id) => entryIds.has(id))
  if (mode === 'ANY') return [...selected].some((id) => entryIds.has(id))
  throw new Error(`Unsupported activity filter mode: ${mode}`)
}

export function eligibilityLabel(value) {
  if (value === true) return 'eligible'
  if (value === false) return 'ineligible'
  return 'unknown'
}
