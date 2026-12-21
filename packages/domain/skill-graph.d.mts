export type SkillPrerequisite = { skillId: number; skillName: string; level: number }
export type SkillGraphSkill = { skillId: number | string; name: string; prerequisites?: SkillPrerequisite[] }
export type SkillGraphNode = {
  skillId: number
  skillName: string
  requiredLevel?: number
  prerequisites: SkillGraphNode[]
  status: 'known' | 'unknown' | 'cycle'
}
export declare function buildSkillPrerequisiteGraph(skillId: number | string, skills: SkillGraphSkill[]): SkillGraphNode
