import { dateValueMillis } from './date-value.mjs'

/**
 * Estimate one personal-plan target without inventing training assumptions.
 * A current ESI queue finish timestamp is authoritative. Unqueued estimates
 * require both target SP and an explicitly validated SP/minute rate.
 */
export function estimateTrainingPlan({
  skillId,
  targetLevel,
  currentLevel,
  currentSkillPoints,
  targetSkillPoints,
  queueEntry,
  queueAvailable = false,
  now = Date.now(),
  spPerMinute,
  rateEvidence = 'unknown',
}) {
  if (Number.isFinite(currentLevel) && Number.isFinite(targetLevel) && currentLevel >= targetLevel) {
    return { status: 'complete', skillId, targetLevel, minutes: 0, reason: null }
  }

  const queueFinish = dateValueMillis(queueEntry?.finishDate)
  if (queueAvailable && Number.isFinite(queueFinish)) {
    return {
      status: 'queued',
      skillId,
      targetLevel,
      minutes: Math.max(0, Math.ceil((queueFinish - now) / 60000)),
      finishDate: queueEntry.finishDate,
      reason: null,
    }
  }

  if (!Number.isFinite(currentSkillPoints) || !Number.isFinite(targetSkillPoints)) {
    return { status: 'unknown', skillId, targetLevel, minutes: null, reason: 'target-skill-points-unknown' }
  }
  if (targetSkillPoints <= currentSkillPoints) {
    return { status: 'complete', skillId, targetLevel, minutes: 0, reason: null }
  }
  if (rateEvidence !== 'validated' || !Number.isFinite(spPerMinute) || spPerMinute <= 0) {
    return { status: 'unknown', skillId, targetLevel, minutes: null, reason: 'training-rate-unvalidated' }
  }

  return {
    status: 'estimated',
    skillId,
    targetLevel,
    minutes: Math.ceil((targetSkillPoints - currentSkillPoints) / spPerMinute),
    reason: null,
  }
}
