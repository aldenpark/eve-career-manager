type DateValue = string | { toDate: () => Date }
export declare function buildSkillReadiness(prerequisites: Array<{ skillId: number; skillName: string; level: number; currentLevel?: number }>, skills?: Array<{ skillId: number | string; activeLevel?: number; trainedLevel?: number }>, queue?: Array<{ skillId: number | string; finishDate?: DateValue }>): Array<{
  skillId: number
  skillName: string
  level: number
  currentLevel?: number
  activeLevel?: number
  trainedLevel?: number
  finishDate?: DateValue
}>
