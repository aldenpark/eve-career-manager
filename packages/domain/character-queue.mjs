export function calculateQueueSkillProgress(currentSp, levelStartSp, levelEndSp) {
  if (![currentSp, levelStartSp, levelEndSp].every(Number.isInteger) || levelEndSp <= levelStartSp) return null
  const percent = Math.max(0, Math.min(100, ((currentSp - levelStartSp) / (levelEndSp - levelStartSp)) * 100))
  return { currentSp, levelStartSp, levelEndSp, percent }
}
