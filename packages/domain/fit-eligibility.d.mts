import type { FitModule, FitShipFitting } from './fit-structure.d.mts'

export type FitSkillRequirement = { skillId: number; skillName?: string; level: number }
export type FitCharacterSkill = { skillId: number | string; activeLevel?: number }
export declare function evaluateFitEligibility(input?: {
  shipFitting?: FitShipFitting | null
  modules?: Array<FitModule & { prerequisites?: FitSkillRequirement[] }>
  skills?: FitCharacterSkill[]
  skillsComplete?: boolean
}): {
  status: 'eligible' | 'ineligible' | 'unknown'
  fitStatus: 'valid' | 'invalid' | 'unknown'
  skillStatus: 'eligible' | 'ineligible' | 'unknown'
  requirements: FitSkillRequirement[]
  missingSkills: Array<FitSkillRequirement & { currentLevel: number }>
  failures: string[]
  unknowns: string[]
  structure: {
    status: 'valid' | 'invalid' | 'unknown'
    failures: string[]
    unknowns: string[]
    totals: { cpu: number; powergrid: number; calibration: number }
    slotCounts: { high: number; medium: number; low: number; rig: number }
    hardpoints: { turret: number; launcher: number }
  }
}
