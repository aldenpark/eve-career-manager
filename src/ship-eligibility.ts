export type ShipPrerequisite = { skillId: number; skillName: string; level: number }
export type CharacterSkillLevel = { skillId: number | string; activeLevel?: number; trainedLevel?: number; skillPoints?: number }
export type EligibilityResult = {
  status: 'eligible' | 'ineligible' | 'unknown'
  missing: Array<ShipPrerequisite & { currentLevel: number }>
}

/**
 * Compare the character's active ESI levels with hull prerequisites. Active
 * levels determine whether the hull can be flown now; trained levels belong to
 * progress displays and are intentionally not used for this decision.
 */
export function evaluateShipEligibility(prerequisites: ShipPrerequisite[], skills?: CharacterSkillLevel[], skillsComplete = true): EligibilityResult {
  if (!skills) return { status: 'unknown', missing: [] }
  const activeLevels = new Map(skills.map((skill) => [Number(skill.skillId), skill.activeLevel]))
  if (prerequisites.some((requirement) => activeLevels.get(requirement.skillId) == null && !skillsComplete)) return { status: 'unknown', missing: [] }
  if (prerequisites.some((requirement) => skills.some((skill) => Number(skill.skillId) === requirement.skillId && skill.activeLevel == null))) return { status: 'unknown', missing: [] }
  const missing = prerequisites.filter((requirement) => (activeLevels.get(requirement.skillId) ?? 0) < requirement.level).map((requirement) => ({
    ...requirement,
    currentLevel: activeLevels.get(requirement.skillId) ?? 0,
  }))
  return { status: missing.length === 0 ? 'eligible' : 'ineligible', missing }
}
