import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const source = await readFile(new URL('./Code.js', import.meta.url), 'utf8')
const context = {}
vm.runInNewContext(source, context)

assert.equal(context.skillsAreValid_([{ skill_id: 3330, trained_skill_level: 4, active_skill_level: 3, skillpoints_in_skill: 123456 }]), true)
assert.equal(context.skillsAreValid_([{ skill_id: 3330, trained_skill_level: 6, active_skill_level: 3, skillpoints_in_skill: 123456 }]), false)
assert.equal(context.skillsAreValid_([{ skill_id: 3330, trained_skill_level: 4, active_skill_level: 3, skillpoints_in_skill: -1 }]), false)
assert.deepEqual(JSON.parse(JSON.stringify(context.skillFirestoreValue_({ skill_id: 3330, trained_skill_level: 4, active_skill_level: null, skillpoints_in_skill: 123456 }))), {
  mapValue: { fields: {
    skillId: { integerValue: '3330' },
    trainedLevel: { integerValue: '4' },
    activeLevel: { nullValue: 'NULL_VALUE' },
    skillPoints: { integerValue: '123456' },
  } },
})
assert.deepEqual(JSON.parse(JSON.stringify(context.skillFirestoreValue_({ skill_id: 3330, trained_skill_level: 4, active_skill_level: 3, skillpoints_in_skill: null }))), {
  mapValue: { fields: {
    skillId: { integerValue: '3330' },
    trainedLevel: { integerValue: '4' },
    activeLevel: { integerValue: '3' },
    skillPoints: { nullValue: 'NULL_VALUE' },
  } },
})
assert.deepEqual(Array.from(context.eveGrantedScopes_({ scp: ['esi-skills.read_skills.v1', 'esi-skills.read_skillqueue.v1', 42] })), [
  'esi-skills.read_skills.v1',
  'esi-skills.read_skillqueue.v1',
])
assert.deepEqual(Array.from(context.eveGrantedScopes_({})), [])
assert.equal(context.scopeStatus_({ scp: ['esi-skills.read_skillqueue.v1'] }, 'esi-skills.read_skillqueue.v1'), 'granted')
assert.equal(context.scopeStatus_({ scp: ['esi-skills.read_skills.v1'] }, 'esi-skills.read_skillqueue.v1'), 'not-granted')
assert.equal(context.scopeStatus_({}, 'esi-skills.read_skillqueue.v1'), 'unknown')
assert.equal(context.optionalEsiStatus_(200), 'available')
assert.equal(context.optionalEsiStatus_(403), 'denied-scope')
assert.equal(context.optionalEsiStatus_(401), 'unavailable')
assert.equal(context.optionalEsiStatus_(429), 'error')
assert.equal(context.optionalEsiStatusLabel_('denied-scope', 403, 'esi-skills.read_skillqueue.v1'), 'denied-scope (ESI 403; reauthorize esi-skills.read_skillqueue.v1)')

console.log('Apps Script serialization and queue diagnostics fixtures passed')
