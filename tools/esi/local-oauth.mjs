import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { URL, URLSearchParams } from 'node:url'

const envText = await readFile('.env.local', 'utf8')
const env = Object.fromEntries(envText.split(/\r?\n/).filter((line) => line && !line.startsWith('#')).map((line) => {
  const index = line.indexOf('=')
  return [line.slice(0, index), line.slice(index + 1).replace(/^['"]|['"]$/g, '')]
}))
const clientId = env.EVE_CLIENT_ID
const clientSecret = env.EVE_CLIENT_SECRET
const redirectUri = 'http://localhost:8787/callback'
if (!clientId || !clientSecret) throw new Error('EVE_CLIENT_ID or EVE_CLIENT_SECRET missing from .env.local')
if (env.EVE_REDIRECT_URI && env.EVE_REDIRECT_URI !== redirectUri) throw new Error('Register http://localhost:8787/callback and set EVE_REDIRECT_URI to it before testing')

const state = crypto.randomUUID()
const authorizeUrl = new URL('https://login.eveonline.com/v2/oauth/authorize')
authorizeUrl.search = new URLSearchParams({ response_type: 'code', redirect_uri: redirectUri, client_id: clientId, scope: 'esi-skills.read_skills.v1', state }).toString()

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, redirectUri)
  if (url.pathname !== '/callback') { response.writeHead(404); response.end(); return }
  if (url.searchParams.get('state') !== state) { response.writeHead(400); response.end('Invalid state'); server.close(); return }
  const tokenResponse = await fetch('https://login.eveonline.com/v2/oauth/token', {
    method: 'POST',
    headers: { authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: redirectUri }),
  })
  const body = await tokenResponse.json()
  if (!tokenResponse.ok) throw new Error(`Token exchange failed: ${tokenResponse.status}`)
  console.log(`OAuth success: access token received (${body.expires_in}s), refresh token received: ${Boolean(body.refresh_token)}`)
  response.end('EVE OAuth succeeded. You may close this tab.')
  server.close()
})
server.listen(8787, '127.0.0.1', () => console.log(`Open this URL to complete local EVE login:\n${authorizeUrl}`))
