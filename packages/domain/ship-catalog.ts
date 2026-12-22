export type ShipBonus = {
  kind: 'fixed' | 'perLevel' | 'capability'
  value?: number
  unitId?: number
  importance?: number
  text: string
  sourceText?: string
}

export type ShipAttributeValues = Record<string, number | undefined>

export type ShipEffect = {
  effectId: number
  isDefault: boolean
}

export type ShipFitting = {
  powergridOutput: number | null
  cpuOutput: number | null
  calibration: number | null
  highSlots: number | null
  mediumSlots: number | null
  lowSlots: number | null
  rigSlots: number | null
  serviceSlots: number | null
  subsystemSlots: number | null
  turretHardpoints: number | null
  launcherHardpoints: number | null
  droneCapacity: number | null
  droneBandwidth: number | null
}

export type CommunityRoleEvidence = {
  role: string
  sourceId: string
  text: string
}

type SkillBonus = { skillId: number; skillName: string; bonuses: ShipBonus[] }

export type ShipRecord = {
  name: string
  faction: string
  group: string
  techLevel: number | null
  factionId: number | null
  groupId: number
  shipTreeGroup: string | null
  shipTreeGroupId: number | null
  metaGroup: string | null
  description: string
  careers: string[]
  roleBonuses: ShipBonus[]
  miscBonuses: ShipBonus[]
  skillBonuses: SkillBonus[]
  attributes: ShipAttributeValues
  effects: ShipEffect[]
  fitting: ShipFitting
  communityRoles: string[]
  communityRoleEvidence: CommunityRoleEvidence[]
}

export type ShipFilters = {
  search?: string
  career?: string
  group?: string
  treeGroup?: string
  tech?: string
  faction?: string
  communityRole?: string
  cloneGrade?: string
  characteristics?: string[]
  characteristicMode?: 'and' | 'or'
  onlyFly?: boolean
}

export type ShipFilterOption = { id: string; name: string }
export type ShipCharacteristicOption = ShipFilterOption & { group: string; count: number }

export type ShipFilterOptions = {
  groups: ShipFilterOption[]
  treeGroups: ShipFilterOption[]
  factions: ShipFilterOption[]
  communityRoles: ShipFilterOption[]
  characteristics: ShipCharacteristicOption[]
}

export type SdeBonusRecord = ShipBonus & { ships: string[]; skills: string[] }

// Keep role, miscellaneous, and skill-dependent records separate in the catalog;
// flattening here is only for the search and encyclopedia views.
export function allShipTraits(ship: ShipRecord): ShipBonus[] {
  return [...ship.roleBonuses, ...ship.miscBonuses, ...ship.skillBonuses.flatMap((entry) => entry.bonuses)]
}

export function buildSdeBonusRecords(catalogShips: ShipRecord[]): SdeBonusRecord[] {
  // The deduplication key uses published SDE fields, so identical displayed text
  // is not merged when its kind, value, or unit differs.
  const records = new Map<string, SdeBonusRecord>()
  const add = (ship: ShipRecord, bonus: ShipBonus, skillName?: string) => {
    const key = JSON.stringify([bonus.kind, bonus.value ?? null, bonus.unitId ?? null, bonus.text])
    const record = records.get(key) ?? { ...bonus, ships: [], skills: [] }
    if (!record.ships.includes(ship.name)) record.ships.push(ship.name)
    if (skillName && !record.skills.includes(skillName)) record.skills.push(skillName)
    records.set(key, record)
  }

  for (const ship of catalogShips) {
    ship.roleBonuses.forEach((bonus) => add(ship, bonus))
    ship.miscBonuses.forEach((bonus) => add(ship, bonus))
    ship.skillBonuses.forEach((skill) => skill.bonuses.forEach((bonus) => add(ship, bonus, skill.skillName)))
  }

  return [...records.values()].sort((left, right) => left.text.localeCompare(right.text) || left.kind.localeCompare(right.kind) || (left.value ?? 0) - (right.value ?? 0))
}

function namedOptions(ships: ShipRecord[], idFor: (ship: ShipRecord) => string, nameFor: (ship: ShipRecord) => string | null): ShipFilterOption[] {
  return [...new Map(ships.map((ship) => [idFor(ship), nameFor(ship)]).filter((entry): entry is [string, string] => Boolean(entry[1]))).entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name))
}

export type ShipCharacteristicSpec = {
  id: string
  group: string
  label: string
  attributeId?: string
  fittingKey?: keyof ShipFitting
}

// Attribute IDs and fitting fields are the pinned SDE's published ship data. The
// groups are UI organization only; they are not EVE classifications or inferred roles.
export const shipCharacteristicSpecs: ShipCharacteristicSpec[] = [
  { id: 'shield-capacity', group: 'Base defense attributes', label: 'Shield Capacity', attributeId: '263' },
  { id: 'armor-hitpoints', group: 'Base defense attributes', label: 'Armor Hitpoints', attributeId: '265' },
  { id: 'structure-hitpoints', group: 'Base defense attributes', label: 'Structure Hitpoints', attributeId: '9' },
  { id: 'maximum-velocity', group: 'Base mobility attributes', label: 'Maximum Velocity', attributeId: '37' },
  { id: 'inertia-modifier', group: 'Base mobility attributes', label: 'Inertia Modifier', attributeId: '70' },
  { id: 'warp-speed', group: 'Base mobility attributes', label: 'Ship Warp Speed', attributeId: '1281' },
  { id: 'signature-radius', group: 'Base targeting attributes', label: 'Signature Radius', attributeId: '552' },
  { id: 'targeting-range', group: 'Base targeting attributes', label: 'Maximum Targeting Range', attributeId: '76' },
  { id: 'cpu-output', group: 'Base fitting projection', label: 'CPU Output', fittingKey: 'cpuOutput' },
  { id: 'powergrid-output', group: 'Base fitting projection', label: 'Powergrid Output', fittingKey: 'powergridOutput' },
  { id: 'calibration', group: 'Base fitting projection', label: 'Calibration', fittingKey: 'calibration' },
  { id: 'high-slots', group: 'Base fitting projection', label: 'High Slots', fittingKey: 'highSlots' },
  { id: 'medium-slots', group: 'Base fitting projection', label: 'Medium Slots', fittingKey: 'mediumSlots' },
  { id: 'low-slots', group: 'Base fitting projection', label: 'Low Slots', fittingKey: 'lowSlots' },
  { id: 'turret-hardpoints', group: 'Base weapon projection', label: 'Turret Hardpoints', fittingKey: 'turretHardpoints' },
  { id: 'launcher-hardpoints', group: 'Base weapon projection', label: 'Launcher Hardpoints', fittingKey: 'launcherHardpoints' },
  { id: 'drone-capacity', group: 'Base weapon projection', label: 'Drone Capacity', fittingKey: 'droneCapacity' },
  { id: 'drone-bandwidth', group: 'Base weapon projection', label: 'Drone Bandwidth', fittingKey: 'droneBandwidth' },
]

export function getShipCharacteristicValue(ship: ShipRecord, characteristicId: string): number | undefined {
  const characteristic = shipCharacteristicSpecs.find((entry) => entry.id === characteristicId)
  if (!characteristic) return undefined
  if (characteristic.attributeId) return ship.attributes[characteristic.attributeId]
  if (characteristic.fittingKey) return ship.fitting[characteristic.fittingKey] ?? undefined
  return undefined
}

export function shipHasCharacteristic(ship: ShipRecord, characteristicId: string): boolean {
  const value = getShipCharacteristicValue(ship, characteristicId)
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function getShipCharacteristicOptions(ships: ShipRecord[]): ShipCharacteristicOption[] {
  return shipCharacteristicSpecs
    .map((characteristic) => ({ ...characteristic, count: ships.filter((ship) => shipHasCharacteristic(ship, characteristic.id)).length }))
    .filter((characteristic) => characteristic.count > 0)
    .map(({ id, group, label, count }) => ({ id, group, name: label, count }))
}

export function getShipFilterOptions(ships: ShipRecord[]): ShipFilterOptions {
  // Every option here is derived from the loaded SDE catalog or explicitly marked
  // community evidence; no hand-written ship list is used to populate filters.
  return {
    groups: namedOptions(ships, (ship) => String(ship.groupId), (ship) => ship.group),
    treeGroups: namedOptions(ships.filter((ship) => ship.shipTreeGroupId != null), (ship) => String(ship.shipTreeGroupId), (ship) => ship.shipTreeGroup),
    factions: namedOptions(ships, (ship) => String(ship.factionId ?? 'unknown'), (ship) => ship.faction),
    communityRoles: [...new Set(ships.flatMap((ship) => ship.communityRoles))].sort((left, right) => left.localeCompare(right)).map((role) => ({ id: role, name: role })),
    characteristics: getShipCharacteristicOptions(ships),
  }
}

export function shipMatchesFilters(ship: ShipRecord, filters: ShipFilters, eligibilityStatus: string = 'unknown', cloneEligibilityStatus: string = 'unknown'): boolean {
  // AND/OR applies to the selected characteristics only. Other filters remain
  // conjunctive so a result always satisfies every selected dimension.
  const search = filters.search?.trim().toLowerCase() ?? ''
  const searchable = [ship.name, ship.faction, ship.group, ship.shipTreeGroup ?? '', ship.metaGroup ?? '', ship.description, ship.communityRoles.join(' '), ship.communityRoleEvidence.map((entry) => entry.text).join(' '), allShipTraits(ship).map((trait) => trait.text).join(' ')].join(' ').toLowerCase()
  if (search && !searchable.includes(search)) return false

  const career = filters.career ?? 'all'
  if (career === 'unclassified' ? ship.careers.length > 0 : career !== 'all' && !ship.careers.includes(career)) return false
  if (filters.group && filters.group !== 'all' && String(ship.groupId) !== filters.group) return false
  if (filters.treeGroup && filters.treeGroup !== 'all' && String(ship.shipTreeGroupId ?? '') !== filters.treeGroup) return false
  if (filters.tech && filters.tech !== 'all' && String(ship.techLevel) !== filters.tech) return false
  if (filters.faction && filters.faction !== 'all' && String(ship.factionId ?? 'unknown') !== filters.faction) return false
  if (filters.communityRole && filters.communityRole !== 'all' && !ship.communityRoles.includes(filters.communityRole)) return false
  if (filters.cloneGrade && filters.cloneGrade !== 'all' && cloneEligibilityStatus !== 'eligible') return false
  const characteristics = filters.characteristics ?? []
  if (characteristics.length > 0) {
    const matches = characteristics.map((characteristic) => shipHasCharacteristic(ship, characteristic))
    if ((filters.characteristicMode ?? 'and') === 'or' ? !matches.some(Boolean) : !matches.every(Boolean)) return false
  }
  if (filters.onlyFly && eligibilityStatus !== 'eligible') return false
  return true
}
