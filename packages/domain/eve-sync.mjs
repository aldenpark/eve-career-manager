const APPS_SCRIPT_HOST = 'script.google.com'
const SYNC_REQUEST_ID_PATTERN = /^[A-Za-z0-9-]{1,128}$/

// Build the browser handoff only. Apps Script owns OAuth, token storage, ESI
// calls, and Firestore writes; this URL must never carry a credential.
function parseAppsScriptUrl(configuredUrl) {
  if (!configuredUrl) throw new Error('EVE sync URL is not configured.')

  let url
  try {
    url = new URL(configuredUrl)
  } catch {
    throw new Error('EVE sync URL is invalid.')
  }

  if (url.protocol !== 'https:' || url.hostname !== APPS_SCRIPT_HOST || !url.pathname.startsWith('/macros/s/')) {
    throw new Error('EVE sync URL must be an HTTPS Apps Script deployment URL.')
  }

  return url
}

export function buildEveSyncUrl(configuredUrl, characterId, requestId) {
  const url = parseAppsScriptUrl(configuredUrl)

  url.searchParams.set('action', 'sync')
  if (characterId != null) {
    if (!/^\d+$/.test(String(characterId))) throw new Error('EVE character ID must be numeric.')
    url.searchParams.set('characterId', String(characterId))
  }
  if (requestId != null) {
    if (!SYNC_REQUEST_ID_PATTERN.test(String(requestId))) throw new Error('EVE sync request ID is invalid.')
    url.searchParams.set('requestId', String(requestId))
  }
  return url.toString()
}

export function parseEveSyncMessage(value) {
  if (value == null || typeof value !== 'object') return null
  const message = value
  if (message.type !== 'eve-sync-result' || !['success', 'failed'].includes(message.status)) return null
  if (typeof message.requestId !== 'string' || !SYNC_REQUEST_ID_PATTERN.test(message.requestId)) return null
  if (message.characterId != null && !/^\d+$/.test(String(message.characterId))) return null
  return {
    status: message.status,
    requestId: message.requestId,
    characterId: message.characterId == null ? null : String(message.characterId),
  }
}

// A popup can close before its cross-window message reaches the opener. The
// owner-scoped character metadata is the safe fallback because it contains only
// the sync outcome and timestamp, never EVE credentials or private skill data.
export function recoverClosedSyncResult(lastSyncStatus, lastSyncAttemptAtMillis, startedAtMillis) {
  if (!['success', 'failed'].includes(lastSyncStatus)) return null
  if (!Number.isFinite(lastSyncAttemptAtMillis) || !Number.isFinite(startedAtMillis)) return null
  return lastSyncAttemptAtMillis >= startedAtMillis ? lastSyncStatus : null
}

export function buildEveManagementUrl(configuredUrl) {
  const url = parseAppsScriptUrl(configuredUrl)
  url.searchParams.set('action', 'manage')
  url.searchParams.delete('characterId')
  return url.toString()
}
