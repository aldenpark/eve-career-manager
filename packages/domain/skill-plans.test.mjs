import assert from 'node:assert/strict'
import { addSkillToPersonalPlan, createPersonalSkillPlan, normalizePersonalSkillPlans, personalPlanProgress, removeSkillFromPersonalPlan } from './skill-plans.mjs'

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
assert.deepEqual(normalizePersonalSkillPlans([{ id: 'p1', name: ' Plan ', skills: [{ skillId: 3413, targetLevel: 9 }, { skillId: 3413, targetLevel: 3 }] }, null, { id: 'p2', name: '   ' }]), [{ id: 'p1', name: 'Plan', createdAt: null, skills: [{ skillId: 3413, targetLevel: 3 }] }])
assert.throws(() => createPersonalSkillPlan('  '), /name is required/)
assert.throws(() => addSkillToPersonalPlan(plan, 0), /Invalid skill ID/)
assert.throws(() => addSkillToPersonalPlan(plan, 3413, 6), /Invalid target level/)

console.log('Personal skill plan fixtures passed')
