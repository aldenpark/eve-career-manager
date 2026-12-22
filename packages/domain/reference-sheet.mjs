/**
 * Pure contract helpers for the future private Sheets adapter.
 *
 * These helpers deliberately do not call Google APIs. They make import and
 * export decisions deterministic before Apps Script writes anything to Drive.
 */

export const REFERENCE_SCHEMA_VERSION = 1

/**
 * The public/generated split is part of the contract. Generated tabs may be
 * replaced; editable tabs must be validated and preserve their stable keys.
 */
export const REFERENCE_TAB_SPECS = Object.freeze({
  Careers: { key: 'careerId', generated: false },
  Activities: { key: 'activityId', generated: false },
  ShipGroups: { key: 'groupId', generated: true },
  Ships: { key: 'typeId', generated: true },
  ShipBonuses: { key: 'bonusId', generated: true },
  ShipRequirements: { key: 'requirementId', generated: true },
  ShipActivities: { key: 'shipActivityId', generated: false },
  BonusTaxonomy: { key: 'bonusId', generated: false },
  Modules: { key: 'typeId', generated: true },
  Fittings: { key: 'fitId', generated: false },
  FittingModules: { key: 'fitModuleId', generated: false },
  Skills: { key: 'skillId', generated: true },
  SkillPrerequisites: { key: 'prerequisiteId', generated: true },
  Sources: { key: 'sourceId', generated: false },
  SyncHistory: { key: 'syncId', generated: true },
  Configuration: { key: 'settingId', generated: false },
})

const PRIVATE_FIELD_PATTERN = /(?:access|refresh)?token|clientsecret|password|authorization|jwt|privatekey/i

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value)
}

function canonicalValue(value) {
  if (Array.isArray(value)) return value.map(canonicalValue)
  if (!isRecord(value)) return value
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalValue(value[key])]))
}

/**
 * Validate one tab's row objects without accepting secrets or ambiguous keys.
 * Character exports are intentionally not supported by this public reference
 * contract; private character data needs a separate owner-approved schema.
 */
export function validateReferenceRows(tabName, rows) {
  const spec = REFERENCE_TAB_SPECS[tabName]
  const errors = []
  if (!spec) return { valid: false, errors: [`Unknown reference tab: ${tabName}`] }
  if (!Array.isArray(rows)) return { valid: false, errors: ['Rows must be an array'] }

  const seen = new Set()
  rows.forEach((row, index) => {
    const prefix = `${tabName} row ${index + 1}`
    if (!isRecord(row)) {
      errors.push(`${prefix} must be an object`)
      return
    }

    for (const field of Object.keys(row)) {
      if (PRIVATE_FIELD_PATTERN.test(field)) errors.push(`${prefix} contains a prohibited private field: ${field}`)
    }

    const key = row[spec.key]
    if (typeof key !== 'string' && typeof key !== 'number') {
      errors.push(`${prefix} is missing stable key ${spec.key}`)
    } else if (String(key).trim() === '') {
      errors.push(`${prefix} has an empty stable key ${spec.key}`)
    } else if (seen.has(String(key))) {
      errors.push(`${prefix} duplicates stable key ${spec.key}=${key}`)
    } else {
      seen.add(String(key))
    }

    if (row.sourceUrl !== undefined && !isHttpUrl(row.sourceUrl)) {
      errors.push(`${prefix} sourceUrl must use http or https`)
    }
  })

  return { valid: errors.length === 0, errors }
}

/**
 * Produce a stable, API-independent representation for comparison and
 * idempotency checks. Row order and object-property order do not matter.
 */
export function canonicalReferenceRows(tabName, rows) {
  const result = validateReferenceRows(tabName, rows)
  if (!result.valid) throw new Error(result.errors.join('; '))

  const spec = REFERENCE_TAB_SPECS[tabName]
  return rows
    .map(canonicalValue)
    .sort((left, right) => {
      const leftKey = String(left[spec.key])
      const rightKey = String(right[spec.key])
      return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0
    })
}

/**
 * Equal content produces equal revisions even if a Sheet was reordered. The
 * Apps Script adapter can compare this string and skip an unchanged write.
 */
export function referenceRevision(tabName, rows) {
  return JSON.stringify({ schemaVersion: REFERENCE_SCHEMA_VERSION, tabName, rows: canonicalReferenceRows(tabName, rows) })
}
