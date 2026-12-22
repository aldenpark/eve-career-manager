const resourceDefinitions = [
  { id: 'cpu', capacity: 'cpuOutput', usage: 'cpuUsage' },
  { id: 'powergrid', capacity: 'powergridOutput', usage: 'powergridUsage' },
  { id: 'calibration', capacity: 'calibration', usage: 'calibrationCost' },
]

const slotDefinitions = [
  { id: 'high', capacity: 'highSlots' },
  { id: 'medium', capacity: 'mediumSlots' },
  { id: 'low', capacity: 'lowSlots' },
  { id: 'rig', capacity: 'rigSlots' },
  { id: 'service', capacity: 'serviceSlots' },
  { id: 'subsystem', capacity: 'subsystemSlots' },
]

function finiteValue(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function moduleQuantity(module) {
  if (module.quantity == null) return 1
  return Number.isInteger(module.quantity) && module.quantity > 0 ? module.quantity : null
}

function validateResource(ship, modules, definition) {
  const capacity = finiteValue(ship.fitting?.[definition.capacity])
  const usageValues = modules.map((module) => {
    const quantity = moduleQuantity(module)
    const usage = finiteValue(module.fitting?.[definition.usage])
    return quantity == null || usage == null ? null : usage * quantity
  })
  // A missing SDE attribute is not evidence of zero usage. Keep the resource
  // unknown instead of allowing an incomplete fit to appear valid.
  const used = usageValues.every((value) => value != null)
    ? usageValues.reduce((total, value) => total + value, 0)
    : null
  const remaining = capacity != null && used != null ? capacity - used : null
  const status = capacity == null || used == null ? 'unknown' : remaining >= 0 ? 'within' : 'exceeded'
  return { capacity, used, remaining, status }
}

function validateCount(capacity, used) {
  const normalizedCapacity = finiteValue(capacity)
  if (used == null) return { capacity: normalizedCapacity, used: null, remaining: null, status: 'unknown' }
  if (used === 0) return { capacity: normalizedCapacity, used, remaining: normalizedCapacity, status: 'within' }
  const remaining = normalizedCapacity == null ? null : normalizedCapacity - used
  return { capacity: normalizedCapacity, used, remaining, status: normalizedCapacity == null ? 'unknown' : remaining >= 0 ? 'within' : 'exceeded' }
}

function validateFitStructure(ship, modules) {
  const unknownModules = modules.filter((module) => !slotDefinitions.some((definition) => definition.id === module.slot) || typeof module.requiresTurretHardpoint !== 'boolean' || typeof module.requiresLauncherHardpoint !== 'boolean' || moduleQuantity(module) == null).length
  const moduleCount = (predicate) => {
    let total = 0
    for (const module of modules) {
      if (!predicate(module)) continue
      const quantity = moduleQuantity(module)
      if (quantity == null) return null
      total += quantity
    }
    return total
  }
  const slots = Object.fromEntries(slotDefinitions.map((definition) => [definition.id, validateCount(ship.fitting?.[definition.capacity], moduleCount((module) => module.slot === definition.id))]))
  const turret = validateCount(ship.fitting?.turretHardpoints, moduleCount((module) => module.requiresTurretHardpoint === true))
  const launcher = validateCount(ship.fitting?.launcherHardpoints, moduleCount((module) => module.requiresLauncherHardpoint === true))
  const checks = [...Object.values(slots), turret, launcher]
  const status = checks.some((check) => check.status === 'exceeded')
    ? 'exceeded'
    : unknownModules > 0 || checks.some((check) => check.status === 'unknown')
      ? 'unknown'
      : 'within-limits'
  return { status, slots, hardpoints: { turret, launcher }, unknownModules }
}

/**
 * Compares selected module resource requirements with a ship's base SDE fit.
 * Slot and hardpoint counts are checked from the separate `structure` result.
 * Ship restrictions, clone rules and Dogma effects remain outside this helper.
 */
export function validateFitResources(ship, modules) {
  const resources = Object.fromEntries(resourceDefinitions.map((definition) => [
    definition.id,
    validateResource(ship, modules, definition),
  ]))
  const statuses = Object.values(resources).map((resource) => resource.status)
  const status = statuses.includes('exceeded')
    ? 'exceeded'
    : statuses.includes('unknown')
      ? 'unknown'
      : 'within-limits'
  const structure = validateFitStructure(ship, modules)
  const combinedStatus = status === 'exceeded' || structure.status === 'exceeded'
    ? 'exceeded'
    : status === 'unknown' || structure.status === 'unknown'
      ? 'unknown'
      : 'within-limits'
  return { status: combinedStatus, resources, structure }
}
