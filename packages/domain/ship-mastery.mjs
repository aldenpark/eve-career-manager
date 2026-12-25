const certificateGrades = ['basic', 'standard', 'improved', 'advanced', 'elite']

/**
 * Calculate the ISIS mastery numeral from the SDE certificate sets assigned to
 * a ship. This is intentionally separate from direct hull flight skills: EVE
 * mastery includes support certificates and is not a ship prerequisite level.
 */
export function calculateShipMastery(mastery, certificates, skills, skillsAvailable) {
  if (!skillsAvailable || !mastery || !Array.isArray(mastery.levels) || !Array.isArray(certificates)) return undefined

  const skillsById = new Map((skills ?? []).map((skill) => [Number(skill.skillId), skill]))
  const certificatesById = new Map(certificates.map((certificate) => [Number(certificate.certificateId), certificate]))
  let completedLevel = 0

  for (const level of mastery.levels) {
    const grade = certificateGrades[level.level]
    if (!grade || !Array.isArray(level.certificateIds)) continue
    const complete = level.certificateIds.every((certificateId) => {
      const certificate = certificatesById.get(Number(certificateId))
      if (!certificate || !Array.isArray(certificate.skills)) return false
      return certificate.skills.every((requirement) => {
        const current = skillsById.get(Number(requirement.skillId))?.activeLevel
        const required = requirement[grade]
        if (!Number.isInteger(required) || required < 0) return false
        if (required === 0) return true
        return current != null && current >= required
      })
    })
    if (!complete) break
    completedLevel = Math.max(completedLevel, level.level + 1)
  }

  return completedLevel
}
