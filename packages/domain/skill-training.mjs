const MAX_SKILL_LEVEL = 5

/**
 * CCP's official SP curve uses the skill rank and target level. The result is
 * kept as a number so callers can display a rounded estimate without storing a
 * second derived value in the private snapshot.
 */
export function skillPointsForLevel(rank, level) {
  const normalizedRank = Number(rank)
  const normalizedLevel = Number(level)
  if (!Number.isFinite(normalizedRank) || normalizedRank <= 0 || !Number.isInteger(normalizedLevel) || normalizedLevel < 1 || normalizedLevel > MAX_SKILL_LEVEL) return null
  return 250 * normalizedRank * Math.pow(Math.sqrt(32), normalizedLevel - 1)
}

/**
 * Estimate unqueued training from current ESI SP and attributes. This is a
 * baseline estimate, not proof of queue state, clone allowance or completion.
 */
export function estimateSkillTraining({ training, currentSkill, targetLevel, attributes }) {
  const targetSp = skillPointsForLevel(training?.rank, targetLevel)
  const currentSp = Number(currentSkill?.skillPoints)
  const primary = Number(attributes?.[training?.primaryAttribute])
  const secondary = Number(attributes?.[training?.secondaryAttribute])
  if (targetSp == null || !Number.isFinite(currentSp) || !Number.isFinite(primary) || !Number.isFinite(secondary) || primary <= 0 || secondary < 0) return { status: 'unknown' }
  const remainingSp = Math.max(0, targetSp - currentSp)
  if (remainingSp === 0) return { status: 'complete', targetSp, remainingSp, spPerMinute: primary + secondary / 2, minutes: 0 }
  const spPerMinute = primary + secondary / 2
  return { status: 'estimated', targetSp, remainingSp, spPerMinute, minutes: remainingSp / spPerMinute }
}
