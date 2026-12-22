import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

// Exercise clasp startup without credentials or a network call. The override
// replaces only clasp's vulnerable nested Zod; a major-version mismatch must
// not silently break the deployment CLI.
const claspEntry = 'node_modules/@google/clasp/build/src/index.js'
const version = execFileSync(process.execPath, [claspEntry, '--version'], { encoding: 'utf8' }).trim()
assert.match(version, /^3\.4\.1$/)

const help = execFileSync(process.execPath, [claspEntry, 'help'], { encoding: 'utf8' })
assert.match(help, /clasp - The Apps Script CLI/)
assert.match(help, /push/)
assert.match(help, /redeploy/)

console.log('clasp CLI startup passed with the patched nested Zod dependency')
