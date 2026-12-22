import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { normalizeBonus, normalizeDogmaAttribute, normalizeDogmaAttributeDefinition, normalizeDogmaEffect, normalizeDogmaEffectDefinition, normalizeShipTreeFaction, normalizeSkill } from './normalize.mjs'

const manifestPath = 'data/sde/manifest.json'
const outputPath = 'data/generated/ship-catalog.json'
const moduleOutputPath = 'data/generated/module-catalog.json'
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))

const requiredTables = [
  'categories',
  'groups',
  'types',
  'typeBonus',
  'typeDogma',
  'dogmaAttributes',
  'dogmaEffects',
  'dogmaUnits',
  'factions',
  'metaGroups',
  'cloneGrades',
  'shipTreeElements',
  'shipTreeFactions',
  'shipTreeGroups',
]

function tableUrl(name) {
  const table = manifest.tables?.[name]
  if (!table?.jsonlUrl) throw new Error(`Manifest has no JSONL URL for ${name}`)
  return table.jsonlUrl
}

async function fetchJsonl(name) {
  const response = await fetch(tableUrl(name), { headers: { accept: 'application/json' } })
  if (!response.ok) throw new Error(`SDE ${name} request failed: ${response.status}`)
  const decoder = new TextDecoder()
  let buffer = ''
  const records = []
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (line.trim()) records.push(JSON.parse(line))
    }
  }
  buffer += decoder.decode()
  if (buffer.trim()) records.push(JSON.parse(buffer))
  return records
}

const tables = {}
for (const name of requiredTables) tables[name] = await fetchJsonl(name)

const categoriesById = new Map(tables.categories.map((record) => [record.categoryID, record]))
const shipCategory = tables.categories.find((record) => record.name?.en === 'Ship')
if (!shipCategory) throw new Error('SDE has no published Ship category')
const moduleCategory = tables.categories.find((record) => record.name?.en === 'Module')
if (!moduleCategory) throw new Error('SDE has no published Module category')
const skillCategory = tables.categories.find((record) => record.name?.en === 'Skill')
if (!skillCategory) throw new Error('SDE has no published Skill category')

const groupsById = new Map(tables.groups.map((record) => [record.groupID, record]))
const typesById = new Map(tables.types.map((record) => [record.typeID, record]))
const skillGroupIds = new Set(tables.groups.filter((record) => record.categoryID === skillCategory.categoryID && record.published === true).map((record) => record.groupID))
const moduleGroupIds = new Set(tables.groups.filter((record) => record.categoryID === moduleCategory.categoryID && record.published === true).map((record) => record.groupID))
const skillTypes = tables.types
  .filter((type) => skillGroupIds.has(type.groupID) && type.published === true && Boolean(type.name?.en))
const skillNamesById = new Map(skillTypes.map((skill) => [skill.typeID, skill.name.en]))
const factionsById = new Map(tables.factions.map((record) => [record.factionID, record]))
const metaGroupsById = new Map(tables.metaGroups.map((record) => [record.metaGroupID, record]))
const dogmaAttributesById = new Map(tables.dogmaAttributes.map((record) => [record.attributeID, record]))
const dogmaEffectsById = new Map(tables.dogmaEffects.map((record) => [record.effectID, record]))
const dogmaUnitsById = new Map(tables.dogmaUnits.map((record) => [record.unitID, record]))
const bonusesByShipId = new Map(tables.typeBonus.map((record) => [record.typeID, record]))
const dogmaByTypeId = new Map(tables.typeDogma.map((record) => [record.typeID, record]))
const treeElementsById = new Map(tables.shipTreeElements.map((record) => [record.elementID, record]))
const treeGroupsById = new Map(tables.shipTreeGroups.map((record) => [record.groupID, record]))
const preview = JSON.parse(await readFile('data/curated/ship-preview.json', 'utf8'))
const curatedByTypeId = new Map(preview.ships.map((ship) => [ship.typeId, ship]))
const communityRoles = JSON.parse(await readFile('data/curated/community-ship-roles.json', 'utf8'))
const communityRolesByTypeId = new Map(communityRoles.ships.map((ship) => [ship.typeId, ship]))

function localized(record, field) {
  return record?.[field]?.en ?? null
}

function prerequisitesFor(type) {
  const dogma = dogmaByTypeId.get(type.typeID)
  if (!dogma) throw new Error(`Ship ${type.typeID} has no typeDogma record`)
  const attributes = new Map((dogma.dogmaAttributes ?? []).map((attribute) => [attribute.attributeID, attribute.value]))

  // These are the published requiredSkill1..3 and requiredSkill1Level..3
  // Dogma attributes. Attribute 280 is the generic skillLevel attribute and
  // must not be mistaken for a hull prerequisite.
  return [0, 1, 2].flatMap((index) => {
    const skillId = attributes.get(182 + index)
    const level = attributes.get(277 + index)
    if (skillId == null && level == null) return []
    if (skillId == null || level == null) throw new Error(`Ship ${type.typeID} has an incomplete prerequisite pair ${index + 1}`)
    const skillName = skillNamesById.get(Number(skillId))
    if (!skillName) throw new Error(`Type ${type.typeID} references unknown published skill ${skillId}`)
    return [{ skillId: Number(skillId), skillName, level: Number(level) }]
  })
}

function modulePrerequisitesFor(type) {
  const dogma = dogmaByTypeId.get(type.typeID)
  if (!dogma) throw new Error(`Module ${type.typeID} has no typeDogma record`)
  const attributes = new Map((dogma.dogmaAttributes ?? []).map((attribute) => [attribute.attributeID, attribute.value]))
  return [0, 1, 2].flatMap((index) => {
    const skillId = attributes.get(182 + index)
    const level = attributes.get(277 + index)
    if (skillId == null && level == null) return []
    if (skillId == null || level == null) throw new Error(`Module ${type.typeID} has an incomplete prerequisite pair ${index + 1}`)
    const skillName = skillNamesById.get(Number(skillId))
    if (!skillName) throw new Error(`Module ${type.typeID} references unknown published skill ${skillId}`)
    return [{ skillId: Number(skillId), skillName, level: Number(level) }]
  })
}

function trainingFor(type) {
  const dogma = dogmaByTypeId.get(type.typeID)
  if (!dogma) throw new Error(`Skill ${type.typeID} has no typeDogma record`)
  const attributes = new Map((dogma.dogmaAttributes ?? []).map((attribute) => [attribute.attributeID, attribute.value]))
  const rank = attributes.get(275)
  const primaryAttributeId = attributes.get(180)
  const secondaryAttributeId = attributes.get(181)
  if (rank == null || primaryAttributeId == null || secondaryAttributeId == null) throw new Error(`Skill ${type.typeID} has incomplete training attributes`)
  return {
    rank: Number(rank),
    primaryAttributeId: Number(primaryAttributeId),
    primaryAttribute: dogmaAttributesById.get(Number(primaryAttributeId))?.name ?? null,
    secondaryAttributeId: Number(secondaryAttributeId),
    secondaryAttribute: dogmaAttributesById.get(Number(secondaryAttributeId))?.name ?? null,
  }
}

const skills = skillTypes
  .map((type) => normalizeSkill(type, prerequisitesFor(type), trainingFor(type)))
  .sort((left, right) => left.name.localeCompare(right.name) || left.skillId - right.skillId)
const skillsById = new Map(skills.map((skill) => [skill.skillId, skill]))

function cloneGradesForSde() {
  return tables.cloneGrades.map((grade) => ({
    cloneGradeId: grade.cloneGradeID,
    name: grade.name ?? null,
    skills: (grade.skills ?? []).map((entry) => {
      const skill = skillsById.get(entry.typeID)
      if (!skill?.name) throw new Error(`Clone grade ${grade.cloneGradeID} references unknown published skill ${entry.typeID}`)
      return { skillId: entry.typeID, skillName: skill.name, maxLevel: entry.level }
    }),
  })).sort((left, right) => left.cloneGradeId - right.cloneGradeId)
}

function bonusesFor(type) {
  const source = bonusesByShipId.get(type.typeID)
  if (!source) throw new Error(`Ship ${type.typeID} has no typeBonus record`)
  const roleBonuses = (source.roleBonuses ?? []).map((bonus) => normalizeBonus(bonus, bonus.bonus == null ? 'capability' : 'fixed'))
  const miscBonuses = (source.miscBonuses ?? []).map((bonus) => normalizeBonus(bonus, bonus.bonus == null ? 'capability' : 'fixed'))
  const skillBonuses = (source.types ?? []).map((entry) => {
    const skill = skillsById.get(entry.typeID)
    if (!skill?.name) throw new Error(`Ship ${type.typeID} references unknown published bonus skill ${entry.typeID}`)
    return {
      skillId: entry.typeID,
      skillName: skill.name,
      bonuses: (entry.bonuses ?? []).map((bonus) => normalizeBonus(bonus, 'perLevel')),
    }
  })
  return { roleBonuses, miscBonuses, skillBonuses }
}

function attributesFor(type) {
  const dogma = dogmaByTypeId.get(type.typeID)
  if (!dogma) throw new Error(`Ship ${type.typeID} has no typeDogma record`)
  return Object.fromEntries((dogma.dogmaAttributes ?? []).map((attribute) => {
    return [String(attribute.attributeID), normalizeDogmaAttribute(attribute).value]
  }))
}

function effectsFor(type) {
  const dogma = dogmaByTypeId.get(type.typeID)
  if (!dogma) throw new Error(`Ship ${type.typeID} has no typeDogma record`)
  return (dogma.dogmaEffects ?? []).map((effect) => normalizeDogmaEffect(effect))
}

function moduleStructureFor(type) {
  const dogma = dogmaByTypeId.get(type.typeID)
  if (!dogma) throw new Error(`Module ${type.typeID} has no typeDogma record`)
  const effectIds = new Set((dogma.dogmaEffects ?? []).map((effect) => effect.effectID))
  // These are the published SDE Dogma effects whose descriptions define the
  // module's fitting slot or hardpoint requirement.
  const slot = [[12, 'high'], [13, 'medium'], [11, 'low'], [2663, 'rig'], [6306, 'service'], [3772, 'subsystem']]
    .find(([effectId]) => effectIds.has(effectId))?.[1] ?? null
  return {
    slot,
    requiresTurretHardpoint: effectIds.has(42),
    requiresLauncherHardpoint: effectIds.has(40),
  }
}

function fittingFor(attributes) {
  const values = new Map(Object.entries(attributes).map(([attributeId, value]) => [Number(attributeId), value]))
  const valueFor = (attributeId) => values.get(attributeId) ?? null
  return {
    powergridOutput: valueFor(11),
    cpuOutput: valueFor(48),
    calibration: valueFor(1132),
    highSlots: valueFor(14),
    mediumSlots: valueFor(13),
    lowSlots: valueFor(12),
    rigSlots: valueFor(1137),
    serviceSlots: valueFor(2056),
    subsystemSlots: valueFor(1367),
    turretHardpoints: valueFor(102),
    launcherHardpoints: valueFor(101),
    droneCapacity: valueFor(283),
    droneBandwidth: valueFor(1271),
  }
}

function normalizeTreeGroup(group) {
  return {
    id: group.groupID,
    name: localized(group, 'name'),
    description: localized(group, 'description'),
    elements: (group.elements ?? []).map((element) => ({
      position: element.position,
      elementId: element.elementID,
      name: localized(treeElementsById.get(element.elementID), 'name'),
    })),
    prerequisites: (group.preReqSkills ?? []).map((faction) => ({
      factionId: faction.factionID,
      skills: (faction.skills ?? []).map((skill) => ({
        skillId: skill.skillTypeID,
        level: skill.level,
        display: skill.display === true,
      })),
    })),
  }
}

function normalizeTreeFaction(faction) {
  const normalized = normalizeShipTreeFaction(faction, new Map(tables.shipTreeElements.map((element) => [element.elementID, localized(element, 'name')])))
  return {
    ...normalized,
    name: localized(factionsById.get(faction.factionID), 'name') ?? 'Unknown faction',
  }
}

const ships = tables.types
  .filter((type) => {
    const group = groupsById.get(type.groupID)
    return type.published === true && group?.published === true && group.categoryID === shipCategory.categoryID && Boolean(type.name?.en)
  })
  .map((type) => {
    const group = groupsById.get(type.groupID)
    const treeGroup = type.shipTreeGroupID == null ? null : treeGroupsById.get(type.shipTreeGroupID)
    const faction = type.factionID == null ? null : factionsById.get(type.factionID)
    const metaGroup = type.metaGroupID == null ? null : metaGroupsById.get(type.metaGroupID)
    const curated = curatedByTypeId.get(type.typeID)
    const community = communityRolesByTypeId.get(type.typeID)
    const bonuses = bonusesFor(type)
    const attributes = attributesFor(type)

    return {
      typeId: type.typeID,
      name: type.name.en,
      description: localized(type, 'description') ?? '',
      faction: localized(faction, 'name') ?? 'Unknown faction',
      factionId: type.factionID ?? null,
      group: localized(group, 'name') ?? 'Unknown group',
      groupId: type.groupID,
      shipTreeGroup: localized(treeGroup, 'name'),
      shipTreeGroupId: type.shipTreeGroupID ?? null,
      techLevel: type.techLevel ?? null,
      metaGroup: localized(metaGroup, 'name'),
      metaGroupId: type.metaGroupID ?? null,
      marketGroupId: type.marketGroupID ?? null,
      prerequisites: prerequisitesFor(type),
      careers: curated?.careers ?? [],
      activities: curated?.activities ?? [],
      communityRoles: community?.roles ?? [],
      communityRoleEvidence: community?.evidence ?? [],
      roleBonuses: bonuses.roleBonuses,
      miscBonuses: bonuses.miscBonuses,
      skillBonuses: bonuses.skillBonuses,
      attributes,
      effects: effectsFor(type),
      fitting: fittingFor(attributes),
    }
  })
  .sort((left, right) => left.name.localeCompare(right.name) || left.typeId - right.typeId)

// Modules stay in a separate catalogue so the public ship bundle does not
// grow by thousands of records before a fitting UI is ready to consume them.
const modules = tables.types
  .filter((type) => type.published === true && moduleGroupIds.has(type.groupID) && Boolean(type.name?.en))
  .map((type) => {
    const group = groupsById.get(type.groupID)
    const metaGroup = type.metaGroupID == null ? null : metaGroupsById.get(type.metaGroupID)
    const attributes = attributesFor(type)
    const fitting = {
      cpuUsage: attributes['50'] ?? null,
      powergridUsage: attributes['30'] ?? null,
      calibrationCost: attributes['1132'] ?? null,
    }
    return {
      typeId: type.typeID,
      name: type.name.en,
      description: localized(type, 'description') ?? '',
      group: localized(group, 'name') ?? 'Unknown group',
      groupId: type.groupID,
      techLevel: type.techLevel ?? null,
      metaGroup: localized(metaGroup, 'name'),
      metaGroupId: type.metaGroupID ?? null,
      marketGroupId: type.marketGroupID ?? null,
      prerequisites: modulePrerequisitesFor(type),
      attributes,
      effects: effectsFor(type),
      fitting,
      ...moduleStructureFor(type),
    }
  })
  .sort((left, right) => left.name.localeCompare(right.name) || left.typeId - right.typeId)

const usedAttributeIds = new Set(ships.flatMap((ship) => Object.keys(ship.attributes).map(Number)))
const usedEffectIds = new Set(ships.flatMap((ship) => ship.effects.map((effect) => effect.effectId)))
const dogmaAttributeDefinitions = [...usedAttributeIds].map((attributeId) => {
  const definition = dogmaAttributesById.get(attributeId)
  if (!definition) throw new Error(`SDE has no dogma attribute definition for ${attributeId}`)
  const unitId = definition.unitID
  return normalizeDogmaAttributeDefinition(definition, unitId == null ? null : dogmaUnitsById.get(unitId))
}).sort((left, right) => left.attributeId - right.attributeId)
const dogmaEffectDefinitions = [...usedEffectIds].map((effectId) => {
  const definition = dogmaEffectsById.get(effectId)
  if (!definition) throw new Error(`SDE has no dogma effect definition for ${effectId}`)
  return normalizeDogmaEffectDefinition(definition)
}).sort((left, right) => left.effectId - right.effectId)

if (ships.length === 0) throw new Error('SDE importer produced no published ships')
if (new Set(ships.map((ship) => ship.typeId)).size !== ships.length) throw new Error('SDE importer produced duplicate ship IDs')

const output = {
  status: 'verified-sde-catalog',
  sdeRelease: manifest.release,
  sdeBuild: manifest.buildNumber,
  sdeReleaseDate: manifest.releaseDate,
  sourceBase: `${manifest.source}${manifest.release}`,
  coverage: `All ${ships.length} published records in the SDE Ship category. Ships without an SDE ship-tree group are retained with a null hierarchy value.`,
  classificationNote: 'Career and activity labels are curated classifications, not claims that the SDE itself defines official Academy associations.',
  hierarchyNote: 'shipTreeGroup is the official SDE ship-tree grouping signal. group is the published SDE inventory group. These are preserved separately.',
  communityRoleSource: communityRoles.source,
  communityRoleCoverage: communityRoles.coverage,
  communityRoleRetrievedAt: communityRoles.retrievedAt,
  cloneGradeSource: 'https://developers.eveonline.com/docs/guides/staticdata/',
  cloneGradeNote: 'Alpha clone skill ceilings are copied from the pinned SDE cloneGrades table. Account subscription state and non-skill restrictions remain unknown.',
  skillTrainingNote: 'Skill rank and primary/secondary attribute references are copied from the pinned SDE. Training estimates use the official SP formula only when current ESI skill SP and attributes are available.',
  cloneGrades: cloneGradesForSde(),
  skills,
  dogmaAttributes: dogmaAttributeDefinitions,
  dogmaEffects: dogmaEffectDefinitions,
  shipTreeFactions: tables.shipTreeFactions.map(normalizeTreeFaction).sort((left, right) => left.name.localeCompare(right.name)),
  shipTreeGroups: tables.shipTreeGroups.map(normalizeTreeGroup).sort((left, right) => (left.name ?? '').localeCompare(right.name ?? '')),
  ships,
}

const moduleOutput = {
  status: 'verified-sde-module-catalog',
  sdeRelease: manifest.release,
  sdeBuild: manifest.buildNumber,
  sdeReleaseDate: manifest.releaseDate,
  sourceBase: `${manifest.source}${manifest.release}`,
  coverage: `All ${modules.length} published records in the SDE Module category. Structure Module records are intentionally excluded.`,
  limitation: 'Direct prerequisites and compact Dogma records are preserved for fitting validation. Slot and hardpoint counts use published SDE effects; ship restrictions, fit charges, clone rules and full Dogma simulation are not inferred.',
  modules,
}

const versionedOutputPath = `data/generated/releases/${manifest.release}/ship-catalog.json`
await mkdir('data/generated/releases', { recursive: true })
await mkdir(`data/generated/releases/${manifest.release}`, { recursive: true })
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`)
await writeFile(versionedOutputPath, `${JSON.stringify(output, null, 2)}\n`)
await writeFile(moduleOutputPath, `${JSON.stringify(moduleOutput, null, 2)}\n`)
await writeFile(`data/generated/releases/${manifest.release}/module-catalog.json`, `${JSON.stringify(moduleOutput, null, 2)}\n`)
console.log(`Generated ${ships.length} ships and ${modules.length} modules from SDE release ${manifest.release} (build ${manifest.buildNumber})`)
