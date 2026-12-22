const MAX_PLAN_NAME_LENGTH = 80

export function normalizePersonalSkillPlans(value) {
  if (!Array.isArray(value)) return []
  return value.flatMap((plan) => {
    if (!plan || typeof plan !== 'object' || typeof plan.id !== 'string' || typeof plan.name !== 'string') return []
    const name = plan.name.trim().slice(0, MAX_PLAN_NAME_LENGTH)
    if (!name) return []
    const skills = Array.isArray(plan.skills) ? plan.skills.flatMap((skill) => {
      const skillId = Number(skill?.skillId)
      const targetLevel = Number(skill?.targetLevel)
      return Number.isInteger(skillId) && skillId > 0 && Number.isInteger(targetLevel) && targetLevel >= 1 && targetLevel <= 5
        ? [{ skillId, targetLevel }]
        : []
    }) : []
    return [{ id: plan.id, name, createdAt: typeof plan.createdAt === 'string' ? plan.createdAt : null, skills }]
  })
}

export function createPersonalSkillPlan(name, now = new Date().toISOString()) {
  const normalizedName = String(name).trim().slice(0, MAX_PLAN_NAME_LENGTH)
  if (!normalizedName) throw new Error('Personal plan name is required')
  return { id: `personal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: normalizedName, createdAt: now, skills: [] }
}

export function addSkillToPersonalPlan(plan, skillId, targetLevel = 5) {
  const normalizedSkillId = Number(skillId)
  const normalizedTarget = Number(targetLevel)
  if (!Number.isInteger(normalizedSkillId) || normalizedSkillId <= 0) throw new Error('Invalid skill ID')
  if (!Number.isInteger(normalizedTarget) || normalizedTarget < 1 || normalizedTarget > 5) throw new Error('Invalid target level')
  const skills = plan.skills.filter((skill) => skill.skillId !== normalizedSkillId)
  return { ...plan, skills: [...skills, { skillId: normalizedSkillId, targetLevel: normalizedTarget }] }
}

export function removeSkillFromPersonalPlan(plan, skillId) {
  const normalizedSkillId = Number(skillId)
  return { ...plan, skills: plan.skills.filter((skill) => skill.skillId !== normalizedSkillId) }
}

export function personalPlanProgress(plan, characterSkills, skillsAvailable) {
  if (!skillsAvailable) return { completed: null, total: plan.skills.length }
  const levels = new Map(characterSkills.map((skill) => [Number(skill.skillId), skill.trainedLevel]))
  return { completed: plan.skills.filter((skill) => (levels.get(skill.skillId) ?? 0) >= skill.targetLevel).length, total: plan.skills.length }
}
