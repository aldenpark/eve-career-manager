const ESI_ORIGIN = 'https://esi.evetech.net'
const COMPATIBILITY_DATE = '2026-12-20'

export function buildEsiRequest(path, query = {}) {
  if (!path.startsWith('/')) throw new Error('ESI path must start with /')
  if (path.includes('://') || path.includes('..')) throw new Error('Invalid ESI path')
  const url = new URL(`${ESI_ORIGIN}${path}`)
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, String(value))
  return {
    url: url.toString(),
    headers: { 'X-Compatibility-Date': COMPATIBILITY_DATE },
  }
}
