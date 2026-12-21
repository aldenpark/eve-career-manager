import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const catalog = JSON.parse(await readFile('data/curated/academy-activities.json', 'utf8'))
assert.equal(catalog.schemaVersion, 1)
assert.equal(catalog.entries.length, 12)
assert.ok(catalog.entries.every((entry) => entry.sourceKind === 'official-academy' && entry.sourceUrl.startsWith('https://')))
assert.deepEqual([...new Set(catalog.entries.map((entry) => entry.career))].sort(), ['enforcer', 'explorer', 'industrialist', 'soldier-of-fortune'])
assert.equal(new Set(catalog.entries.map((entry) => entry.id)).size, catalog.entries.length)
assert.ok(catalog.entries.every((entry) => entry.label.trim().length > 0))
console.log('Academy taxonomy fixture passed')
