import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { normalizeBonus, normalizeCertificate, normalizeCloneGrade, normalizeDogmaAttribute, normalizeDogmaAttributeDefinition, normalizeDogmaEffect, normalizeDogmaEffectDefinition, normalizeMastery, normalizeShipTreeFaction, normalizeSkill, normalizeSkillPlan } from './normalize.mjs'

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
  'shipTreeElements',
  'shipTreeFactions',
  'shipTreeGroups',
  'cloneGrades',
  'skillPlans',
  'masteries',
  'certificates',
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

const skills = skillTypes
  .map((type) => normalizeSkill(type, prerequisitesFor(type), groupsById.get(type.groupID)?.name?.en ?? null))
  .sort((left, right) => left.name.localeCompare(right.name) || left.skillId - right.skillId)
const skillsById = new Map(skills.map((skill) => [skill.skillId, skill]))

function namedSkillRequirements(entries, sourceLabel) {
  return (entries ?? []).map((entry) => {
    const skillId = Number(entry.typeID)
    const skill = skillsById.get(skillId)
    if (!skill) throw new Error(`${sourceLabel} references unknown published skill ${skillId}`)
    const level = Number(entry.level)
    if (!Number.isInteger(level) || level < 1 || level > 5) throw new Error(`${sourceLabel} has invalid skill level for ${skillId}`)
    return { skillId, skillName: skill.name, level }
  })
}

function namedMilestones(entries, sourceLabel) {
  return (entries ?? []).map((entry) => {
    const typeId = Number(entry.typeID)
    const type = typesById.get(typeId)
    if (!type?.name?.en) throw new Error(`${sourceLabel} references unknown published type ${typeId}`)
    const level = entry.level == null ? null : Number(entry.level)
    if (level != null && (!Number.isInteger(level) || level < 1 || level > 5)) throw new Error(`${sourceLabel} has invalid level for ${typeId}`)
    return { typeId, typeName: type.name.en, level }
  })
}

// These are public SDE records. They are kept separate from private ESI
// character state so an official plan never becomes an account claim.
const cloneGrades = tables.cloneGrades
  .map((record) => normalizeCloneGrade(record, skillsById))
  .sort((left, right) => left.cloneGradeId - right.cloneGradeId)
for (const grade of cloneGrades) {
  for (const skill of grade.skills) {
    if (!skill.skillName) throw new Error(`Clone grade ${grade.cloneGradeId} references unknown published skill ${skill.skillId}`)
    if (!Number.isInteger(skill.maxLevel) || skill.maxLevel < 1 || skill.maxLevel > 5) throw new Error(`Clone grade ${grade.cloneGradeId} has invalid level for ${skill.skillId}`)
  }
}
const skillPlans = tables.skillPlans
  .map((record) => normalizeSkillPlan(
    record,
    (entries, label) => namedSkillRequirements(entries, label),
    (entries, label) => namedMilestones(entries, label),
  ))
  .sort((left, right) => left.skillPlanId - right.skillPlanId)

const shipTypeIds = new Set(tables.types
  .filter((type) => {
    const group = groupsById.get(type.groupID)
    return type.published === true && group?.published === true && group.categoryID === shipCategory.categoryID && Boolean(type.name?.en)
  })
  .map((type) => type.typeID))
const masteries = tables.masteries
  .filter((record) => shipTypeIds.has(record.typeID))
  .map(normalizeMastery)
  .sort((left, right) => left.typeId - right.typeId)
const masteryCertificateIds = new Set(masteries.flatMap((mastery) => mastery.levels.flatMap((level) => level.certificateIds)))
const certificates = tables.certificates
  .filter((record) => masteryCertificateIds.has(record.certificateID))
  .map((record) => normalizeCertificate(record, skillsById))
  .sort((left, right) => left.certificateId - right.certificateId)
for (const mastery of masteries) {
  for (const level of mastery.levels) {
    for (const certificateId of level.certificateIds) {
      if (!certificates.some((certificate) => certificate.certificateId === certificateId)) {
        throw new Error(`Mastery ${mastery.typeId} references unknown certificate ${certificateId}`)
      }
    }
  }
}
for (const certificate of certificates) {
  for (const skill of certificate.skills) {
    if (!skill.skillName) throw new Error(`Certificate ${certificate.certificateId} references unknown published skill ${skill.skillId}`)
  }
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
  skillPlanSource: manifest.tables.skillPlans.jsonlUrl,
  skillPlanNote: 'Official SDE skill plans are source-labelled records. Career-path and faction IDs remain separate from personal or corporation plans.',
  masterySource: `${manifest.source}${manifest.release}/masteries.jsonl`,
  masteryNote: 'Ship mastery levels are the SDE certificate sets assigned to each hull. The web app evaluates those certificate skill requirements against active ESI levels; direct hull prerequisites remain a separate flight-readiness signal.',
  cloneGrades,
  skillPlans,
  masteries,
  certificates,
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
  limitation: 'Direct prerequisites and compact Dogma records are preserved for future fitting validation. Slot restrictions, fit structure, clone rules and full Dogma simulation are not inferred.',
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
