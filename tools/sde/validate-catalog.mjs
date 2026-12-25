import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Keep this validator offline and deterministic: the networked pinned-release
// check is separate so ordinary unit tests never depend on SDE availability.
const manifest = JSON.parse(await readFile('data/sde/manifest.json', 'utf8'))
const catalog = JSON.parse(await readFile('data/generated/ship-catalog.json', 'utf8'))

assert.equal(catalog.status, 'verified-sde-catalog')
assert.equal(catalog.sdeRelease, manifest.release)
assert.equal(catalog.sdeBuild, manifest.buildNumber)
assert.ok(catalog.ships.length > 0)
assert.ok(Array.isArray(catalog.skills) && catalog.skills.length > 0)
assert.ok(Array.isArray(catalog.cloneGrades) && catalog.cloneGrades.length === 4)
assert.ok(Array.isArray(catalog.skillPlans) && catalog.skillPlans.length > 0)
assert.ok(Array.isArray(catalog.masteries) && catalog.masteries.length > 0)
assert.ok(Array.isArray(catalog.certificates) && catalog.certificates.length > 0)
assert.equal(new Set(catalog.skills.map((skill) => skill.skillId)).size, catalog.skills.length)
assert.equal(new Set(catalog.ships.map((ship) => ship.typeId)).size, catalog.ships.length)
assert.equal(new Set(catalog.masteries.map((mastery) => mastery.typeId)).size, catalog.masteries.length)
assert.equal(new Set(catalog.certificates.map((certificate) => certificate.certificateId)).size, catalog.certificates.length)
assert.ok(catalog.shipTreeFactions.length > 0)
assert.ok(catalog.shipTreeGroups.length > 0)
assert.equal(catalog.communityRoleSource.id, 'eve-university-ship-type-quick-reference')
assert.match(catalog.communityRoleSource.url, /^https:\/\//)

const skillIds = new Set(catalog.skills.map((skill) => skill.skillId))
const shipIds = new Set(catalog.ships.map((ship) => ship.typeId))
const certificateIds = new Set(catalog.certificates.map((certificate) => certificate.certificateId))
for (const mastery of catalog.masteries) {
  assert.ok(shipIds.has(mastery.typeId), `Mastery ${mastery.typeId} is not assigned to a generated ship`)
  assert.ok(Array.isArray(mastery.levels), `Mastery ${mastery.typeId} levels are not an array`)
  assert.equal(mastery.levels.length, 5, `Mastery ${mastery.typeId} must have five levels`)
  mastery.levels.forEach((level, index) => {
    assert.equal(level.level, index, `Mastery ${mastery.typeId} has an unexpected level index`)
    assert.ok(Array.isArray(level.certificateIds), `Mastery ${mastery.typeId} level ${level.level} certificates are not an array`)
    for (const certificateId of level.certificateIds) assert.ok(certificateIds.has(certificateId), `Mastery ${mastery.typeId} references unknown certificate ${certificateId}`)
  })
}
for (const certificate of catalog.certificates) {
  assert.ok(Number.isInteger(certificate.certificateId), 'Certificate has no integer ID')
  assert.ok(certificate.name, `Certificate ${certificate.certificateId} has no name`)
  assert.ok(Array.isArray(certificate.skills), `Certificate ${certificate.certificateId} skills are not an array`)
  for (const skill of certificate.skills) {
    assert.ok(skillIds.has(skill.skillId), `Certificate ${certificate.certificateId} references an unknown skill`)
    assert.ok(skill.skillName, `Certificate ${certificate.certificateId} skill has no name`)
    for (const grade of ['basic', 'standard', 'improved', 'advanced', 'elite']) {
      assert.ok(Number.isInteger(skill[grade]) && skill[grade] >= 0 && skill[grade] <= 5, `Certificate ${certificate.certificateId} has an invalid ${grade} requirement`)
    }
  }
}
for (const grade of catalog.cloneGrades) {
  assert.ok(Number.isInteger(grade.cloneGradeId), 'Clone grade has no integer ID')
  assert.ok(grade.name, `Clone grade ${grade.cloneGradeId} has no name`)
  assert.ok(Array.isArray(grade.skills), `Clone grade ${grade.cloneGradeId} skills are not an array`)
  for (const skill of grade.skills) {
    assert.ok(skillIds.has(skill.skillId), `Clone grade ${grade.cloneGradeId} references an unknown skill`)
    assert.ok(skill.skillName, `Clone grade ${grade.cloneGradeId} skill has no name`)
    assert.ok(Number.isInteger(skill.maxLevel) && skill.maxLevel >= 1 && skill.maxLevel <= 5, `Clone grade ${grade.cloneGradeId} has an invalid skill ceiling`)
  }
}
for (const plan of catalog.skillPlans) {
  assert.ok(Number.isInteger(plan.skillPlanId), 'Skill plan has no integer ID')
  assert.ok(plan.name, `Skill plan ${plan.skillPlanId} has no name`)
  assert.ok(Array.isArray(plan.milestones), `Skill plan ${plan.skillPlanId} milestones are not an array`)
  assert.ok(Array.isArray(plan.skillRequirements), `Skill plan ${plan.skillPlanId} requirements are not an array`)
  for (const milestone of plan.milestones) {
    assert.ok(Number.isInteger(milestone.typeId), `Skill plan ${plan.skillPlanId} milestone has no type ID`)
    assert.ok(milestone.typeName, `Skill plan ${plan.skillPlanId} milestone has no type name`)
    assert.ok(milestone.level == null || (Number.isInteger(milestone.level) && milestone.level >= 1 && milestone.level <= 5), `Skill plan ${plan.skillPlanId} has an invalid milestone level`)
  }
  for (const requirement of plan.skillRequirements) {
    assert.ok(skillIds.has(requirement.skillId), `Skill plan ${plan.skillPlanId} references an unknown skill`)
    assert.ok(requirement.skillName, `Skill plan ${plan.skillPlanId} requirement has no name`)
    assert.ok(Number.isInteger(requirement.level) && requirement.level >= 1 && requirement.level <= 5, `Skill plan ${plan.skillPlanId} has an invalid level`)
  }
}
for (const skill of catalog.skills) {
  assert.ok(Number.isInteger(skill.skillId), 'Skill has no integer ID')
  assert.ok(Number.isInteger(skill.groupId), `Skill ${skill.skillId} has no group ID`)
  assert.ok(skill.groupName, `Skill ${skill.skillId} has no group name`)
  assert.ok(skill.name, `Skill ${skill.skillId} has no name`)
  assert.ok(Array.isArray(skill.prerequisites), `Skill ${skill.skillId} prerequisites are not an array`)
  for (const requirement of skill.prerequisites) {
    assert.ok(Number.isInteger(requirement.skillId), `Skill ${skill.skillId} prerequisite has no integer ID`)
    assert.ok(skillIds.has(requirement.skillId), `Skill ${skill.skillId} prerequisite is outside the skill registry`)
    assert.ok(requirement.skillName, `Skill ${skill.skillId} prerequisite has no name`)
    assert.ok(Number.isInteger(requirement.level) && requirement.level >= 1 && requirement.level <= 5, `Skill ${skill.skillId} has invalid prerequisite level`)
  }
}

for (const ship of catalog.ships) {
  assert.ok(ship.name, `Ship ${ship.typeId} has no name`)
  assert.ok(ship.group, `Ship ${ship.typeId} has no group`)
  assert.ok(Array.isArray(ship.prerequisites), `${ship.name} prerequisites are not an array`)
  assert.ok(Array.isArray(ship.communityRoles), `${ship.name} community roles are not an array`)
  assert.ok(Array.isArray(ship.communityRoleEvidence), `${ship.name} community role evidence is not an array`)
  assert.ok(Array.isArray(ship.miscBonuses), `${ship.name} miscellaneous bonuses are not an array`)
  assert.ok(ship.attributes && typeof ship.attributes === 'object' && !Array.isArray(ship.attributes), `${ship.name} attributes are not an object`)
  assert.ok(Array.isArray(ship.effects), `${ship.name} effects are not an array`)
  assert.ok(ship.fitting && typeof ship.fitting === 'object', `${ship.name} fitting is not an object`)
  assert.ok(ship.communityRoleEvidence.every((entry) => ship.communityRoles.includes(entry.role)), `${ship.name} has an orphaned community role evidence record`)
  for (const requirement of ship.prerequisites) {
    assert.ok(Number.isInteger(requirement.skillId), `${ship.name} prerequisite has no skill ID`)
    assert.ok(skillIds.has(requirement.skillId), `${ship.name} prerequisite is outside the skill registry`)
    assert.ok(requirement.skillName, `${ship.name} prerequisite has no skill name`)
    assert.ok(Number.isInteger(requirement.level) && requirement.level >= 1 && requirement.level <= 5, `${ship.name} has invalid prerequisite level`)
  }
  for (const skillBonus of ship.skillBonuses) assert.ok(skillIds.has(skillBonus.skillId), `${ship.name} bonus is outside the skill registry`)
  for (const trait of [...ship.roleBonuses, ...ship.miscBonuses, ...ship.skillBonuses.flatMap((entry) => entry.bonuses)]) {
    assert.ok(['fixed', 'perLevel', 'capability'].includes(trait.kind), `${ship.name} has invalid bonus kind`)
    assert.ok(trait.text, `${ship.name} has an SDE bonus with no source text`)
  }
}

console.log(`Validated ${catalog.ships.length} generated SDE ships, ${catalog.masteries.length} masteries, ${catalog.certificates.length} certificates, ${catalog.shipTreeFactions.length} Ship Tree factions, ${catalog.shipTreeGroups.length} Ship Tree groups, ${catalog.skillPlans.length} skill plans and ${catalog.cloneGrades.length} clone grades`)
