const APPS_SCRIPT_HOST = 'script.google.com'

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

export function buildEveSyncUrl(configuredUrl, characterId) {
  const url = parseAppsScriptUrl(configuredUrl)

  url.searchParams.set('action', 'sync')
  if (characterId != null) {
    if (!/^\d+$/.test(String(characterId))) throw new Error('EVE character ID must be numeric.')
    url.searchParams.set('characterId', String(characterId))
  }
  return url.toString()
}

export function buildEveManagementUrl(configuredUrl) {
  const url = parseAppsScriptUrl(configuredUrl)
  url.searchParams.set('action', 'manage')
  url.searchParams.delete('characterId')
  return url.toString()
}
