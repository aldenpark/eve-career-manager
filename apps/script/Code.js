/**
 * Private Apps Script Firestore adapter.
 * The owner-only sync deployment and separate anonymous EVE callback are deployed after approval.
 */

const ALLOWED_COLLECTIONS = Object.freeze(['characters', 'snapshots']);
const EVE_SCOPES = 'esi-skills.read_skills.v1 esi-skills.read_skillqueue.v1';
const ESI_BASE_URL = 'https://esi.evetech.net';
const ESI_COMPATIBILITY_DATE = '2026-12-20';
const ESI_USER_AGENT = 'EVE Career Manager/0.1.0';
const ESI_CACHE_KEY_PREFIX = 'eve-esi-v1';
const ESI_CACHE_BODY_MAX_BYTES = 90 * 1024;
const ESI_CACHE_DEFAULT_TTL_SECONDS = 600;
const ESI_CACHE_MAX_TTL_SECONDS = 21600;

function doGet(event) {
  if (event?.parameter?.action === 'authorize') {
    try {
      const authorizationUrl = startEveAuthorization();
      return HtmlService.createHtmlOutput(`<p>Continue to EVE Online to authorize this character.</p><p><a href="${escapeHtml_(authorizationUrl)}" target="_top">Authorize EVE access</a></p>`);
    } catch (error) {
      console.error(`EVE authorization start failed: ${error.message}`);
      return ContentService.createTextOutput('EVE authorization could not be started. Check the Apps Script execution log.').setMimeType(ContentService.MimeType.TEXT);
    }
  }
  if (event?.parameter?.action === 'disconnect') {
    try {
      return disconnectConfirmationPage_(event?.parameter?.characterId);
    } catch (error) {
      console.error(`EVE disconnect confirmation failed: ${error.message}`);
      return ContentService.createTextOutput('EVE disconnect could not be prepared. Check the Apps Script execution log.').setMimeType(ContentService.MimeType.TEXT);
    }
  }
  if (event?.parameter?.action === 'sync') {
    try {
      // The browser supplies only a numeric selection. The sync path re-derives the
      // character from the EVE token before selecting any owner-scoped Firestore path.
      const result = syncEveSkillsSnapshot(event?.parameter?.characterId);
      const cacheSummary = Object.entries(result.cache).map(([name, state]) => `${name}: ${state}`).join(', ');
      const optionalSummary = [
        `queue scope: ${result.queueScopeStatus}, attributes scope: ${result.attributesScopeStatus}`,
        `queue: ${optionalEsiStatusLabel_(result.queueStatus, result.queueHttpStatus, 'esi-skills.read_skillqueue.v1')}`,
        `attributes: ${optionalEsiStatusLabel_(result.attributesStatus, result.attributesHttpStatus, 'esi-skills.read_skills.v1')}`,
      ].join(', ');
      return HtmlService.createHtmlOutput(`<p>EVE sync completed: ${result.skillCount} skills, ${result.totalSp} SP.</p><p>ESI status: ${optionalSummary}.</p><p>ESI cache: ${cacheSummary}.</p><p><a href="https://eve-career-manager.web.app" target="_top">Return to EVE Career Manager</a></p>`);
    } catch (error) {
      console.error(`EVE sync failed: ${error.message}`);
      return ContentService.createTextOutput('EVE sync failed. Check the Apps Script execution log.').setMimeType(ContentService.MimeType.TEXT);
    }
  }
  if (event?.parameter?.code || event?.parameter?.state) {
    try {
      return handleEveCallback_(event);
    } catch (error) {
      PropertiesService.getScriptProperties().setProperty('EVE_LAST_CALLBACK_STATUS', `failed:${error.message}`.slice(0, 200));
      console.error(`EVE callback failed: ${error.message}`);
      return ContentService.createTextOutput('EVE authorization failed. Check the Apps Script execution log.').setMimeType(ContentService.MimeType.TEXT);
    }
  }
  return ContentService
    .createTextOutput('EVE Career Manager callback is configured.')
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(event) {
  if (event?.parameter?.action !== 'disconnect') {
    return ContentService.createTextOutput('Unsupported Apps Script action.').setMimeType(ContentService.MimeType.TEXT);
  }
  try {
    const nonce = event?.parameter?.nonce;
    const requestedCharacterId = normalizeCharacterId_(event?.parameter?.characterId);
    const cache = CacheService.getUserCache();
    const expectedCharacterId = cache.get(`eve-disconnect-${nonce}`);
    cache.remove(`eve-disconnect-${nonce}`);
    if (!nonce || !expectedCharacterId || expectedCharacterId !== requestedCharacterId) throw new Error('Invalid or expired disconnect confirmation');
    disconnectEveCharacter(requestedCharacterId);
    return HtmlService.createHtmlOutput('<p>Local EVE access was removed from this character.</p><p>The last Firestore snapshot was retained.</p><p>To reconnect, return to EVE Career Manager and choose <em>Reauthorize EVE</em>.</p><p><a href="https://eve-career-manager.web.app" target="_top">Return to EVE Career Manager</a></p>');
  } catch (error) {
    console.error(`EVE disconnect failed: ${error.message}`);
    return ContentService.createTextOutput('EVE disconnect failed. Check the Apps Script execution log.').setMimeType(ContentService.MimeType.TEXT);
  }
}

function disconnectConfirmationPage_(requestedCharacterId) {
  const characterId = normalizeCharacterId_(requestedCharacterId);
  if (!characterId) throw new Error('Missing EVE character ID');
  const nonce = Utilities.getUuid();
  CacheService.getUserCache().put(`eve-disconnect-${nonce}`, characterId, 600);
  return HtmlService.createHtmlOutput(`<p>Remove local EVE access for character ${escapeHtml_(characterId)}?</p><p>The last Firestore snapshot will be retained. This does not revoke the app from EVE Online.</p><form method="post" action=""><input type="hidden" name="action" value="disconnect"><input type="hidden" name="characterId" value="${escapeHtml_(characterId)}"><input type="hidden" name="nonce" value="${escapeHtml_(nonce)}"><button type="submit">Remove local EVE token</button></form>`);
}

function startEveAuthorization() {
  const properties = PropertiesService.getScriptProperties();
  const clientId = properties.getProperty('EVE_CLIENT_ID');
  const redirectUri = properties.getProperty('EVE_REDIRECT_URI');
  if (!clientId || !redirectUri) throw new Error('Missing EVE OAuth configuration');
  const state = Utilities.getUuid();
  // OAuth state is short-lived and single-use; the callback removes it before
  // exchanging the code so a replay cannot reuse the same authorization attempt.
  CacheService.getScriptCache().put(`eve-oauth-state-${state}`, 'pending', 600);
  const query = [
    ['response_type', 'code'],
    ['redirect_uri', redirectUri],
    ['client_id', clientId],
    ['scope', EVE_SCOPES],
    ['state', state],
  ].map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join('&');
  const url = `https://login.eveonline.com/v2/oauth/authorize/?${query}`;
  console.log(`Open this authorization URL: ${url}`);
  return url;
}

function getEveAuthorizationStatus() {
  const properties = PropertiesService.getScriptProperties();
  const characterCount = authorizedCharacterTokenIds_(properties).length;
  // This status is aggregate-only. Character IDs, refresh tokens, and access
  // tokens must never be returned to the browser or written to execution logs.
  const status = { configured: Boolean(properties.getProperty('EVE_CLIENT_ID') && properties.getProperty('EVE_CLIENT_SECRET') && properties.getProperty('EVE_REDIRECT_URI')), authorized: Boolean(properties.getProperty('EVE_REFRESH_TOKEN')) || characterCount > 0, characterCount, callback: properties.getProperty('EVE_LAST_CALLBACK_STATUS') || 'none' };
  console.log(JSON.stringify(status));
  return status;
}

function getEveGrantedScopes(characterId) {
  const properties = PropertiesService.getScriptProperties();
  const accessToken = refreshEveAccessToken_(properties, characterId);
  const claims = decodeJwtPayload_(accessToken);
  const tokenCharacterId = eveCharacterId_(accessToken);
  const requestedCharacterId = normalizeCharacterId_(characterId);
  if (requestedCharacterId && tokenCharacterId !== requestedCharacterId) throw new Error('EVE token does not match the requested character');
  migrateLegacyRefreshToken_(properties, tokenCharacterId);
  const scopes = eveGrantedScopes_(claims);
  const scopeKnown = Array.isArray(claims.scp);
  const result = {
    scopeSource: scopeKnown ? 'access-token scp claim' : 'unavailable',
    scopeKnown,
    grantedScopeCount: scopes.length,
    hasQueue: scopeKnown ? scopes.includes('esi-skills.read_skillqueue.v1') : null,
    hasAttributes: scopeKnown ? scopes.includes('esi-skills.read_skills.v1') : null,
  };
  console.log(JSON.stringify(result));
  return result;
}

function handleEveCallback_(event) {
  const code = event?.parameter?.code;
  const state = event?.parameter?.state;
  if (!code || !state || CacheService.getScriptCache().get(`eve-oauth-state-${state}`) !== 'pending') {
    throw new Error('Invalid or expired EVE OAuth callback');
  }
  CacheService.getScriptCache().remove(`eve-oauth-state-${state}`);
  const properties = PropertiesService.getScriptProperties();
  const redirectUri = properties.getProperty('EVE_REDIRECT_URI');
  if (!redirectUri) throw new Error('Missing EVE redirect URI');
  const response = UrlFetchApp.fetch('https://login.eveonline.com/v2/oauth/token', {
    method: 'post',
    contentType: 'application/x-www-form-urlencoded',
    headers: { Authorization: `Basic ${Utilities.base64Encode(`${properties.getProperty('EVE_CLIENT_ID')}:${properties.getProperty('EVE_CLIENT_SECRET')}`)}` },
    payload: { grant_type: 'authorization_code', code, redirect_uri: redirectUri },
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() !== 200) throw new Error(`EVE OAuth token exchange failed: ${response.getResponseCode()}`);
  const token = JSON.parse(response.getContentText());
  if (!token.access_token || !token.refresh_token) throw new Error('EVE OAuth response did not include access and refresh tokens');
  const characterId = eveCharacterId_(token.access_token);
  // Store the refresh token by the character subject returned by EVE so one
  // owner can authorize multiple characters without token cross-use.
  properties.setProperty(eveRefreshTokenKey_(characterId), token.refresh_token);
  properties.setProperty('EVE_ACTIVE_CHARACTER_ID', characterId);
  properties.setProperty('EVE_LAST_CALLBACK_STATUS', 'success');
  return ContentService.createTextOutput('EVE authorization completed. You may close this tab.').setMimeType(ContentService.MimeType.TEXT);
}

function readEveSkills() {
  const properties = PropertiesService.getScriptProperties();
  const accessToken = refreshEveAccessToken_(properties);
  const characterId = eveCharacterId_(accessToken);
  migrateLegacyRefreshToken_(properties, characterId);
  const resultData = fetchEsiJson_(`/characters/${characterId}/skills/`, accessToken, properties, characterId, { attempted: false });
  const body = resultData.body;
  if (!Number.isInteger(body.total_sp) || !skillsAreValid_(body.skills)) throw new Error('ESI skills response shape is invalid');
  const result = { characterId, totalSp: body.total_sp, skillCount: body.skills.length, cache: resultData.cacheState };
  console.log(JSON.stringify(result));
  return result;
}

function syncEveSkillsSnapshot(requestedCharacterId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  const syncAttemptAt = new Date().toISOString();
  let characterId = null;
  try {
    // The lock keeps refresh-token rotation and the two related Firestore writes
    // from interleaving when two sync tabs are opened at the same time.
    const properties = PropertiesService.getScriptProperties();
    const { projectId, ownerUid } = firestoreConfig_();
    const normalizedRequestedCharacterId = normalizeCharacterId_(requestedCharacterId);
    const accessToken = refreshEveAccessToken_(properties, normalizedRequestedCharacterId);
    let claims = decodeJwtPayload_(accessToken);
    const tokenCharacterId = eveCharacterId_(accessToken);
    if (normalizedRequestedCharacterId && tokenCharacterId !== normalizedRequestedCharacterId) throw new Error('EVE token does not match the requested character');
    characterId = tokenCharacterId;
    migrateLegacyRefreshToken_(properties, characterId);
    let currentAccessToken = accessToken;
    const refreshState = { attempted: false };
    const skillsResult = fetchEsiJson_(`/characters/${characterId}/skills/`, currentAccessToken, properties, characterId, refreshState);
    currentAccessToken = skillsResult.accessToken || currentAccessToken;
    const body = skillsResult.body;
    if (!Number.isInteger(body.total_sp) || !skillsAreValid_(body.skills)) throw new Error('ESI skills response shape is invalid');
    const queueResult = fetchOptionalEsiJson_(`/characters/${characterId}/skillqueue/`, currentAccessToken, properties, characterId, refreshState);
    currentAccessToken = queueResult.accessToken || currentAccessToken;
    const attributesResult = fetchOptionalEsiJson_(`/characters/${characterId}/attributes/`, currentAccessToken, properties, characterId, refreshState);
    claims = decodeJwtPayload_(currentAccessToken);
    const queueScopeStatus = scopeStatus_(claims, 'esi-skills.read_skillqueue.v1');
    const attributesScopeStatus = scopeStatus_(claims, 'esi-skills.read_skills.v1');
    // Skills are required for a useful snapshot. Queue and attributes are
    // optional, so missing scopes are recorded as unavailable instead of erasing
    // the valid skills data or pretending unknown values are zero.
    if (queueResult.status === 'available' && !queueIsValid_(queueResult.body)) throw new Error('ESI skill queue response shape is invalid');
    if (attributesResult.status === 'available' && !attributesAreValid_(attributesResult.body)) throw new Error('ESI attributes response shape is invalid');
    const revision = String(Date.now());
    const path = `owners/${ownerUid}/characters/${characterId}/snapshots/${revision}`;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${path}`;
    const fields = {
      characterId: { integerValue: characterId },
      characterName: { stringValue: claims.name || characterId },
      revision: { integerValue: revision },
      totalSp: { integerValue: String(body.total_sp) },
      skillCount: { integerValue: String(body.skills.length) },
      skillsStatus: { stringValue: 'available' },
      syncedAt: { timestampValue: new Date().toISOString() },
      queueStatus: { stringValue: queueResult.status },
      queueScopeStatus: { stringValue: queueScopeStatus },
      attributesStatus: { stringValue: attributesResult.status },
      attributesScopeStatus: { stringValue: attributesScopeStatus },
      ...syncMetadataFields_('success', syncAttemptAt),
      skills: { arrayValue: { values: body.skills.map(skillFirestoreValue_) } }
    };
    if (queueResult.status === 'available') {
      fields.queueCount = { integerValue: String(queueResult.body.length) };
      fields.queue = { arrayValue: { values: queueResult.body.map(queueEntryFirestoreValue_) } };
    }
    if (attributesResult.status === 'available') fields.attributes = attributesFirestoreValue_(attributesResult.body);
    const payload = { fields };
    const write = UrlFetchApp.fetch(url, { method: 'patch', contentType: 'application/json', headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` }, payload: JSON.stringify(payload), muteHttpExceptions: true });
    if (write.getResponseCode() < 200 || write.getResponseCode() >= 300) throw new Error(`Firestore snapshot write failed with status ${write.getResponseCode()}`);
    const characterUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/owners/${ownerUid}/characters/${characterId}`;
    const characterWrite = UrlFetchApp.fetch(characterUrl, { method: 'patch', contentType: 'application/json', headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` }, payload: JSON.stringify({ fields: {
      characterId: { integerValue: characterId },
      characterName: { stringValue: claims.name || characterId },
      latestRevision: { integerValue: revision },
      totalSp: { integerValue: String(body.total_sp) },
      skillCount: { integerValue: String(body.skills.length) },
      skillsStatus: { stringValue: 'available' },
      queueStatus: { stringValue: queueResult.status },
      queueScopeStatus: { stringValue: queueScopeStatus },
      attributesStatus: { stringValue: attributesResult.status },
      attributesScopeStatus: { stringValue: attributesScopeStatus },
      connectionStatus: { stringValue: 'connected' },
      ...(queueResult.status === 'available' ? { queueCount: { integerValue: String(queueResult.body.length) } } : {}),
      syncedAt: { timestampValue: new Date().toISOString() },
      ...syncMetadataFields_('success', syncAttemptAt)
    } }), muteHttpExceptions: true });
    if (characterWrite.getResponseCode() < 200 || characterWrite.getResponseCode() >= 300) throw new Error(`Firestore character index write failed with status ${characterWrite.getResponseCode()}`);
    const result = {
      characterId,
      revision,
      totalSp: body.total_sp,
      skillCount: body.skills.length,
      queueCount: queueResult.status === 'available' ? queueResult.body.length : null,
      queueStatus: queueResult.status,
      queueHttpStatus: queueResult.httpStatus,
      queueScopeStatus,
      attributesStatus: attributesResult.status,
      attributesHttpStatus: attributesResult.httpStatus,
      attributesScopeStatus,
      cache: {
        skills: skillsResult.cacheState,
        queue: queueResult.cacheState,
        attributes: attributesResult.cacheState
      },
      path
    };
    console.log(JSON.stringify(result));
    return result;
  } catch (error) {
    if (characterId) {
      try {
        writeCharacterSyncFailure_(characterId, syncAttemptAt);
      } catch (metadataError) {
        console.error('Unable to persist sync failure status');
      }
    }
    throw error;
  } finally {
    lock.releaseLock();
  }
}

function syncMetadataFields_(status, attemptedAt) {
  if (!['success', 'failed'].includes(status)) throw new Error('Invalid sync status');
  return {
    lastSyncAttemptAt: { timestampValue: attemptedAt },
    lastSyncStatus: { stringValue: status },
  };
}

function writeCharacterSyncFailure_(characterId, attemptedAt) {
  const { projectId, ownerUid } = firestoreConfig_();
  const query = '?currentDocument.exists=true&updateMask.fieldPaths=lastSyncAttemptAt&updateMask.fieldPaths=lastSyncStatus';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/owners/${ownerUid}/characters/${characterId}${query}`;
  const response = UrlFetchApp.fetch(url, {
    method: 'patch',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
    payload: JSON.stringify({ fields: syncMetadataFields_('failed', attemptedAt) }),
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) throw new Error('Firestore sync failure status write failed');
}

function disconnectEveCharacter(requestedCharacterId) {
  const characterId = normalizeCharacterId_(requestedCharacterId);
  if (!characterId) throw new Error('Missing EVE character ID');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const properties = PropertiesService.getScriptProperties();
    // Mark the index first so a Firestore failure does not silently remove a
    // token while leaving the browser unaware of the disconnected state.
    writeCharacterConnectionStatus_(characterId, 'disconnected');
    // Delete only the requested character's refresh token. A legacy token is
    // removed only when its active character identity is known to match.
    disconnectEveTokenProperties_(properties, characterId);
    return { characterId, status: 'disconnected' };
  } finally {
    lock.releaseLock();
  }
}

function disconnectEveTokenProperties_(properties, characterId) {
  const normalizedCharacterId = normalizeCharacterId_(characterId);
  if (!normalizedCharacterId) throw new Error('Missing EVE character ID');
  const removedKeys = [];
  const scopedKey = eveRefreshTokenKey_(normalizedCharacterId);
  if (properties.getProperty(scopedKey)) {
    properties.deleteProperty(scopedKey);
    removedKeys.push(scopedKey);
  }
  const activeCharacterId = normalizeCharacterId_(properties.getProperty('EVE_ACTIVE_CHARACTER_ID'));
  if (activeCharacterId === normalizedCharacterId) {
    properties.deleteProperty('EVE_ACTIVE_CHARACTER_ID');
    if (properties.getProperty('EVE_REFRESH_TOKEN')) {
      properties.deleteProperty('EVE_REFRESH_TOKEN');
      removedKeys.push('EVE_REFRESH_TOKEN');
    }
  }
  return removedKeys;
}

function writeCharacterConnectionStatus_(characterId, status) {
  if (!['connected', 'disconnected'].includes(status)) throw new Error('Invalid connection status');
  const { projectId, ownerUid } = firestoreConfig_();
  const query = '?currentDocument.exists=true&updateMask.fieldPaths=connectionStatus';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/owners/${ownerUid}/characters/${characterId}${query}`;
  const response = UrlFetchApp.fetch(url, {
    method: 'patch',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
    payload: JSON.stringify({ fields: { connectionStatus: { stringValue: status } } }),
    muteHttpExceptions: true,
  });
  // A token can be disconnected before the first successful sync, so a
  // missing character index is harmless; other Firestore failures are not.
  if (response.getResponseCode() === 404) return false;
  if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) throw new Error('Firestore connection status write failed');
  return true;
}

function escapeHtml_(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function eveCharacterId_(accessToken) {
  // This helper extracts the EVE subject used for routing. It does not verify
  // JWT signatures; cryptographic token verification remains a separate O01 hardening task.
  const claims = decodeJwtPayload_(accessToken);
  const subject = claims.sub;
  const characterId = subject?.startsWith('CHARACTER:EVE:') ? subject.slice('CHARACTER:EVE:'.length) : null;
  if (!/^\d+$/.test(characterId || '')) throw new Error('EVE token did not identify a character');
  return characterId;
}

function fetchEsiJson_(path, accessToken, properties, characterId, refreshState) {
  const result = fetchEsiJsonWithRefresh_(path, accessToken, properties, characterId, refreshState);
  if (result.status < 200 || result.status >= 300) throw new Error(esiFailureMessage_(result.status, result.headers));
  return result;
}

function fetchOptionalEsiJson_(path, accessToken, properties, characterId, refreshState) {
  const result = fetchEsiJsonWithRefresh_(path, accessToken, properties, characterId, refreshState);
  const status = optionalEsiStatus_(result.status);
  if (status === 'available') {
    return { status, body: result.body, cacheState: result.cacheState, httpStatus: result.status, accessToken: result.accessToken };
  }
  if (status === 'denied-scope' || status === 'unavailable') {
    return { status, body: null, cacheState: 'unavailable', httpStatus: result.status, accessToken: result.accessToken };
  }
  console.error(`Optional ESI request failed: ${esiFailureMessage_(result.status, result.headers)}`);
  return { status, body: null, cacheState: 'error', httpStatus: result.status, accessToken: result.accessToken };
}

function optionalEsiStatus_(status) {
  if (status >= 200 && status < 300) return 'available';
  if (status === 403) return 'denied-scope';
  if (status === 401) return 'unavailable';
  return 'error';
}

function optionalEsiStatusLabel_(status, httpStatus, scope) {
  if (status === 'denied-scope') return `denied-scope (ESI 403; reauthorize ${scope})`;
  if (status === 'unavailable' && httpStatus === 401) return 'unavailable (ESI 401 after token refresh)';
  if (status === 'error' && Number.isInteger(httpStatus)) return `error (ESI ${httpStatus})`;
  return status;
}

function fetchEsiJsonWithRefresh_(path, accessToken, properties, characterId, refreshState) {
  // A sync can call skills, queue, and attributes. Share one refresh attempt
  // across those requests to avoid token-refresh races and repeated OAuth calls.
  let result = fetchEsiJsonWithCache_(path, accessToken);
  if (result.status !== 401 || refreshState.attempted) {
    return { ...result, accessToken };
  }
  refreshState.attempted = true;
  const refreshedAccessToken = refreshEveAccessToken_(properties, characterId);
  if (eveCharacterId_(refreshedAccessToken) !== characterId) throw new Error('EVE token character changed during refresh');
  result = fetchEsiJsonWithCache_(path, refreshedAccessToken);
  return { ...result, accessToken: refreshedAccessToken };
}

function fetchEsiJsonWithCache_(path, accessToken) {
  const cacheKey = esiCacheKey_(path);
  const now = Date.now();
  const cached = readEsiCache_(cacheKey);
  if (cached && cached.freshUntil > now) {
    return { status: 200, body: cached.body, headers: cached.headers || {}, cacheState: 'fresh' };
  }

  const etag = cached?.etag || readEsiEtag_(cacheKey);
  const headers = { Authorization: `Bearer ${accessToken}`, 'User-Agent': ESI_USER_AGENT, 'X-Compatibility-Date': ESI_COMPATIBILITY_DATE };
  if (etag) headers['If-None-Match'] = etag;
  let response = UrlFetchApp.fetch(`${ESI_BASE_URL}${path}`, { method: 'get', headers, muteHttpExceptions: true });
  let status = response.getResponseCode();
  let responseHeaders = response.getHeaders();

  if (status === 304 && cached) {
    storeEsiCache_(cacheKey, cached.body, responseHeaders, cached.etag);
    return { status: 200, body: cached.body, headers: responseHeaders, cacheState: 'validated' };
  }

  if (status === 304) {
    response = UrlFetchApp.fetch(`${ESI_BASE_URL}${path}`, {
      method: 'get',
      headers: { Authorization: `Bearer ${accessToken}`, 'User-Agent': ESI_USER_AGENT, 'X-Compatibility-Date': ESI_COMPATIBILITY_DATE },
      muteHttpExceptions: true
    });
    status = response.getResponseCode();
    responseHeaders = response.getHeaders();
  }

  if (status < 200 || status >= 300) return { status, body: null, headers: responseHeaders, cacheState: 'network' };
  const body = JSON.parse(response.getContentText());
  storeEsiCache_(cacheKey, body, responseHeaders);
  return { status, body, headers: responseHeaders, cacheState: 'refreshed' };
}

function esiCacheKey_(path) {
  return `${ESI_CACHE_KEY_PREFIX}-${ESI_COMPATIBILITY_DATE}-${path.replace(/[^A-Za-z0-9_-]/g, '_')}`;
}

function esiEtagPropertyKey_(cacheKey) {
  return `EVE_ESI_ETAG_${cacheKey}`;
}

function readEsiEtag_(cacheKey) {
  return PropertiesService.getScriptProperties().getProperty(esiEtagPropertyKey_(cacheKey));
}

function readEsiCache_(cacheKey) {
  const value = CacheService.getScriptCache().get(cacheKey);
  if (!value) return null;
  try {
    const cached = JSON.parse(value);
    return cached && cached.body !== undefined ? cached : null;
  } catch (error) {
    return null;
  }
}

function storeEsiCache_(cacheKey, body, responseHeaders, previousEtag) {
  const cacheControl = responseHeader_(responseHeaders, 'cache-control');
  const etag = responseHeader_(responseHeaders, 'etag') || previousEtag || '';
  const properties = PropertiesService.getScriptProperties();
  if (!etag || cacheControl.toLowerCase().includes('no-store')) {
    properties.deleteProperty(esiEtagPropertyKey_(cacheKey));
  } else {
    properties.setProperty(esiEtagPropertyKey_(cacheKey), etag);
  }
  if (cacheControl.toLowerCase().includes('no-store')) {
    CacheService.getScriptCache().remove(cacheKey);
    return;
  }

  const cachedAt = Date.now();
  const maxAge = cacheControlMaxAgeSeconds_(cacheControl);
  const record = {
    body,
    etag: etag || null,
    headers: { 'cache-control': cacheControl, etag: etag || null },
    freshUntil: maxAge === null ? 0 : cachedAt + maxAge * 1000
  };
  const serialized = JSON.stringify(record);
  if (serialized.length > ESI_CACHE_BODY_MAX_BYTES) {
    CacheService.getScriptCache().remove(cacheKey);
    return;
  }
  const ttl = Math.max(1, Math.min(maxAge === null ? ESI_CACHE_DEFAULT_TTL_SECONDS : maxAge || ESI_CACHE_DEFAULT_TTL_SECONDS, ESI_CACHE_MAX_TTL_SECONDS));
  CacheService.getScriptCache().put(cacheKey, serialized, ttl);
}

function cacheControlMaxAgeSeconds_(cacheControl) {
  const match = cacheControl.match(/(?:^|,)\s*max-age\s*=\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}

function responseHeader_(headers, name) {
  const key = Object.keys(headers || {}).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  if (!key) return '';
  const value = headers[key];
  return Array.isArray(value) ? String(value[0] || '') : String(value || '');
}

function retryAfterSeconds_(status, headers) {
  const headerName = status === 420 ? 'x-esi-error-limit-reset' : 'retry-after';
  const value = Number(responseHeader_(headers, headerName));
  return Number.isInteger(value) && value >= 0 ? value : null;
}

function esiFailureMessage_(status, headers) {
  const retryAfter = retryAfterSeconds_(status, headers);
  if (status === 401) return 'ESI rejected the access token after one refresh attempt';
  if (status === 403) return 'ESI denied the requested scope';
  if (status === 420) return `ESI error limit active${retryAfter === null ? '' : `; retry after ${retryAfter}s`}`;
  if (status === 429) return `ESI rate limit active${retryAfter === null ? '' : `; retry after ${retryAfter}s`}`;
  if (status >= 500) return `ESI temporarily unavailable with status ${status}`;
  return `ESI request failed with status ${status}`;
}

function attributesAreValid_(attributes) {
  return attributes && ['charisma', 'intelligence', 'memory', 'perception', 'willpower'].every((key) => Number.isInteger(attributes[key]));
}

function skillsAreValid_(skills) {
  return Array.isArray(skills) && skills.every((skill) => skill && Number.isInteger(skill.skill_id)
    && [skill.trained_skill_level, skill.active_skill_level].every((level) => level == null || (Number.isInteger(level) && level >= 0 && level <= 5))
    && (skill.skillpoints_in_skill == null || (Number.isInteger(skill.skillpoints_in_skill) && skill.skillpoints_in_skill >= 0)));
}

function skillFirestoreValue_(skill) {
  return { mapValue: { fields: {
    skillId: { integerValue: String(skill.skill_id) },
    trainedLevel: integerOrNullFirestoreValue_(skill.trained_skill_level),
    activeLevel: integerOrNullFirestoreValue_(skill.active_skill_level),
    skillPoints: integerOrNullFirestoreValue_(skill.skillpoints_in_skill)
  } } };
}

function queueIsValid_(queue) {
  return Array.isArray(queue) && queue.every((entry) => entry && Number.isInteger(entry.queue_position) && Number.isInteger(entry.skill_id) && Number.isInteger(entry.finished_level));
}

function queueEntryFirestoreValue_(entry) {
  const fields = {
    queuePosition: { integerValue: String(entry.queue_position) },
    skillId: { integerValue: String(entry.skill_id) },
    finishedLevel: { integerValue: String(entry.finished_level) }
  };
  [['startDate', 'start_date'], ['finishDate', 'finish_date']].forEach(([target, source]) => {
    if (typeof entry[source] === 'string') fields[target] = { stringValue: entry[source] };
  });
  [['levelEndSp', 'level_end_sp'], ['levelStartSp', 'level_start_sp'], ['trainingStartSp', 'training_start_sp']].forEach(([target, source]) => {
    if (Number.isInteger(entry[source])) fields[target] = { integerValue: String(entry[source]) };
  });
  return { mapValue: { fields } };
}

function attributesFirestoreValue_(attributes) {
  const fields = {};
  ['charisma', 'intelligence', 'memory', 'perception', 'willpower', 'bonus_remaps'].forEach((key) => {
    if (Number.isInteger(attributes[key])) fields[key] = { integerValue: String(attributes[key]) };
  });
  [['accruedRemapCooldownDate', 'accrued_remap_cooldown_date'], ['lastRemapDate', 'last_remap_date']].forEach(([target, source]) => {
    if (typeof attributes[source] === 'string') fields[target] = { stringValue: attributes[source] };
  });
  return { mapValue: { fields } };
}

function integerOrNullFirestoreValue_(value) {
  return Number.isInteger(value) ? { integerValue: String(value) } : { nullValue: 'NULL_VALUE' };
}

function refreshEveAccessToken_(properties, requestedCharacterId) {
  const clientId = properties.getProperty('EVE_CLIENT_ID');
  const clientSecret = properties.getProperty('EVE_CLIENT_SECRET');
  const tokenKey = refreshTokenPropertyKey_(properties, requestedCharacterId);
  const refreshToken = properties.getProperty(tokenKey);
  if (!clientId || !clientSecret || !refreshToken) throw new Error('Missing EVE token configuration');
  // EVE may rotate the refresh token. Persist only the replacement refresh token
  // under the same character key; access tokens remain in memory for this call.
  const response = UrlFetchApp.fetch('https://login.eveonline.com/v2/oauth/token', {
    method: 'post',
    contentType: 'application/x-www-form-urlencoded',
    headers: { Authorization: `Basic ${Utilities.base64Encode(`${clientId}:${clientSecret}`)}` },
    payload: { grant_type: 'refresh_token', refresh_token: refreshToken },
    muteHttpExceptions: true
  });
  if (response.getResponseCode() !== 200) throw new Error(`EVE token refresh failed with status ${response.getResponseCode()}`);
  const token = JSON.parse(response.getContentText());
  if (!token.access_token) throw new Error('EVE token refresh response did not include an access token');
  if (token.refresh_token) properties.setProperty(tokenKey, token.refresh_token);
  if (typeof token.scope === 'string') properties.setProperty('EVE_LAST_GRANTED_SCOPES', token.scope);
  return token.access_token;
}

function normalizeCharacterId_(value) {
  if (value == null || value === '') return null;
  const characterId = String(value);
  if (!/^\d+$/.test(characterId)) throw new Error('Invalid EVE character ID');
  return characterId;
}

function eveRefreshTokenKey_(characterId) {
  const normalizedCharacterId = normalizeCharacterId_(characterId);
  if (!normalizedCharacterId) throw new Error('Missing EVE character ID');
  return `EVE_REFRESH_TOKEN_${normalizedCharacterId}`;
}

function authorizedCharacterTokenIds_(properties) {
  return Object.keys(properties.getProperties())
    .map((key) => key.match(/^EVE_REFRESH_TOKEN_(\d+)$/)?.[1])
    .filter(Boolean);
}

function refreshTokenPropertyKey_(properties, requestedCharacterId) {
  const normalizedRequestedCharacterId = normalizeCharacterId_(requestedCharacterId);
  if (normalizedRequestedCharacterId) {
    const requestedKey = eveRefreshTokenKey_(normalizedRequestedCharacterId);
    // A legacy single-token property is a compatibility fallback only when it
    // cannot be confused with a different explicitly requested character.
    if (properties.getProperty(requestedKey) || !properties.getProperty('EVE_REFRESH_TOKEN')) return requestedKey;
    const activeCharacterId = normalizeCharacterId_(properties.getProperty('EVE_ACTIVE_CHARACTER_ID'));
    if (!activeCharacterId || activeCharacterId === normalizedRequestedCharacterId) return 'EVE_REFRESH_TOKEN';
    return requestedKey;
  }
  const activeCharacterId = normalizeCharacterId_(properties.getProperty('EVE_ACTIVE_CHARACTER_ID'));
  if (activeCharacterId && properties.getProperty(eveRefreshTokenKey_(activeCharacterId))) return eveRefreshTokenKey_(activeCharacterId);
  return 'EVE_REFRESH_TOKEN';
}

function migrateLegacyRefreshToken_(properties, characterId) {
  const tokenKey = eveRefreshTokenKey_(characterId);
  const legacyToken = properties.getProperty('EVE_REFRESH_TOKEN');
  // Preserve existing installations by copying the old single-character token
  // into its character-scoped key. The legacy value is left intact for rollback.
  if (legacyToken && !properties.getProperty(tokenKey)) properties.setProperty(tokenKey, legacyToken);
  if (!properties.getProperty('EVE_ACTIVE_CHARACTER_ID')) properties.setProperty('EVE_ACTIVE_CHARACTER_ID', characterId);
}

function decodeJwtPayload_(token) {
  // EVE returns JWT access tokens, so the payload supplies the subject, name,
  // and advertised scopes used by the adapter. This is not signature validation.
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('EVE access token is not a JWT');
  return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[1])).getDataAsString());
}

function eveGrantedScopes_(claims) {
  return Array.isArray(claims?.scp) ? claims.scp.filter((scope) => typeof scope === 'string') : [];
}

function scopeStatus_(claims, scope) {
  if (!Array.isArray(claims?.scp)) return 'unknown';
  return eveGrantedScopes_(claims).includes(scope) ? 'granted' : 'not-granted';
}


function firestoreConfig_() {
  const properties = PropertiesService.getScriptProperties();
  // FIREBASE_PROJECT_ID is the string ID (for example, eve-career-manager), not the numeric project number.
  const projectId = properties.getProperty('FIREBASE_PROJECT_ID');
  const ownerUid = properties.getProperty('OWNER_UID');
  if (!projectId || !ownerUid) {
    throw new Error('Missing private Firebase project configuration');
  }
  return { projectId, ownerUid };
}

function documentPath_(uid, collection, documentId) {
  const { ownerUid } = firestoreConfig_();
  if (uid !== ownerUid || !ALLOWED_COLLECTIONS.includes(collection)) {
    throw new Error('Firestore path is not allowlisted');
  }
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(documentId)) {
    throw new Error('Invalid document ID');
  }
  return `owners/${ownerUid}/${collection}/${documentId}`;
}

function writeSyntheticSnapshot() {
  const { projectId, ownerUid } = firestoreConfig_();
  const revision = 'synthetic-phase1';
  const path = documentPath_(ownerUid, 'snapshots', revision);
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${path}`;
  const payload = {
    fields: {
      source: { stringValue: 'synthetic-test' },
      revision: { stringValue: revision },
      skillCount: { integerValue: '0' }
    }
  };
  const response = UrlFetchApp.fetch(url, {
    method: 'patch',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  const status = response.getResponseCode();
  if (status < 200 || status >= 300) {
    const detail = response.getContentText().slice(0, 500);
    throw new Error(`Firestore synthetic write failed with status ${status}: ${detail}`);
  }
  return { status, path };
}

function deleteSyntheticSnapshot() {
  const { projectId, ownerUid } = firestoreConfig_();
  const revision = 'synthetic-phase1';
  const path = documentPath_(ownerUid, 'snapshots', revision);
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${path}`;
  const response = UrlFetchApp.fetch(url, {
    method: 'delete',
    headers: { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` },
    muteHttpExceptions: true
  });
  const status = response.getResponseCode();
  if (status < 200 || status >= 300) {
    const detail = response.getContentText().slice(0, 500);
    throw new Error(`Firestore synthetic delete failed with status ${status}: ${detail}`);
  }
  return { status, path };
}
