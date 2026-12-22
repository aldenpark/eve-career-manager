import assert from 'node:assert/strict'
import { addSkillToPersonalPlan, createPersonalSkillPlan, estimatePersonalSkillPlan, expandPersonalSkillPlan, normalizePersonalSkillPlans, personalPlanProgress, removeSkillFromPersonalPlan } from './skill-plans.mjs'

const plan = createPersonalSkillPlan('  Exploration route  ', '2026-12-21T23:00:00.000Z')
assert.equal(plan.name, 'Exploration route')
assert.deepEqual(plan.skills, [])
const withSkill = addSkillToPersonalPlan(plan, 3413, 4)
assert.deepEqual(withSkill.skills, [{ skillId: 3413, targetLevel: 4 }])
const updated = addSkillToPersonalPlan(withSkill, 3413, 5)
assert.deepEqual(updated.skills, [{ skillId: 3413, targetLevel: 5 }])
assert.deepEqual(removeSkillFromPersonalPlan(updated, 3413).skills, [])
assert.deepEqual(personalPlanProgress(updated, [{ skillId: 3413, trainedLevel: 4 }], true), { completed: 0, total: 1 })
assert.deepEqual(personalPlanProgress(updated, [{ skillId: 3413, trainedLevel: 5 }], true), { completed: 1, total: 1 })
assert.deepEqual(personalPlanProgress(updated, [], false), { completed: null, total: 1 })
const trainingGraph = [
  { skillId: 3413, name: 'Core Command', training: { rank: 1, primaryAttribute: 'perception', secondaryAttribute: 'willpower' }, prerequisites: [] },
  { skillId: 3414, name: 'Advanced Command', training: { rank: 2, primaryAttribute: 'perception', secondaryAttribute: 'willpower' }, prerequisites: [] },
]
const trainingEntries = [{ skillId: 3413, targetLevel: 1, source: 'plan', status: 'known' }, { skillId: 3414, targetLevel: 1, source: 'plan', status: 'known' }]
assert.deepEqual(estimatePersonalSkillPlan(trainingEntries, trainingGraph, [{ skillId: 3413, skillPoints: 0 }], { perception: 20, willpower: 10 }, true, true), { status: 'estimated', minutes: 30 })
assert.deepEqual(estimatePersonalSkillPlan([{ ...trainingEntries[0], targetLevel: 1 }], trainingGraph, [{ skillId: 3413, skillPoints: 250 }], { perception: 20, willpower: 10 }, true, true), { status: 'complete', minutes: 0 })
assert.deepEqual(estimatePersonalSkillPlan(trainingEntries, trainingGraph, [], {}, true, false), { status: 'unknown' })
assert.deepEqual(estimatePersonalSkillPlan([{ ...trainingEntries[0], status: 'cycle' }], trainingGraph, [], { perception: 20, willpower: 10 }, true, true), { status: 'unknown' })
const graph = [
  { skillId: 100, name: 'Hull Command', prerequisites: [{ skillId: 200, level: 2 }] },
  { skillId: 200, name: 'Spaceship Command', prerequisites: [{ skillId: 300, level: 3 }] },
  { skillId: 300, name: 'Core Command', prerequisites: [] },
  { skillId: 400, name: 'Advanced Hull Command', prerequisites: [{ skillId: 200, level: 4 }] },
]
assert.deepEqual(expandPersonalSkillPlan({ ...plan, skills: [{ skillId: 100, targetLevel: 5 }, { skillId: 400, targetLevel: 3 }] }, graph), [
  { skillId: 300, skillName: 'Core Command', targetLevel: 3, source: 'prerequisite', status: 'known' },
  { skillId: 200, skillName: 'Spaceship Command', targetLevel: 4, source: 'prerequisite', status: 'known' },
  { skillId: 100, skillName: 'Hull Command', targetLevel: 5, source: 'plan', status: 'known' },
  { skillId: 400, skillName: 'Advanced Hull Command', targetLevel: 3, source: 'plan', status: 'known' },
])
assert.equal(expandPersonalSkillPlan({ ...plan, skills: [{ skillId: 999, targetLevel: 1 }] }, graph)[0].status, 'unknown')
const cycleGraph = [{ skillId: 500, name: 'Cycle A', prerequisites: [{ skillId: 501, level: 1 }] }, { skillId: 501, name: 'Cycle B', prerequisites: [{ skillId: 500, level: 1 }] }]
assert.deepEqual(expandPersonalSkillPlan({ ...plan, skills: [{ skillId: 500, targetLevel: 1 }] }, cycleGraph).map((entry) => entry.status), ['cycle', 'cycle'])
assert.deepEqual(normalizePersonalSkillPlans([{ id: 'p1', name: ' Plan ', skills: [{ skillId: 3413, targetLevel: 9 }, { skillId: 3413, targetLevel: 3 }] }, null, { id: 'p2', name: '   ' }]), [{ id: 'p1', name: 'Plan', createdAt: null, skills: [{ skillId: 3413, targetLevel: 3 }] }])
assert.throws(() => createPersonalSkillPlan('  '), /name is required/)
assert.throws(() => addSkillToPersonalPlan(plan, 0), /Invalid skill ID/)
assert.throws(() => addSkillToPersonalPlan(plan, 3413, 6), /Invalid target level/)

console.log('Personal skill plan fixtures passed')
