export function normalizeCategory(record) {
  return { id: record.categoryID, name: record.name?.en ?? null, published: record.published === true }
}

export function normalizeGroup(record) {
  return {
    id: record.groupID,
    categoryId: record.categoryID,
    name: record.name?.en ?? null,
    published: record.published === true,
  }
}

export function normalizeType(record) {
  return {
    id: record.typeID,
    groupId: record.groupID,
    shipTreeGroupId: record.shipTreeGroupID ?? null,
    name: record.name?.en ?? null,
    description: record.description?.en ?? null,
    factionId: record.factionID ?? null,
    published: record.published === true,
    marketGroupId: record.marketGroupID ?? null,
    metaGroupId: record.metaGroupID ?? null,
    techLevel: record.techLevel ?? null,
    traits: record.traits ?? null,
  }
}

export function normalizeSkill(record, prerequisites = [], groupName = null) {
  return {
    skillId: record.typeID,
    groupId: record.groupID,
    groupName,
    name: record.name?.en ?? null,
    prerequisites,
  }
}

export function normalizeCloneGrade(record, skillsById = new Map()) {
  return {
    cloneGradeId: record.cloneGradeID,
    name: record.name ?? null,
    skills: (record.skills ?? []).map((entry) => ({
      skillId: entry.typeID,
      skillName: skillsById.get(entry.typeID)?.name ?? null,
      maxLevel: entry.level,
    })),
  }
}

export function normalizeMastery(record) {
  return {
    typeId: record.typeID,
    levels: (record.levels ?? []).map((level) => ({
      level: level.level,
      certificateIds: [...(level.certificateIDs ?? [])],
    })),
  }
}

export function normalizeCertificate(record, skillsById = new Map()) {
  return {
    certificateId: record.certificateID,
    name: record.name?.en ?? null,
    skills: (record.skillTypes ?? []).map((skill) => ({
      skillId: skill.typeID,
      skillName: skillsById.get(skill.typeID)?.name ?? null,
      basic: skill.basic,
      standard: skill.standard,
      improved: skill.improved,
      advanced: skill.advanced,
      elite: skill.elite,
    })),
  }
}

export function normalizeSkillPlan(record, normalizeRequirements = (entries) => entries ?? [], normalizeMilestones = (entries) => entries ?? []) {
  return {
    skillPlanId: record.skillPlanID,
    careerPathId: record.careerPathID ?? null,
    factionId: record.factionID ?? null,
    internalName: record.internalName ?? null,
    name: record.name?.en ?? null,
    description: record.description?.en ? stripEveMarkup(record.description.en) : null,
    milestones: normalizeMilestones(record.milestones, `Skill plan ${record.skillPlanID} milestones`),
    skillRequirements: normalizeRequirements(record.skillRequirements, `Skill plan ${record.skillPlanID} requirements`),
  }
}

export function normalizeTypeBonus(record) {
  return {
    typeId: record.typeID,
    roleBonuses: record.roleBonuses ?? [],
    miscBonuses: record.miscBonuses ?? [],
    types: (record.types ?? []).map((type) => ({
      typeId: type.typeID,
      bonuses: type.bonuses ?? [],
    })),
  }
}

export function normalizeDogmaAttribute(attribute, definition, unit) {
  return {
    attributeId: attribute.attributeID,
    value: attribute.value,
  }
}

export function normalizeDogmaAttributeDefinition(definition, unit) {
  return {
    attributeId: definition.attributeID,
    name: definition.name ?? null,
    displayName: definition.displayName?.en ?? null,
    unitId: definition.unitID ?? null,
    unitName: unit?.name ?? null,
    unitDisplayName: unit?.displayName?.en ?? null,
  }
}

export function normalizeDogmaEffect(effect, definition) {
  return {
    effectId: effect.effectID,
    isDefault: effect.isDefault === true,
  }
}

export function normalizeDogmaEffectDefinition(definition) {
  return {
    effectId: definition.effectID,
    name: definition?.name ?? null,
    guid: definition?.guid ?? null,
    categoryId: definition?.effectCategoryID ?? null,
  }
}

export function normalizeShipTreeFaction(record, elementNames) {
  return {
    factionId: record.factionID,
    description: record.description?.en ?? null,
    icon: record.icon ?? null,
    elements: (record.elements ?? []).map((element) => ({
      position: element.position,
      elementId: element.elementID,
      name: elementNames.get(element.elementID) ?? null,
    })),
  }
}

export function stripEveMarkup(text) {
  return text.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
}

export function normalizeBonus(record, kind) {
  const sourceText = record.bonusText?.en
  return {
    kind,
    ...(record.bonus == null ? {} : { value: record.bonus }),
    ...(record.unitID == null ? {} : { unitId: record.unitID }),
    ...(record.importance == null ? {} : { importance: record.importance }),
    text: sourceText ? stripEveMarkup(sourceText) : '',
    ...(sourceText ? { sourceText } : {}),
  }
}
