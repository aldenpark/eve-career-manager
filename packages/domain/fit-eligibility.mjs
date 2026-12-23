import { evaluateFitStructure } from './fit-structure.mjs'

function normalizeRequirements(modules) {
  const requirements = new Map()
  for (const module of Array.isArray(modules) ? modules : []) {
    for (const requirement of Array.isArray(module?.prerequisites) ? module.prerequisites : []) {
      const skillId = Number(requirement?.skillId)
      const level = Number(requirement?.level)
      if (!Number.isInteger(skillId) || skillId <= 0 || !Number.isInteger(level) || level < 1 || level > 5) continue
      const current = requirements.get(skillId)
      if (!current || level > current.level) requirements.set(skillId, { ...requirement, skillId, level })
    }
  }
  return [...requirements.values()].sort((left, right) => left.skillId - right.skillId)
}

function evaluateModuleSkills(requirements, skills, skillsComplete) {
  if (requirements.length === 0) return { status: 'eligible', missing: [] }
  if (!Array.isArray(skills)) return { status: 'unknown', missing: [] }
  if (requirements.some((requirement) => skills.some((skill) => Number(skill?.skillId) === requirement.skillId && skill?.activeLevel == null))) {
    return { status: 'unknown', missing: [] }
  }
  if (requirements.some((requirement) => !skills.some((skill) => Number(skill?.skillId) === requirement.skillId)) && !skillsComplete) {
    return { status: 'unknown', missing: [] }
  }
  const activeLevels = new Map(skills.map((skill) => [Number(skill.skillId), skill.activeLevel]))
  const missing = requirements.filter((requirement) => (activeLevels.get(requirement.skillId) ?? 0) < requirement.level).map((requirement) => ({
    ...requirement,
    currentLevel: activeLevels.get(requirement.skillId) ?? 0,
  }))
  return { status: missing.length === 0 ? 'eligible' : 'ineligible', missing }
}

/**
 * Combine structural fit evidence with direct module skill evidence.
 *
 * This intentionally stops at the evidence boundary: it does not infer clone
 * restrictions, ship/module legal restrictions, charges, drones, modes or
 * Dogma effects. Unknown input stays unknown instead of becoming eligible.
 */
export function evaluateFitEligibility({ shipFitting, modules = [], skills, skillsComplete = false } = {}) {
  const structure = evaluateFitStructure(shipFitting, modules)
  const requirements = normalizeRequirements(modules)
  const skillEligibility = evaluateModuleSkills(requirements, skills, skillsComplete)
  const failures = [...structure.failures]
  const unknowns = [...structure.unknowns]

  if (skillEligibility.status === 'ineligible') failures.push('module skill prerequisites are missing')
  if (skillEligibility.status === 'unknown') unknowns.push('module skill prerequisites are unknown')

  return {
    status: failures.length > 0 ? 'ineligible' : unknowns.length > 0 ? 'unknown' : 'eligible',
    fitStatus: structure.status,
    skillStatus: skillEligibility.status,
    requirements,
    missingSkills: skillEligibility.missing,
    failures: [...new Set(failures)],
    unknowns: [...new Set(unknowns)],
    structure,
  }
}
