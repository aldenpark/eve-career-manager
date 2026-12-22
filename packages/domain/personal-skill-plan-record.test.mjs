import assert from 'node:assert/strict'
import { buildPersonalSkillPlanRecord, normalizePersonalSkillPlanRecord } from './personal-skill-plan-record.mjs'

const plan = { id: 'personal-1', name: ' Exploration ', createdAt: '2026-12-21T00:00:00.000Z', skills: [{ skillId: 3413, targetLevel: 5 }] }
const record = buildPersonalSkillPlanRecord(plan)
assert.equal(record.schemaVersion, 1)
assert.equal(record.sourceFormat, 'sde-skill-plan')
assert.deepEqual(normalizePersonalSkillPlanRecord(record, plan.id), { ...plan, name: 'Exploration' })
assert.equal(normalizePersonalSkillPlanRecord({ ...record, source: 'official' }, plan.id), null)
assert.equal(normalizePersonalSkillPlanRecord(record, ''), null)
assert.throws(() => buildPersonalSkillPlanRecord({ ...plan, skills: Array.from({ length: 201 }, (_, index) => ({ skillId: index + 1, targetLevel: 1 })) }), /Invalid personal skill plan/)

console.log('Personal skill plan record fixtures passed')
