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
assert.deepEqual(JSON.parse(JSON.stringify(context.syncMetadataFields_('success', '2026-12-21T20:00:00.000Z'))), {
  lastSyncAttemptAt: { timestampValue: '2026-12-21T20:00:00.000Z' },
  lastSyncStatus: { stringValue: 'success' },
})
assert.deepEqual(JSON.parse(JSON.stringify(context.syncMetadataFields_('failed', '2026-12-21T20:00:00.000Z'))), {
  lastSyncAttemptAt: { timestampValue: '2026-12-21T20:00:00.000Z' },
  lastSyncStatus: { stringValue: 'failed' },
})
assert.throws(() => context.syncMetadataFields_('partial', '2026-12-21T20:00:00.000Z'), /Invalid sync status/)
assert.equal(context.normalizeCharacterId_('2115345306'), '2115345306')
assert.equal(context.eveRefreshTokenKey_('2115345306'), 'EVE_REFRESH_TOKEN_2115345306')
assert.equal(context.normalizeCharacterId_(''), null)
assert.throws(() => context.normalizeCharacterId_('not-an-id'), /Invalid EVE character ID/)
assert.throws(() => context.eveRefreshTokenKey_(), /Missing EVE character ID/)

function properties(values) {
  return {
    getProperty(key) { return values[key] || null },
    getProperties() { return { ...values } },
    setProperty(key, value) { values[key] = value },
    deleteProperty(key) { delete values[key] },
  }
}

assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN_2115345306: 'token-a', EVE_REFRESH_TOKEN_2115345307: 'token-b' }), '2115345307'), 'EVE_REFRESH_TOKEN_2115345307')
assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN: 'legacy' }), '2115345306'), 'EVE_REFRESH_TOKEN')
assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN: 'legacy', EVE_ACTIVE_CHARACTER_ID: '2115345307' }), '2115345306'), 'EVE_REFRESH_TOKEN_2115345306')
assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN_2115345307: 'token-b', EVE_ACTIVE_CHARACTER_ID: '2115345307' }), null), 'EVE_REFRESH_TOKEN_2115345307')

const disconnected = { EVE_REFRESH_TOKEN_2115345306: 'token-a', EVE_REFRESH_TOKEN_2115345307: 'token-b', EVE_REFRESH_TOKEN: 'legacy', EVE_ACTIVE_CHARACTER_ID: '2115345306' }
assert.deepEqual(Array.from(context.disconnectEveTokenProperties_(properties(disconnected), '2115345306')), ['EVE_REFRESH_TOKEN_2115345306', 'EVE_REFRESH_TOKEN'])
assert.deepEqual(disconnected, { EVE_REFRESH_TOKEN_2115345307: 'token-b' })

const otherActive = { EVE_REFRESH_TOKEN_2115345306: 'token-a', EVE_REFRESH_TOKEN: 'legacy', EVE_ACTIVE_CHARACTER_ID: '2115345307' }
assert.deepEqual(Array.from(context.disconnectEveTokenProperties_(properties(otherActive), '2115345306')), ['EVE_REFRESH_TOKEN_2115345306'])
assert.deepEqual(otherActive, { EVE_REFRESH_TOKEN: 'legacy', EVE_ACTIVE_CHARACTER_ID: '2115345307' })

const legacyOnly = { EVE_REFRESH_TOKEN: 'legacy' }
assert.deepEqual(Array.from(context.disconnectEveTokenProperties_(properties(legacyOnly), '2115345306')), [])
assert.deepEqual(legacyOnly, { EVE_REFRESH_TOKEN: 'legacy' })
assert.throws(() => context.disconnectEveTokenProperties_(properties({}), 'not-an-id'), /Invalid EVE character ID/)

console.log('Apps Script serialization and queue diagnostics fixtures passed')
