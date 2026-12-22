import assert from 'node:assert/strict'
import { buildSkillPrerequisiteGraph } from './skill-graph.mjs'

const skills = [
  { skillId: 100, name: 'Advanced Skill', prerequisites: [{ skillId: 200, skillName: 'Base Skill', level: 4 }] },
  { skillId: 200, name: 'Base Skill', prerequisites: [{ skillId: 300, skillName: 'Core Skill', level: 3 }] },
  { skillId: 300, name: 'Core Skill', prerequisites: [] },
]

const graph = buildSkillPrerequisiteGraph(100, skills)
assert.equal(graph.skillName, 'Advanced Skill')
assert.equal(graph.prerequisites[0].requiredLevel, 4)
assert.equal(graph.prerequisites[0].prerequisites[0].skillName, 'Core Skill')
assert.equal(graph.prerequisites[0].prerequisites[0].requiredLevel, 3)
assert.equal(buildSkillPrerequisiteGraph(999, skills).status, 'unknown')

const cyclic = buildSkillPrerequisiteGraph(100, [
  { skillId: 100, name: 'A', prerequisites: [{ skillId: 200, skillName: 'B', level: 1 }] },
  { skillId: 200, name: 'B', prerequisites: [{ skillId: 100, skillName: 'A', level: 1 }] },
])
assert.equal(cyclic.prerequisites[0].prerequisites[0].status, 'cycle')

console.log('Skill prerequisite graph fixtures passed')
