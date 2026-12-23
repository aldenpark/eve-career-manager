/**
 * Keep browser-local fit selections deterministic and separate from the
 * published SDE records. A selection contains only public module IDs and
 * quantities; character data is supplied later to the eligibility evaluator.
 */
export function normalizeFitSelection(value) {
  if (!Array.isArray(value)) return []
  const quantities = new Map()
  for (const entry of value) {
    const typeId = Number(entry?.typeId)
    const quantity = Number(entry?.quantity)
    if (!Number.isInteger(typeId) || typeId <= 0 || !Number.isInteger(quantity) || quantity <= 0) continue
    quantities.set(typeId, (quantities.get(typeId) ?? 0) + quantity)
  }
  return [...quantities.entries()]
    .map(([typeId, quantity]) => ({ typeId, quantity }))
    .sort((left, right) => left.typeId - right.typeId)
}

export function updateFitSelection(selection, typeId, quantityDelta) {
  const normalizedId = Number(typeId)
  const delta = Number(quantityDelta)
  if (!Number.isInteger(normalizedId) || normalizedId <= 0 || !Number.isInteger(delta) || delta === 0) {
    return normalizeFitSelection(selection)
  }
  const next = normalizeFitSelection(selection)
  const current = next.find((entry) => entry.typeId === normalizedId)?.quantity ?? 0
  const quantity = current + delta
  return normalizeFitSelection([
    ...next.filter((entry) => entry.typeId !== normalizedId),
    ...(quantity > 0 ? [{ typeId: normalizedId, quantity }] : []),
  ])
}

export function resolveFitModules(modules, selection) {
  const byId = new Map((Array.isArray(modules) ? modules : []).map((module) => [Number(module?.typeId), module]))
  return normalizeFitSelection(selection).flatMap(({ typeId, quantity }) => {
    const module = byId.get(typeId)
    return module ? [{ ...module, quantity }] : []
  })
}
