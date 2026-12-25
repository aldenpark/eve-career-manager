import assert from 'node:assert/strict'
import { normalizeBonus, normalizeCategory, normalizeCertificate, normalizeCloneGrade, normalizeDogmaAttribute, normalizeDogmaAttributeDefinition, normalizeDogmaEffect, normalizeDogmaEffectDefinition, normalizeGroup, normalizeMastery, normalizeShipTreeFaction, normalizeSkill, normalizeSkillPlan, normalizeType, normalizeTypeBonus } from './normalize.mjs'

assert.deepEqual(normalizeCategory({ categoryID: 6, name: { en: 'Ship' }, published: true }), {
  id: 6, name: 'Ship', published: true,
})
assert.deepEqual(normalizeGroup({ groupID: 25, categoryID: 6, name: { en: 'Frigate' }, published: true }), {
  id: 25, categoryId: 6, name: 'Frigate', published: true,
})
assert.deepEqual(normalizeType({ typeID: 587, groupID: 25, shipTreeGroupID: 8, name: { en: 'Rifter' }, published: true, traits: null }), {
  id: 587, groupId: 25, shipTreeGroupId: 8, name: 'Rifter', description: null, factionId: null, published: true,
  marketGroupId: null, metaGroupId: null, techLevel: null, traits: null,
})
assert.deepEqual(normalizeSkill({ typeID: 3329, groupID: 255, name: { en: 'Caldari Frigate' }, published: true }, [{ skillId: 3330, skillName: 'Spaceship Command', level: 3 }], 'Frigate'), {
  skillId: 3329, groupId: 255, groupName: 'Frigate', name: 'Caldari Frigate', prerequisites: [{ skillId: 3330, skillName: 'Spaceship Command', level: 3 }],
})
assert.deepEqual(normalizeCloneGrade({ cloneGradeID: 1, name: 'Alpha Caldari', skills: [{ typeID: 3300, level: 5 }] }, new Map([[3300, { name: 'Gunnery' }]])), {
  cloneGradeId: 1, name: 'Alpha Caldari', skills: [{ skillId: 3300, skillName: 'Gunnery', maxLevel: 5 }],
})
assert.deepEqual(normalizeMastery({ typeID: 111, levels: [{ level: 0, certificateIDs: [50, 51] }, { level: 1, certificateIDs: [52] }] }), {
  typeId: 111, levels: [{ level: 0, certificateIds: [50, 51] }, { level: 1, certificateIds: [52] }],
})
assert.deepEqual(normalizeCertificate({ certificateID: 50, name: { en: 'Small Energy Turret' }, skillTypes: [{ typeID: 3300, basic: 3, standard: 4, improved: 4, advanced: 5, elite: 5 }] }, new Map([[3300, { name: 'Gunnery' }]])), {
  certificateId: 50, name: 'Small Energy Turret', skills: [{ skillId: 3300, skillName: 'Gunnery', basic: 3, standard: 4, improved: 4, advanced: 5, elite: 5 }],
})
assert.deepEqual(normalizeSkillPlan({ skillPlanID: 4, careerPathID: 7, factionID: 500002, internalName: 'Minmatar Soldier - Faction Militia', name: { en: 'Minmatar Militia Fighter' }, description: { en: '<b>Combat</b> plan' }, milestones: [{ typeID: 3329, level: 3 }], skillRequirements: [{ typeID: 3300, level: 5 }] }, (entries) => entries.map((entry) => ({ skillId: entry.typeID, level: entry.level })), (entries) => entries.map((entry) => ({ typeId: entry.typeID, typeName: 'Caldari Frigate', level: entry.level ?? null }))), {
  skillPlanId: 4, careerPathId: 7, factionId: 500002, internalName: 'Minmatar Soldier - Faction Militia', name: 'Minmatar Militia Fighter', description: 'Combat plan', milestones: [{ typeId: 3329, typeName: 'Caldari Frigate', level: 3 }], skillRequirements: [{ skillId: 3300, level: 5 }],
})
assert.deepEqual(normalizeTypeBonus({ typeID: 587, roleBonuses: [{ bonus: 5 }], miscBonuses: [{ bonusText: { en: 'mode bonus' } }], types: [{ typeID: 3329, bonuses: [{ bonus: 7.5 }] }] }), {
  typeId: 587, roleBonuses: [{ bonus: 5 }], miscBonuses: [{ bonusText: { en: 'mode bonus' } }], types: [{ typeId: 3329, bonuses: [{ bonus: 7.5 }] }],
})
assert.deepEqual(normalizeBonus({ bonus: 7.5, unitID: 105, importance: 1, bonusText: { en: 'bonus to <a href=showinfo:1>Small Guns</a>' } }, 'perLevel'), {
  kind: 'perLevel', value: 7.5, unitId: 105, importance: 1, text: 'bonus to Small Guns', sourceText: 'bonus to <a href=showinfo:1>Small Guns</a>',
})
assert.deepEqual(normalizeBonus({ bonusText: { en: 'Can fit <a href=showinfo:1>module</a>' } }, 'fixed'), {
  kind: 'fixed', text: 'Can fit module', sourceText: 'Can fit <a href=showinfo:1>module</a>',
})
assert.deepEqual(normalizeDogmaAttribute({ attributeID: 48, value: 230 }, { name: 'cpuOutput' }, null), {
  attributeId: 48, value: 230,
})
assert.deepEqual(normalizeDogmaAttributeDefinition({ attributeID: 48, name: 'cpuOutput', displayName: { en: 'CPU Output' }, unitID: 106 }, { name: 'Attribute Points', displayName: { en: 'tf' } }), {
  attributeId: 48, name: 'cpuOutput', displayName: 'CPU Output', unitId: 106, unitName: 'Attribute Points', unitDisplayName: 'tf',
})
assert.deepEqual(normalizeDogmaEffect({ effectID: 6148, isDefault: false }, null), {
  effectId: 6148, isDefault: false,
})
assert.deepEqual(normalizeDogmaEffectDefinition({ effectID: 6148, name: 'shipMode', guid: 'effects.shipMode', effectCategoryID: 2 }), {
  effectId: 6148, name: 'shipMode', guid: 'effects.shipMode', categoryId: 2,
})
assert.deepEqual(normalizeShipTreeFaction({ factionID: 500004, description: { en: 'Gallente' }, icon: 'gallente.png', elements: [{ position: 1, elementID: 30 }] }, new Map([[30, 'Small']])), {
  factionId: 500004, description: 'Gallente', icon: 'gallente.png', elements: [{ position: 1, elementId: 30, name: 'Small' }],
})
assert.equal(normalizeType({ typeID: 1, groupID: 2, published: false }).name, null)

console.log('SDE normalization fixtures passed')
