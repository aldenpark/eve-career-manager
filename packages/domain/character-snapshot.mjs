const statuses = new Set(['available', 'unavailable', 'error', 'unknown'])

function statusOf(value, field) {
  if (value == null) return 'unknown'
  if (!statuses.has(value)) throw new Error(`Invalid ${field} status`)
  return value
}

export function validateCharacterSnapshot(value) {
  // Status fields preserve the difference between unavailable data and a real
  // empty result; callers must not interpret an unavailable queue as zero items.
  if (!value || typeof value !== 'object') throw new Error('Snapshot must be an object')
  if (!Number.isInteger(value.characterId) || value.characterId <= 0) throw new Error('Invalid character ID')
  if (typeof value.characterName !== 'string' || value.characterName.length === 0) throw new Error('Invalid character name')
  if (!Number.isInteger(value.revision) || value.revision < 1) throw new Error('Invalid snapshot revision')
  if (!Array.isArray(value.skills)) throw new Error('Skills must be an array')
  return {
    characterId: value.characterId,
    characterName: value.characterName,
    revision: value.revision,
    skillsStatus: statusOf(value.skillsStatus, 'skills'),
    queueStatus: statusOf(value.queueStatus, 'queue'),
    attributesStatus: statusOf(value.attributesStatus, 'attributes'),
    skills: value.skills.map((skill) => ({
      skillId: skill.skillId,
      trainedLevel: skill.trainedLevel ?? null,
      activeLevel: skill.activeLevel ?? null,
      skillPoints: skill.skillPoints ?? null,
    })),
    queue: Array.isArray(value.queue) ? value.queue.map((entry) => ({
      queuePosition: entry.queuePosition,
      skillId: entry.skillId,
      finishedLevel: entry.finishedLevel,
      startDate: entry.startDate,
      finishDate: entry.finishDate,
      levelEndSp: entry.levelEndSp,
      levelStartSp: entry.levelStartSp,
      trainingStartSp: entry.trainingStartSp,
    })) : [],
    attributes: value.attributes ? { ...value.attributes } : null,
  }
}
