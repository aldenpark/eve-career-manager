import assert from 'node:assert/strict'
import { buildEsiRequest } from './esi-request.mjs'

const request = buildEsiRequest('/characters/90000001/skills/', { datasource: 'tranquility' })
assert.equal(request.url, 'https://esi.evetech.net/characters/90000001/skills/?datasource=tranquility')
assert.equal(request.headers['X-Compatibility-Date'], '2026-12-20')
assert.throws(() => buildEsiRequest('characters/1'), /start with/)
assert.throws(() => buildEsiRequest('/../secret'), /Invalid/)
console.log('ESI request fixtures passed')
