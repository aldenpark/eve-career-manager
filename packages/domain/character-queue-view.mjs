import { calculateQueueSkillProgress } from './character-queue.mjs'
import { dateValueMillis } from './date-value.mjs'

/**
 * Join the ESI queue entries to the matching skills in the same snapshot.
 * Keeping this transformation pure makes the row-level SP and ETA display
 * testable without authenticating a character or reading Firestore.
 */
export function buildCharacterQueueRows(snapshot, now = Date.now()) {
  const skills = Array.isArray(snapshot?.skills) ? snapshot.skills : []
  const queue = Array.isArray(snapshot?.queue) ? snapshot.queue : []

  return [...queue]
    .sort((left, right) => left.queuePosition - right.queuePosition)
    .map((entry) => {
      const skill = skills.find((candidate) => Number(candidate.skillId) === Number(entry.skillId))
      const progress = calculateQueueSkillProgress(skill?.skillPoints, entry.levelStartSp, entry.levelEndSp)
      const finishMillis = dateValueMillis(entry.finishDate)
      return {
        ...entry,
        skill: skill ?? null,
        progress,
        finishMillis: Number.isFinite(finishMillis) ? finishMillis : null,
        remainingMillis: Number.isFinite(finishMillis) ? finishMillis - now : null,
      }
    })
}
