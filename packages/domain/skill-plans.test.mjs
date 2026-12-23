import assert from 'node:assert/strict'
import { addSkillToPersonalPlan, createPersonalSkillPlan, expandPersonalSkillPlan, normalizePersonalSkillPlans, personalPlanProgress, personalPlanSkillStates, removeSkillFromPersonalPlan, summarizePersonalPlanStates } from './skill-plans.mjs'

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
assert.deepEqual(personalPlanSkillStates(
  { ...updated, skills: [{ skillId: 3413, targetLevel: 5 }, { skillId: 3440, targetLevel: 3 }] },
  [{ skillId: 3413, trainedLevel: 4 }, { skillId: 3440, trainedLevel: 3 }],
  [{ queuePosition: 4, skillId: 3413, finishDate: '2026-12-23T00:00:00.000Z' }],
  true,
  true,
), [
  { skillId: 3413, targetLevel: 5, currentLevel: 4, complete: false, queueStatus: 'queued', queuePosition: 4, finishDate: '2026-12-23T00:00:00.000Z' },
  { skillId: 3440, targetLevel: 3, currentLevel: 3, complete: true, queueStatus: 'not-queued', queuePosition: null, finishDate: null },
])
assert.equal(personalPlanSkillStates(updated, [], [], false, false)[0].queueStatus, 'unknown')
assert.deepEqual(summarizePersonalPlanStates([
  { skillId: 1, targetLevel: 5, currentLevel: 5, complete: true, queueStatus: 'not-queued', queuePosition: null, finishDate: null },
  { skillId: 2, targetLevel: 5, currentLevel: 3, complete: false, queueStatus: 'queued', queuePosition: 0, finishDate: null },
  { skillId: 3, targetLevel: 5, currentLevel: null, complete: null, queueStatus: 'unknown', queuePosition: null, finishDate: null },
]), { total: 3, complete: 1, incomplete: 1, progressUnknown: 1, queued: 1, notQueued: 1, queueUnknown: 1 })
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
