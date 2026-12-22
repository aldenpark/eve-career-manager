import type { SkillTraining } from './skill-training.mjs'

export type PersonalSkillPlanSkill = { skillId: number; targetLevel: number }
export type PersonalSkillPlan = { id: string; name: string; createdAt: string | null; skills: PersonalSkillPlanSkill[] }
export declare function normalizePersonalSkillPlans(value: unknown): PersonalSkillPlan[]
export declare function createPersonalSkillPlan(name: string, now?: string): PersonalSkillPlan
export declare function addSkillToPersonalPlan(plan: PersonalSkillPlan, skillId: number | string, targetLevel?: number | string): PersonalSkillPlan
export declare function removeSkillFromPersonalPlan(plan: PersonalSkillPlan, skillId: number | string): PersonalSkillPlan
export declare function personalPlanProgress(plan: PersonalSkillPlan, characterSkills: Array<{ skillId: number | string; trainedLevel?: number }>, skillsAvailable: boolean): { completed: number | null; total: number }
export type PersonalSkillPlanEstimate = { status: 'estimated'; minutes: number } | { status: 'complete'; minutes: 0 } | { status: 'unknown' }
export declare function estimatePersonalSkillPlan(entries: ExpandedPersonalSkillTarget[], skills: Array<{ skillId: number | string; training?: SkillTraining | null }>, characterSkills: Array<{ skillId: number | string; skillPoints?: number }>, attributes: Record<string, number | undefined> | undefined, skillsAvailable: boolean, attributesAvailable: boolean): PersonalSkillPlanEstimate
export type ExpandedPersonalSkillTarget = { skillId: number; skillName: string; targetLevel: number; source: 'plan' | 'prerequisite'; status: 'known' | 'unknown' | 'cycle' }
export declare function expandPersonalSkillPlan(plan: PersonalSkillPlan, skills: Array<{ skillId: number | string; name: string; prerequisites?: Array<{ skillId: number | string; level: number }> }>): ExpandedPersonalSkillTarget[]
