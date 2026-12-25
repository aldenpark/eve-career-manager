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

export type MasteryCharacterSkill = { skillId: number | string; activeLevel?: number | null }

export declare function calculateShipMastery(
  mastery: ShipMastery | undefined,
  certificates: MasteryCertificate[] | undefined,
  skills: MasteryCharacterSkill[] | undefined,
  skillsAvailable: boolean,
): number | undefined
