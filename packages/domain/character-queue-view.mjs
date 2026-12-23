import { calculateQueueSkillProgress } from './character-queue.mjs'
import { dateValueMillis } from './date-value.mjs'

function remainingQueueSkillPoints(progress) {
  const current = Number(progress?.currentSp)
  const start = Number(progress?.levelStartSp)
  const end = Number(progress?.levelEndSp)
  if (![current, start, end].every(Number.isFinite) || end < start) return null
  return Math.max(0, end - Math.max(start, current))
}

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
        remainingSp: remainingQueueSkillPoints(progress),
        finishMillis: Number.isFinite(finishMillis) ? finishMillis : null,
        remainingMillis: Number.isFinite(finishMillis) ? finishMillis - now : null,
      }
    })
}

/** Summarize only values present in the current ESI queue rows. */
export function summarizeCharacterQueueRows(rows) {
  const normalized = Array.isArray(rows) ? [...rows].sort((left, right) => left.queuePosition - right.queuePosition) : []
  const queuedSpValues = normalized.map((row) => Number.isFinite(row?.remainingSp) ? row.remainingSp : null)
  const finishTimes = normalized.map((row) => row?.finishMillis).filter(Number.isFinite)
  return {
    count: normalized.length,
    activeQueuePosition: normalized[0]?.queuePosition ?? null,
    queuedSp: queuedSpValues.every((value) => value != null) ? queuedSpValues.reduce((total, value) => total + value, 0) : null,
    nextFinishMillis: finishTimes.length > 0 ? Math.min(...finishTimes) : null,
    unknownSpRows: queuedSpValues.filter((value) => value == null).length,
    unknownEtaRows: normalized.length - finishTimes.length,
  }
}
