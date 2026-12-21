/**
 * Resolve the SDE's direct skill prerequisites into a bounded tree for display.
 * A missing referenced skill or a cycle remains explicit instead of becoming a
 * false "no prerequisites" result.
 */
export function buildSkillPrerequisiteGraph(skillId, skills) {
  const byId = new Map(skills.map((skill) => [Number(skill.skillId), skill]))

  function visit(id, requiredLevel, path) {
    const skill = byId.get(Number(id))
    if (!skill) {
      return { skillId: Number(id), skillName: `Unknown skill (${id})`, requiredLevel, prerequisites: [], status: 'unknown' }
    }
    if (path.includes(Number(id))) {
      return { skillId: Number(id), skillName: skill.name, requiredLevel, prerequisites: [], status: 'cycle' }
    }
    return {
      skillId: Number(id),
      skillName: skill.name,
      requiredLevel,
      prerequisites: (skill.prerequisites ?? []).map((requirement) => visit(requirement.skillId, requirement.level, [...path, Number(id)])),
      status: 'known',
    }
  }

  return visit(skillId, undefined, [])
}
