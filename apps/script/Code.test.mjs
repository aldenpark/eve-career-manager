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

console.log('Apps Script skill serialization fixtures passed')
