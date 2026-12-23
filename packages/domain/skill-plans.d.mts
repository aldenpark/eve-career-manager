import type { DateValue } from './date-value.d.mts'

export type PersonalSkillPlanSkill = { skillId: number; targetLevel: number }
export type PersonalSkillPlan = { id: string; name: string; createdAt: string | null; skills: PersonalSkillPlanSkill[] }
export declare function normalizePersonalSkillPlans(value: unknown): PersonalSkillPlan[]
export declare function createPersonalSkillPlan(name: string, now?: string): PersonalSkillPlan
export declare function addSkillToPersonalPlan(plan: PersonalSkillPlan, skillId: number | string, targetLevel?: number | string): PersonalSkillPlan
export declare function removeSkillFromPersonalPlan(plan: PersonalSkillPlan, skillId: number | string): PersonalSkillPlan
export declare function personalPlanProgress(plan: PersonalSkillPlan, characterSkills: Array<{ skillId: number | string; trainedLevel?: number }>, skillsAvailable: boolean): { completed: number | null; total: number }
export type PersonalPlanSkillState = PersonalSkillPlanSkill & { currentLevel: number | null; complete: boolean | null; queueStatus: 'queued' | 'not-queued' | 'unknown'; queuePosition: number | null; finishDate: DateValue | null }
export declare function personalPlanSkillStates(plan: PersonalSkillPlan, characterSkills: Array<{ skillId: number | string; trainedLevel?: number }>, queue: Array<{ skillId: number | string; queuePosition: number; finishDate?: DateValue | null }>, skillsAvailable: boolean, queueAvailable: boolean): PersonalPlanSkillState[]
export declare function summarizePersonalPlanStates(states: PersonalPlanSkillState[]): {
  total: number
  complete: number
  incomplete: number
  progressUnknown: number
  queued: number
  notQueued: number
  queueUnknown: number
}
export type ExpandedPersonalSkillTarget = { skillId: number; skillName: string; targetLevel: number; source: 'plan' | 'prerequisite'; status: 'known' | 'unknown' | 'cycle' }
export declare function expandPersonalSkillPlan(plan: PersonalSkillPlan, skills: Array<{ skillId: number | string; name: string; prerequisites?: Array<{ skillId: number | string; level: number }> }>): ExpandedPersonalSkillTarget[]
