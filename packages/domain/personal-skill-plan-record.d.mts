import type { PersonalSkillPlan } from './skill-plans.mjs'

export declare const personalSkillPlanRecordSchemaVersion: 1
export declare const maxPersonalSkillPlanSkills: 200
export declare function buildPersonalSkillPlanRecord(plan: PersonalSkillPlan): {
  schemaVersion: 1
  name: string
  createdAt: string | null
  skills: PersonalSkillPlan['skills']
  source: 'user-entered'
  sourceFormat: 'sde-skill-plan'
}
export declare function normalizePersonalSkillPlanRecord(value: unknown, id: string): PersonalSkillPlan | null
