export function buildSkillReadiness(prerequisites, skills = [], queue = []) {
  // Preserve both active and trained levels: current eligibility uses active,
  // while the UI uses trained level and queue finish dates for progress.
  return prerequisites.map((requirement) => {
    const skill = skills.find((entry) => Number(entry.skillId) === requirement.skillId)
    const queued = queue.find((entry) => Number(entry.skillId) === requirement.skillId)
    return {
      ...requirement,
      activeLevel: skill?.activeLevel,
      trainedLevel: skill?.trainedLevel,
      finishDate: queued?.finishDate,
    }
  })
}
