import { normalizePersonalSkillPlans } from './skill-plans.mjs'

export const personalSkillPlanRecordSchemaVersion = 1
export const maxPersonalSkillPlanSkills = 200

/**
 * Builds the allowlisted Firestore payload for a user-entered plan. The
 * document keeps public SDE skill IDs and target levels only; character data,
 * queue state and credentials stay outside the plan record.
 */
export function buildPersonalSkillPlanRecord(plan) {
  const normalized = normalizePersonalSkillPlans([plan])
  const value = normalized[0]
  if (!value || value.skills.length > maxPersonalSkillPlanSkills) throw new Error('Invalid personal skill plan')
  return {
    schemaVersion: personalSkillPlanRecordSchemaVersion,
    name: value.name,
    createdAt: value.createdAt,
    skills: value.skills,
    source: 'user-entered',
    sourceFormat: 'sde-skill-plan',
  }
}

export function normalizePersonalSkillPlanRecord(value, id) {
  if (!value || value.schemaVersion !== personalSkillPlanRecordSchemaVersion || value.source !== 'user-entered' || value.sourceFormat !== 'sde-skill-plan' || typeof id !== 'string' || !id) return null
  try {
    const plan = normalizePersonalSkillPlans([{ ...value, id }])[0]
    return plan && plan.skills.length <= maxPersonalSkillPlanSkills ? plan : null
  } catch {
    return null
  }
}
