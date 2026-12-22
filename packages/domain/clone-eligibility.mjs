/**
 * Compare item skill prerequisites with one published SDE clone-grade ceiling.
 * An omitted grade is intentionally unknown: the ESI skills endpoint does not
 * identify the character's Alpha/Omega account state for this calculation.
 */
export function evaluateCloneSkillEligibility(prerequisites, cloneGrade) {
  if (!cloneGrade) return { status: 'unknown', missing: [] }
  const maximums = new Map((cloneGrade.skills ?? []).map((skill) => [Number(skill.skillId), Number(skill.maxLevel)]))
  const missing = prerequisites.filter((requirement) => (maximums.get(Number(requirement.skillId)) ?? 0) < Number(requirement.level))
  return { status: missing.length === 0 ? 'eligible' : 'ineligible', missing }
}
