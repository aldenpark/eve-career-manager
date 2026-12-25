import type { CharacterSkillLevel, ShipPrerequisite } from './ship-eligibility.ts'

export type ShipTreeSkillState = 'met' | 'missing' | 'unknown'

export type ShipTreeSkillProgress = ShipPrerequisite & {
  activeLevel?: number
  trainedLevel?: number
  state: ShipTreeSkillState
}

/**
 * Keep Ship Tree rows tied to the SDE prerequisite list. A missing skill entry
 * is zero only when ESI says the character snapshot is complete; unavailable
 * character data remains unknown.
 */
export function shipTreeSkillProgress(
  requirements: ShipPrerequisite[],
  skills: CharacterSkillLevel[] | undefined,
  skillsAvailable: boolean,
): ShipTreeSkillProgress[] {
  const byId = new Map((skills ?? []).map((skill) => [Number(skill.skillId), skill]))
  return requirements.map((requirement) => {
    const skill = byId.get(requirement.skillId)
    const activeLevel = skill ? skill.activeLevel : skillsAvailable ? 0 : undefined
    const trainedLevel = skill ? skill.trainedLevel : skillsAvailable ? 0 : undefined
    return {
      ...requirement,
      activeLevel,
      trainedLevel,
      state: activeLevel == null ? 'unknown' : activeLevel >= requirement.level ? 'met' : 'missing',
    }
  })
}

export function filledSkillBoxes(level?: number): number {
  return level == null ? 0 : Math.max(0, Math.min(5, level))
}

/**
 * Ship Tree group bars are a completed-group indicator, not partial
 * prerequisite progress. The SDE can include hidden gate skills, so callers
 * must pass the complete prerequisite progress list here.
 */
export function shipTreeGroupRequirementsMet(progress: ShipTreeSkillProgress[], skillsAvailable: boolean): boolean {
  return skillsAvailable && progress.length > 0 && progress.every((skill) => skill.state === 'met')
}

/**
 * The higher-level direct requirement is the hull-class skill for published
 * Tech II and advanced hull records; Tech I records fall back to their only
 * direct requirement.
 */
export function primaryHullRequirement(requirements: ShipPrerequisite[]): ShipPrerequisite | undefined {
  return requirements.reduce<ShipPrerequisite | undefined>((current, requirement) => current == null || requirement.level > current.level ? requirement : current, undefined)
}

export function skillLevelLabel(level?: number): string {
  if (level == null || level < 1) return ''
  return ['', 'I', 'II', 'III', 'IV', 'V'][Math.min(5, level)]
}
