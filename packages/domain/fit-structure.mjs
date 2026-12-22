const SLOT_EFFECTS = Object.freeze({
  11: 'low',
  12: 'high',
  13: 'medium',
  2663: 'rig',
})

const SLOT_CAPACITY_FIELDS = Object.freeze({
  high: 'highSlots',
  medium: 'mediumSlots',
  low: 'lowSlots',
  rig: 'rigSlots',
})

/** Map the SDE power/rig effect to the module's fitting slot when published. */
export function moduleSlotType(effects) {
  if (!Array.isArray(effects)) return null
  return effects.map((effect) => SLOT_EFFECTS[Number(effect?.effectId)]).find(Boolean) ?? null
}

/**
 * Validate only explicit fit structure and resource totals. Missing SDE fields
 * stay unknown; this function does not simulate Dogma, charges, bonuses, or
 * ship-specific module restrictions.
 */
export function evaluateFitStructure(shipFitting, modules) {
  const failures = []
  const unknowns = []
  const totals = { cpu: 0, powergrid: 0, calibration: 0 }
  const slotCounts = { high: 0, medium: 0, low: 0, rig: 0 }
  const hardpoints = { turret: 0, launcher: 0 }

  for (const entry of Array.isArray(modules) ? modules : []) {
    const quantity = Number.isInteger(entry?.quantity) && entry.quantity > 0 ? entry.quantity : 1
    const slot = entry?.slotType ?? moduleSlotType(entry?.effects)
    if (slot && slotCounts[slot] != null) slotCounts[slot] += quantity
    else unknowns.push(`${entry?.name ?? 'Unnamed module'} slot`)

    for (const [key, label] of [['cpuUsage', 'CPU'], ['powergridUsage', 'powergrid'], ['calibrationCost', 'calibration']]) {
      const value = entry?.fitting?.[key]
      if (Number.isFinite(value) && value >= 0) totals[{ cpuUsage: 'cpu', powergridUsage: 'powergrid', calibrationCost: 'calibration' }[key]] += value * quantity
      else unknowns.push(`${entry?.name ?? 'Unnamed module'} ${label}`)
    }

    if (entry?.hardpointType === 'turret' || entry?.hardpointType === 'launcher') hardpoints[entry.hardpointType] += quantity
  }

  for (const [slot, field] of Object.entries(SLOT_CAPACITY_FIELDS)) {
    const capacity = shipFitting?.[field]
    if (!Number.isFinite(capacity)) unknowns.push(`${slot} slot capacity`)
    else if (slotCounts[slot] > capacity) failures.push(`${slot} slots exceed ship capacity (${slotCounts[slot]}/${capacity})`)
  }
  for (const [key, field, label] of [['cpu', 'cpuOutput', 'CPU'], ['powergrid', 'powergridOutput', 'powergrid'], ['calibration', 'calibration', 'calibration']]) {
    const capacity = shipFitting?.[field]
    if (!Number.isFinite(capacity)) unknowns.push(`${label} capacity`)
    else if (totals[key] > capacity) failures.push(`${label} exceeds ship capacity (${totals[key]}/${capacity})`)
  }
  if (hardpoints.turret > 0) {
    if (!Number.isFinite(shipFitting?.turretHardpoints)) unknowns.push('turret hardpoints')
    else if (hardpoints.turret > shipFitting.turretHardpoints) failures.push(`turret hardpoints exceed ship capacity (${hardpoints.turret}/${shipFitting.turretHardpoints})`)
  }
  if (hardpoints.launcher > 0) {
    if (!Number.isFinite(shipFitting?.launcherHardpoints)) unknowns.push('launcher hardpoints')
    else if (hardpoints.launcher > shipFitting.launcherHardpoints) failures.push(`launcher hardpoints exceed ship capacity (${hardpoints.launcher}/${shipFitting.launcherHardpoints})`)
  }

  return {
    status: failures.length > 0 ? 'invalid' : unknowns.length > 0 ? 'unknown' : 'valid',
    failures,
    unknowns: [...new Set(unknowns)],
    totals,
    slotCounts,
    hardpoints,
  }
}
