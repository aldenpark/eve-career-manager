const APPS_SCRIPT_HOST = 'script.google.com'

// Build browser handoffs only. Apps Script owns OAuth, token storage, ESI calls,
// and Firestore writes; these URLs must never carry a credential.
export function buildEveActionUrl(configuredUrl, action, characterId) {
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

  if (!['authorize', 'disconnect', 'sync'].includes(action)) throw new Error('EVE action is not supported.')
  url.searchParams.set('action', action)
  if (characterId != null) {
    if (!/^\d+$/.test(String(characterId))) throw new Error('EVE character ID must be numeric.')
    url.searchParams.set('characterId', String(characterId))
  }
  return url.toString()
}

export function buildEveSyncUrl(configuredUrl, characterId) {
  return buildEveActionUrl(configuredUrl, 'sync', characterId)
}

export function buildEveAuthorizeUrl(configuredUrl) {
  return buildEveActionUrl(configuredUrl, 'authorize')
}

export function buildEveDisconnectUrl(configuredUrl, characterId) {
  return buildEveActionUrl(configuredUrl, 'disconnect', characterId)
}
