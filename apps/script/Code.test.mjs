import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const source = await readFile(new URL('./Code.js', import.meta.url), 'utf8')
const verifyCalls = []
const revokeCalls = []
const refreshCalls = []
const firestoreCalls = []
const scriptCacheValues = new Map()
const scriptPropertyValues = {}
let verifyStatus = 200
let revokeStatus = 200
let refreshStatus = 200
let refreshBody = { access_token: 'access-token', refresh_token: 'rotated-refresh-token', scope: 'esi-skills.read_skills.v1' }
const context = {
  UrlFetchApp: {
    fetch(url, options) {
      if (url.startsWith('https://firestore.googleapis.com/')) {
        firestoreCalls.push({ url, options })
        return { getResponseCode: () => 200, getContentText: () => '' }
      }
      if (url === 'https://login.eveonline.com/v2/oauth/revoke') {
        revokeCalls.push({ url, options })
        return { getResponseCode: () => revokeStatus }
      }
      if (url === 'https://login.eveonline.com/v2/oauth/token') {
        refreshCalls.push({ url, options })
        return { getResponseCode: () => refreshStatus, getContentText: () => JSON.stringify(refreshBody) }
      }
      verifyCalls.push({ url, options })
      return { getResponseCode: () => verifyStatus }
    },
  },
  CacheService: {
    getScriptCache() {
      return {
        get(key) { return scriptCacheValues.get(key) ?? null },
        put(key, value) { scriptCacheValues.set(key, value) },
        remove(key) { scriptCacheValues.delete(key) },
      }
    },
  },
  LockService: {
    getScriptLock() { return { waitLock() {}, releaseLock() {} } },
  },
  PropertiesService: {
    getScriptProperties() {
      return {
        getProperty(key) { return scriptPropertyValues[key] || null },
        getProperties() { return { ...scriptPropertyValues } },
        setProperty(key, value) { scriptPropertyValues[key] = value },
        deleteProperty(key) { delete scriptPropertyValues[key] },
      }
    },
  },
  HtmlService: {
    createHtmlOutput(content) { return { content, setXFrameOptionsMode(mode) { this.xFrameOptionsMode = mode; return this } } },
    XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
  },
  ContentService: {
    MimeType: { TEXT: 'text/plain' },
    createTextOutput(content) { return { content, setMimeType() { return this } } },
  },
  Utilities: {
    base64DecodeWebSafe(value) { return Buffer.from(value, 'base64url') },
    newBlob(value) { return { getDataAsString: () => Buffer.from(value).toString('utf8') } },
    base64Encode(value) { return Buffer.from(value).toString('base64') },
    getUuid() { return 'manage-state' },
  },
  console: { log() {}, error() {} },
}
vm.runInNewContext(source, context)
context.ScriptApp = { getOAuthToken: () => 'synthetic-google-token' }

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
Object.assign(scriptPropertyValues, { FIREBASE_PROJECT_ID: 'eve-career-manager', OWNER_UID: 'owner-uid' })
context.writeCharacterSyncFailure_('2115345306', '2026-12-21T20:00:00.000Z')
const failureWrite = firestoreCalls.at(-1)
assert.match(failureWrite.url, /owners\/owner-uid\/characters\/2115345306\?currentDocument\.exists=true/)
assert.match(failureWrite.url, /updateMask\.fieldPaths=lastSyncAttemptAt&updateMask\.fieldPaths=lastSyncStatus/)
assert.deepEqual(JSON.parse(failureWrite.options.payload), { fields: {
  lastSyncAttemptAt: { timestampValue: '2026-12-21T20:00:00.000Z' },
  lastSyncStatus: { stringValue: 'failed' },
} })
assert.equal(JSON.parse(failureWrite.options.payload).fields.latestRevision, undefined)
delete scriptPropertyValues.FIREBASE_PROJECT_ID
delete scriptPropertyValues.OWNER_UID
assert.throws(() => context.syncMetadataFields_('partial', '2026-12-21T20:00:00.000Z'), /Invalid sync status/)
assert.equal(context.normalizeCharacterId_('2115345306'), '2115345306')
assert.equal(context.eveRefreshTokenKey_('2115345306'), 'EVE_REFRESH_TOKEN_2115345306')
assert.equal(context.normalizeCharacterId_(''), null)
assert.throws(() => context.normalizeCharacterId_('not-an-id'), /Invalid EVE character ID/)
assert.throws(() => context.eveRefreshTokenKey_(), /Missing EVE character ID/)
assert.equal(context.syncRequestId_('request-123'), 'request-123')
assert.equal(context.syncRequestId_('request 123'), null)
assert.match(context.renderSyncResultPage_(true, '<p>ok</p>', 'request-123', '2115345306').content, /postMessage/)
assert.match(context.renderSyncResultPage_(true, '<p>ok</p>', 'request-123', '2115345306').content, /window\.top\.postMessage/)
assert.match(context.renderSyncResultPage_(true, '<p>ok</p>', 'request-123', '2115345306').content, /eve-sync-result/)
assert.match(context.renderSyncResultPage_(true, '<p>ok</p>', 'request-123', '2115345306').content, /data-message=/)
assert.match(context.renderSyncResultPage_(true, '<p>ok</p>', 'request-123', '2115345306').content, /Close this window/)
assert.doesNotMatch(context.renderSyncResultPage_(true, '<p>ok</p>', 'request-123', '2115345306').content, /Return to EVE Career Manager/)
assert.equal(context.renderSyncResultPage_(true, '<p>ok</p>', 'request-123', '2115345306').xFrameOptionsMode, 'ALLOWALL')

const validClaims = {
  iss: 'https://login.eveonline.com',
  aud: ['client-id', 'EVE Online'],
  exp: 2000000000,
  sub: 'CHARACTER:EVE:2115345306',
  scp: ['esi-skills.read_skills.v1'],
}
assert.equal(context.validateEveClaims_(validClaims, 'client-id', 1900000000), validClaims)
assert.equal(context.eveCharacterId_(validClaims), '2115345306')
assert.throws(() => context.validateEveClaims_({ ...validClaims, iss: 'https://example.invalid' }, 'client-id', 1900000000), /issuer is not trusted/)
assert.throws(() => context.validateEveClaims_({ ...validClaims, aud: ['other-client', 'EVE Online'] }, 'client-id', 1900000000), /audience is not this application/)
assert.throws(() => context.validateEveClaims_({ ...validClaims, exp: 1900000000 }, 'client-id', 1900000000), /expired/)

const encodedClaims = Buffer.from(JSON.stringify(validClaims)).toString('base64url')
const verified = context.verifiedEveClaims_(`header.${encodedClaims}.signature`, { getProperty: () => 'client-id' })
assert.equal(verified.sub, validClaims.sub)
assert.equal(verifyCalls.length, 1)
assert.equal(verifyCalls[0].url, 'https://login.eveonline.com/v2/oauth/verify')
assert.equal(verifyCalls[0].options.headers.Authorization, 'Bearer header.' + encodedClaims + '.signature')
verifyStatus = 401
assert.throws(() => context.verifiedEveClaims_(`header.${encodedClaims}.signature`, { getProperty: () => 'client-id' }), /verification failed with status 401/)
verifyStatus = 200

function properties(values) {
  return {
    getProperty(key) { return values[key] || null },
    getProperties() { return { ...values } },
  }
}

function mutableProperties(initialValues) {
  const values = { ...initialValues }
  return {
    getProperty(key) { return values[key] || null },
    getProperties() { return { ...values } },
    setProperty(key, value) { values[key] = value },
    deleteProperty(key) { delete values[key] },
    values,
  }
}

assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN_2115345306: 'token-a', EVE_REFRESH_TOKEN_2115345307: 'token-b' }), '2115345307'), 'EVE_REFRESH_TOKEN_2115345307')
assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN: 'legacy' }), '2115345306'), 'EVE_REFRESH_TOKEN')
assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN: 'legacy', EVE_ACTIVE_CHARACTER_ID: '2115345307' }), '2115345306'), 'EVE_REFRESH_TOKEN_2115345306')
assert.equal(context.refreshTokenPropertyKey_(properties({ EVE_REFRESH_TOKEN_2115345307: 'token-b', EVE_ACTIVE_CHARACTER_ID: '2115345307' }), null), 'EVE_REFRESH_TOKEN_2115345307')

const rotatingProperties = mutableProperties({
  EVE_CLIENT_ID: 'client-id',
  EVE_CLIENT_SECRET: 'client-secret',
  EVE_REFRESH_TOKEN_2115345306: 'token-a',
  EVE_REFRESH_TOKEN_2115345307: 'token-b',
  EVE_ACTIVE_CHARACTER_ID: '2115345306',
})
const rotatedAccessToken = context.refreshEveAccessToken_(rotatingProperties, '2115345307')
assert.equal(rotatedAccessToken, 'access-token')
assert.equal(refreshCalls.at(-1).options.payload.refresh_token, 'token-b')
assert.equal(rotatingProperties.values.EVE_REFRESH_TOKEN_2115345307, 'rotated-refresh-token')
assert.equal(rotatingProperties.values.EVE_REFRESH_TOKEN_2115345306, 'token-a')
assert.equal(rotatingProperties.values.EVE_LAST_GRANTED_SCOPES, 'esi-skills.read_skills.v1')

const migratedProperties = mutableProperties({ EVE_REFRESH_TOKEN: 'legacy', EVE_ACTIVE_CHARACTER_ID: '2115345306' })
context.migrateLegacyRefreshToken_(migratedProperties, '2115345306')
assert.equal(migratedProperties.values.EVE_REFRESH_TOKEN_2115345306, 'legacy')
assert.equal(migratedProperties.values.EVE_REFRESH_TOKEN, undefined)

const ambiguousLegacyProperties = mutableProperties({ EVE_REFRESH_TOKEN: 'legacy', EVE_REFRESH_TOKEN_2115345306: 'scoped' })
context.migrateLegacyRefreshToken_(ambiguousLegacyProperties, '2115345306')
assert.equal(ambiguousLegacyProperties.values.EVE_REFRESH_TOKEN, 'legacy')
assert.equal(ambiguousLegacyProperties.values.EVE_REFRESH_TOKEN_2115345306, 'scoped')

Object.assign(scriptPropertyValues, {
  EVE_CLIENT_ID: 'client-id',
  EVE_CLIENT_SECRET: 'client-secret',
  EVE_REFRESH_TOKEN_2115345306: 'refresh-token',
  EVE_ACTIVE_CHARACTER_ID: '2115345306',
  EVE_LAST_GRANTED_SCOPES: 'esi-skills.read_skills.v1',
})
const managementPage = context.renderEveManagement_()
assert.match(managementPage.content, /Character 2115345306/)
const managedSyncCacheKey = context.esiCacheKey_('/characters/2115345306/skills/')
scriptPropertyValues[context.esiEtagPropertyKey_(managedSyncCacheKey)] = 'etag'
scriptCacheValues.set(managedSyncCacheKey, 'private body')
const disconnectResponse = context.doPost({ parameter: { action: 'disconnect', state: 'manage-state', characterId: '2115345306' } })
assert.match(disconnectResponse.content, /authorization revoked for character 2115345306/)
assert.equal(scriptPropertyValues.EVE_REFRESH_TOKEN_2115345306, undefined)
assert.equal(scriptPropertyValues.EVE_ACTIVE_CHARACTER_ID, undefined)
assert.equal(scriptPropertyValues.EVE_LAST_GRANTED_SCOPES, undefined)
assert.equal(scriptPropertyValues[context.esiEtagPropertyKey_(managedSyncCacheKey)], undefined)
assert.equal(scriptCacheValues.has(managedSyncCacheKey), false)
assert.equal(revokeCalls.at(-1).options.payload.token, 'refresh-token')
assert.equal(revokeCalls.at(-1).options.payload.token_type_hint, 'refresh_token')
assert.match(revokeCalls.at(-1).options.headers.Authorization, /^Basic /)
const replayResponse = context.doPost({ parameter: { action: 'disconnect', state: 'manage-state', characterId: '2115345306' } })
assert.match(replayResponse.content, /disconnect failed/)

scriptPropertyValues.EVE_REFRESH_TOKEN_2115345306 = 'refresh-token'
revokeStatus = 503
assert.throws(() => context.disconnectEveCharacter('2115345306'), /revocation failed with status 503/)
assert.equal(scriptPropertyValues.EVE_REFRESH_TOKEN_2115345306, 'refresh-token')
revokeStatus = 200

for (const key of Object.keys(scriptPropertyValues)) delete scriptPropertyValues[key]
Object.assign(scriptPropertyValues, {
  EVE_CLIENT_ID: 'client-id',
  EVE_CLIENT_SECRET: 'client-secret',
  EVE_REFRESH_TOKEN: 'legacy-refresh-token',
  EVE_ACTIVE_CHARACTER_ID: '2115345306',
})
const legacyCacheKey = context.esiCacheKey_('/characters/2115345306/attributes/')
scriptCacheValues.set(legacyCacheKey, 'private attributes')
context.disconnectLegacyEveAuthorization()
assert.equal(scriptPropertyValues.EVE_REFRESH_TOKEN, undefined)
assert.equal(scriptPropertyValues.EVE_ACTIVE_CHARACTER_ID, undefined)
assert.equal(scriptCacheValues.has(legacyCacheKey), false)

console.log('Apps Script serialization and queue diagnostics fixtures passed')
