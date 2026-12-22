export type CloneSkillCeiling = { skillId: number; maxLevel: number }
export type CloneGrade = { cloneGradeId: number; name: string; skills: CloneSkillCeiling[] }
export type CloneEligibility = { status: 'eligible' | 'ineligible' | 'unknown'; missing: Array<{ skillId: number; level: number }> }
export function evaluateCloneSkillEligibility(prerequisites: Array<{ skillId: number; level: number }>, cloneGrade?: CloneGrade): CloneEligibility
