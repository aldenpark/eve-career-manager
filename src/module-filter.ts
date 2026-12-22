import { evaluateShipEligibility, type CharacterSkillLevel, type ShipPrerequisite } from './ship-eligibility.ts'
import { evaluateCloneSkillEligibility, type CloneGrade } from '../packages/domain/clone-eligibility.mjs'

export type ModuleFilterRecord = {
  name: string
  description: string
  group: string
  groupId: number
  techLevel: number | null
  metaGroup: string | null
  prerequisites: ShipPrerequisite[]
}

export type ModuleFilterOptions = {
  search?: string
  group?: string
  tech?: string
  meta?: string
  cloneGrade?: CloneGrade
  onlyUsable?: boolean
}

/**
 * Apply only public catalogue filters here. Character data is used solely by
 * the opt-in usability filter and is never part of the public URL state.
 */
export function filterModules<T extends ModuleFilterRecord>(
  modules: T[],
  options: ModuleFilterOptions = {},
  skills?: CharacterSkillLevel[],
  skillsComplete = true,
): T[] {
  const normalizedSearch = options.search?.trim().toLowerCase() ?? ''
  return modules.filter((module) => {
    if (normalizedSearch && ![module.name, module.group, module.description].join(' ').toLowerCase().includes(normalizedSearch)) return false
    if (options.group && options.group !== 'all' && String(module.groupId) !== options.group) return false
    if (options.tech && options.tech !== 'all' && String(module.techLevel) !== options.tech) return false
    if (options.meta && options.meta !== 'all' && module.metaGroup !== options.meta) return false
    if (options.cloneGrade && evaluateCloneSkillEligibility(module.prerequisites, options.cloneGrade).status !== 'eligible') return false
    if (options.onlyUsable && evaluateShipEligibility(module.prerequisites, skills, skillsComplete).status !== 'eligible') return false
    return true
  })
}
