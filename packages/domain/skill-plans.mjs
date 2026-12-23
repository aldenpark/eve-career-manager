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

/**
 * Add character and queue state to each owner-created plan target. Queue state
 * stays unknown when the optional ESI queue was not available; it must not be
 * presented as "not queued" merely because no queue rows were imported.
 */
export function personalPlanSkillStates(plan, characterSkills, queue, skillsAvailable, queueAvailable) {
  const levels = new Map((skillsAvailable ? characterSkills : []).map((skill) => [Number(skill.skillId), skill.trainedLevel]))
  const queueEntries = new Map((queueAvailable ? queue : []).map((entry) => [Number(entry.skillId), entry]))
  return plan.skills.map((skill) => {
    const currentLevel = skillsAvailable ? levels.get(skill.skillId) ?? 0 : null
    const queueEntry = queueEntries.get(skill.skillId)
    return {
      ...skill,
      currentLevel,
      complete: currentLevel == null ? null : currentLevel >= skill.targetLevel,
      queueStatus: queueAvailable ? (queueEntry ? 'queued' : 'not-queued') : 'unknown',
      queuePosition: queueEntry?.queuePosition ?? null,
      finishDate: queueEntry?.finishDate ?? null,
    }
  })
}

/** Keep plan progress and optional queue state visibly separate. */
export function summarizePersonalPlanStates(states) {
  const normalized = Array.isArray(states) ? states : []
  return {
    total: normalized.length,
    complete: normalized.filter((entry) => entry.complete === true).length,
    incomplete: normalized.filter((entry) => entry.complete === false).length,
    progressUnknown: normalized.filter((entry) => entry.complete == null).length,
    queued: normalized.filter((entry) => entry.queueStatus === 'queued').length,
    notQueued: normalized.filter((entry) => entry.queueStatus === 'not-queued').length,
    queueUnknown: normalized.filter((entry) => entry.queueStatus === 'unknown').length,
  }
}

/**
 * Expand plan targets into a deterministic prerequisite-first order. This is
 * only an SDE requirement preview: without verified attributes and clone rules
 * it must not invent training durations or claim that a queue can be written.
 */
export function expandPersonalSkillPlan(plan, skills) {
  const byId = new Map(skills.map((skill) => [Number(skill.skillId), skill]))
  const targets = new Map()
  const requested = new Set()

  function collect(skillId, targetLevel, path = [], isRequested = false) {
    const id = Number(skillId)
    const level = Number(targetLevel)
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(level) || level < 1 || level > 5) return
    if (isRequested) requested.add(id)
    targets.set(id, Math.max(targets.get(id) ?? 0, level))
    if (path.includes(id)) return
    const skill = byId.get(id)
    if (!skill) return
    for (const prerequisite of skill.prerequisites ?? []) collect(prerequisite.skillId, prerequisite.level, [...path, id])
  }

  // The plan's requested skills are the roots; shared prerequisites merge at
  // their highest required level before the display order is calculated.
  for (const skill of plan.skills) collect(skill.skillId, skill.targetLevel, [], true)

  const orderedIds = []
  const visited = new Set()
  const stack = []
  const cycleIds = new Set()
  function visit(id) {
    if (visited.has(id)) return
    const cycleStart = stack.indexOf(id)
    if (cycleStart >= 0) {
      stack.slice(cycleStart).forEach((cycleId) => cycleIds.add(cycleId))
      return
    }
    stack.push(id)
    for (const prerequisite of byId.get(id)?.prerequisites ?? []) visit(Number(prerequisite.skillId))
    stack.pop()
    visited.add(id)
    orderedIds.push(id)
  }
  for (const id of targets.keys()) visit(id)

  return orderedIds.map((skillId) => {
    const skill = byId.get(skillId)
    return {
      skillId,
      skillName: skill?.name ?? `Unknown skill (${skillId})`,
      targetLevel: targets.get(skillId),
      source: requested.has(skillId) ? 'plan' : 'prerequisite',
      status: !skill ? 'unknown' : cycleIds.has(skillId) ? 'cycle' : 'known',
    }
  })
}
