const CLONE_TYPES = new Set(['alpha', 'omega'])
const CLONE_SOURCES = new Set(['official', 'owner-declared'])
const ACTIVITY_SOURCES = new Set(['official', 'curated'])

function normalizeIdList(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.map((entry) => String(entry).trim()).filter(Boolean))]
}

/** Normalize explicit clone evidence without embedding changing game policy. */
export function normalizeCloneEvidence({ accountType, source = 'unknown' } = {}) {
  const normalizedType = CLONE_TYPES.has(accountType) ? accountType : 'unknown'
  if (normalizedType === 'unknown') return { status: 'unknown', accountType: normalizedType, source: 'unknown', reason: 'clone-type-unknown' }
  if (source === 'official') return { status: 'verified', accountType: normalizedType, source, reason: null }
  if (source === 'owner-declared') return { status: 'declared', accountType: normalizedType, source, reason: 'owner-declared' }
  if (!CLONE_SOURCES.has(source)) return { status: 'unknown', accountType: normalizedType, source: 'unknown', reason: 'clone-source-unverified' }
  return { status: 'unknown', accountType: normalizedType, source: 'unknown', reason: 'clone-source-unverified' }
}

/** Evaluate activity source coverage without claiming a ship or character is fit. */
export function evaluateActivityEvidence({ selectedActivityIds, supportedActivityIds, source = 'unknown' } = {}) {
  const selected = normalizeIdList(selectedActivityIds)
  const supported = new Set(normalizeIdList(supportedActivityIds))
  if (selected.length === 0) return { status: 'unknown', selectedActivityIds: [], missingActivityIds: [], reason: 'activity-not-selected' }
  if (!ACTIVITY_SOURCES.has(source)) return { status: 'unknown', selectedActivityIds: selected, missingActivityIds: selected, reason: 'activity-source-unverified' }
  const missing = selected.filter((activityId) => !supported.has(activityId))
  if (missing.length > 0) return { status: 'unsupported', selectedActivityIds: selected, missingActivityIds: missing, reason: 'activity-evidence-missing' }
  return { status: 'verified', selectedActivityIds: selected, missingActivityIds: [], reason: null }
}
