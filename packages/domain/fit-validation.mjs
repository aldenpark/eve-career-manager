const resourceDefinitions = [
  { id: 'cpu', capacity: 'cpuOutput', usage: 'cpuUsage' },
  { id: 'powergrid', capacity: 'powergridOutput', usage: 'powergridUsage' },
  { id: 'calibration', capacity: 'calibration', usage: 'calibrationCost' },
]

function finiteValue(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function validateResource(ship, modules, definition) {
  const capacity = finiteValue(ship.fitting?.[definition.capacity])
  const usageValues = modules.map((module) => finiteValue(module.fitting?.[definition.usage]))
  // A missing SDE attribute is not evidence of zero usage. Keep the resource
  // unknown instead of allowing an incomplete fit to appear valid.
  const used = usageValues.every((value) => value != null)
    ? usageValues.reduce((total, value) => total + value, 0)
    : null
  const remaining = capacity != null && used != null ? capacity - used : null
  const status = capacity == null || used == null ? 'unknown' : remaining >= 0 ? 'within' : 'exceeded'
  return { capacity, used, remaining, status }
}

/**
 * Compares selected module resource requirements with a ship's base SDE fit.
 * This deliberately excludes slots, hardpoints, ship restrictions, clone rules
 * and Dogma effects; those require separate, source-validated semantics.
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
  return { status, resources }
}
