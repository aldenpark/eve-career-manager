export type ShipMastery = {
  typeId: number
  levels: Array<{ level: number; certificateIds: number[] }>
}

export type MasteryCertificate = {
  certificateId: number
  name: string | null
  skills: Array<{
    skillId: number
    skillName: string | null
    basic: number
    standard: number
    improved: number
    advanced: number
    elite: number
  }>
}

export type MasteryCharacterSkill = { skillId: number | string; activeLevel?: number | null; trainedLevel?: number | null }

export type ShipMasterySkillProgress = {
  skillId: number
  skillName: string | null
  requiredLevel: number
  activeLevel?: number | null
  trainedLevel?: number | null
  injected?: boolean
  state: 'met' | 'missing' | 'unknown'
}

export type ShipMasteryCertificateProgress = {
  certificateId: number
  certificateName: string | null
  skills: ShipMasterySkillProgress[]
  state: 'met' | 'missing' | 'unknown'
}

export type ShipMasteryProgress = {
  level: number
  grade: string
  certificates: ShipMasteryCertificateProgress[]
  state: 'met' | 'missing' | 'unknown'
}

export declare function getShipMasteryProgress(
  mastery: ShipMastery | undefined,
  certificates: MasteryCertificate[] | undefined,
  skills: MasteryCharacterSkill[] | undefined,
  skillsAvailable: boolean,
): ShipMasteryProgress[]

export declare function calculateShipMastery(
  mastery: ShipMastery | undefined,
  certificates: MasteryCertificate[] | undefined,
  skills: MasteryCharacterSkill[] | undefined,
  skillsAvailable: boolean,
): number | undefined
