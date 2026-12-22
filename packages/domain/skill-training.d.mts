export type SkillTraining = { rank: number; primaryAttribute: string | null; secondaryAttribute: string | null }
export type SkillTrainingResult = { status: 'estimated' | 'complete'; targetSp: number; remainingSp: number; spPerMinute: number; minutes: number } | { status: 'unknown' }
export function skillPointsForLevel(rank: number, level: number): number | null
export function estimateSkillTraining(input: { training?: SkillTraining | null; currentSkill?: { skillPoints?: number } | null; targetLevel: number; attributes?: Record<string, number | undefined> | null }): SkillTrainingResult
