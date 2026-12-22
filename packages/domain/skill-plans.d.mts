export type PersonalSkillPlanSkill = { skillId: number; targetLevel: number }
export type PersonalSkillPlan = { id: string; name: string; createdAt: string | null; skills: PersonalSkillPlanSkill[] }
export declare function normalizePersonalSkillPlans(value: unknown): PersonalSkillPlan[]
export declare function createPersonalSkillPlan(name: string, now?: string): PersonalSkillPlan
export declare function addSkillToPersonalPlan(plan: PersonalSkillPlan, skillId: number | string, targetLevel?: number | string): PersonalSkillPlan
export declare function removeSkillFromPersonalPlan(plan: PersonalSkillPlan, skillId: number | string): PersonalSkillPlan
export declare function personalPlanProgress(plan: PersonalSkillPlan, characterSkills: Array<{ skillId: number | string; trainedLevel?: number }>, skillsAvailable: boolean): { completed: number | null; total: number }
