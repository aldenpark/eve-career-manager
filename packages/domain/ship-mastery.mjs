const certificateGrades = ['basic', 'standard', 'improved', 'advanced', 'elite']

function skillProgress(requirement, skill, skillsAvailable) {
  const requiredLevel = requirement[requirement.grade]
  const injected = skillsAvailable ? Boolean(skill) : undefined
  const activeLevel = skill?.activeLevel
  const trainedLevel = skill?.trainedLevel
  const state = !skillsAvailable
    ? 'unknown'
    : requiredLevel === 0 || (activeLevel != null && activeLevel >= requiredLevel)
      ? 'met'
      : 'missing'
  return { skillId: requirement.skillId, skillName: requirement.skillName, requiredLevel, activeLevel, trainedLevel, injected, state }
}

/**
 * Expand the official mastery certificate sets into the evidence shown by the
 * ship detail view. Mastery levels are independent certificate-grade checks;
 * the client does not require the lower numeral to be complete first.
 */
export function getShipMasteryProgress(mastery, certificates, skills, skillsAvailable) {
  if (!mastery || !Array.isArray(mastery.levels) || !Array.isArray(certificates)) return []

  const skillsById = new Map((skills ?? []).map((skill) => [Number(skill.skillId), skill]))
  const certificatesById = new Map(certificates.map((certificate) => [Number(certificate.certificateId), certificate]))

  return mastery.levels.map((level) => {
    const grade = certificateGrades[level.level]
    const certificateProgress = grade && Array.isArray(level.certificateIds)
      ? level.certificateIds.map((certificateId) => {
        const certificate = certificatesById.get(Number(certificateId))
        if (!certificate || !Array.isArray(certificate.skills)) {
          return { certificateId: Number(certificateId), certificateName: certificate?.name ?? null, skills: [], state: 'unknown' }
        }
        const skillsProgress = certificate.skills.map((requirement) => skillProgress({ ...requirement, grade }, skillsById.get(Number(requirement.skillId)), skillsAvailable))
        return {
          certificateId: Number(certificateId),
          certificateName: certificate.name,
          skills: skillsProgress,
          state: skillsProgress.every((skill) => skill.state === 'met') ? 'met' : skillsProgress.some((skill) => skill.state === 'unknown') ? 'unknown' : 'missing',
        }
      })
      : []
    return {
      level: level.level + 1,
      grade: grade ?? 'unknown',
      certificates: certificateProgress,
      state: certificateProgress.length === 0 ? 'unknown' : certificateProgress.every((certificate) => certificate.state === 'met') ? 'met' : certificateProgress.some((certificate) => certificate.state === 'unknown') ? 'unknown' : 'missing',
    }
  })
}

/**
 * Calculate the ISIS mastery numeral from the SDE certificate sets assigned to
 * a ship. This is intentionally separate from direct hull flight skills: EVE
 * mastery includes support certificates and is not a ship prerequisite level.
 * Each mastery grade is evaluated independently; a lower incomplete grade does
 * not prevent a higher complete grade from being displayed by the client.
 */
export function calculateShipMastery(mastery, certificates, skills, skillsAvailable) {
  if (!skillsAvailable || !mastery || !Array.isArray(mastery.levels) || !Array.isArray(certificates)) return undefined
  let completedLevel = 0

  for (const level of getShipMasteryProgress(mastery, certificates, skills, true)) {
    if (level.state === 'met') completedLevel = Math.max(completedLevel, level.level)
  }

  return completedLevel
}
