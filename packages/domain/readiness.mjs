/**
 * Combine independent readiness evidence without pretending that one source
 * proves another. This is a gate for future ship/fit/activity views, not a
 * Dogma simulator or an Alpha/Omega rules database.
 */
export function evaluateReadiness({ skillEligibility, fitStatus = 'unknown', cloneStatus = 'unknown', activityStatus = 'unknown' }) {
  const blockers = []
  const unknowns = []

  if (skillEligibility?.status === 'ineligible') blockers.push('missing-skills')
  else if (skillEligibility?.status !== 'eligible') unknowns.push('skill-prerequisites-unknown')

  if (fitStatus === 'invalid') blockers.push('fit-structure-invalid')
  else if (fitStatus !== 'valid') unknowns.push('fit-structure-unknown')

  if (cloneStatus === 'restricted') blockers.push('clone-restricted')
  else if (cloneStatus !== 'verified') unknowns.push('clone-policy-unknown')

  if (activityStatus === 'unsupported') unknowns.push('activity-evidence-unsupported')
  else if (activityStatus !== 'verified') unknowns.push('activity-readiness-unknown')

  return {
    status: blockers.length > 0 ? 'blocked' : unknowns.length > 0 ? 'unknown' : 'ready',
    blockers: [...blockers, ...unknowns],
  }
}

/**
 * Estimate only from a caller-provided, explicitly validated SP/minute rate.
 * ESI queue finish timestamps should remain the authoritative current queue
 * ETA; this helper is for future unqueued estimates after source validation.
 */
export function estimateTrainingTime({ currentSp, targetSp, spPerMinute, rateEvidence = 'unknown' }) {
  if (![currentSp, targetSp].every((value) => Number.isFinite(value) && value >= 0)) {
    return { status: 'unknown', reason: 'skill-points-unknown' }
  }
  if (targetSp <= currentSp) return { status: 'complete', remainingSp: 0, minutes: 0 }
  if (rateEvidence !== 'validated' || !Number.isFinite(spPerMinute) || spPerMinute <= 0) {
    return { status: 'unknown', reason: 'training-rate-unvalidated' }
  }
  const remainingSp = targetSp - currentSp
  return { status: 'estimated', remainingSp, minutes: Math.ceil(remainingSp / spPerMinute) }
}
