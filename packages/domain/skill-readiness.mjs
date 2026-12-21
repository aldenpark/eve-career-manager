export function buildSkillReadiness(prerequisites, skills = [], queue = []) {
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
