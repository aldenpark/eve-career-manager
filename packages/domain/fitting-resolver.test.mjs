import assert from 'node:assert/strict'
import { parseEftFit } from './fitting-import.mjs'
import { resolveEftFit } from './fitting-resolver.mjs'

const fit = parseEftFit(`[Heron, Scan fit]\nInertial Stabilizers II\n\nScan Pinpointing Array II\n\nCore Probe Launcher I\n\nSmall Gravity Capacitor Upgrade I`)
const resolved = resolveEftFit(fit, [{ typeId: 8101, name: 'Heron' }], [
  { typeId: 1, name: 'Inertial Stabilizers II' },
  { typeId: 2, name: 'Scan Pinpointing Array II' },
  { typeId: 3, name: 'Core Probe Launcher I' },
  { typeId: 4, name: 'Small Gravity Capacitor Upgrade I' },
])
assert.equal(resolved.status, 'resolved')
assert.equal(resolved.hull.typeId, 8101)
assert.equal(resolved.modules[2].resolution.typeId, 3)
assert.equal(resolved.unresolvedModules, 0)

const partial = resolveEftFit(parseEftFit(`[Heron, Unknown fit]\nMystery Module`), [{ typeId: 8101, name: 'Heron' }], [{ typeId: 1, name: 'Other Module' }])
assert.equal(partial.status, 'partial')
assert.equal(partial.unresolvedModules, 1)
assert.equal(partial.modules[0].resolution.status, 'unknown')

const ambiguous = resolveEftFit(parseEftFit(`[Heron, Ambiguous fit]\nDuplicate Module`), [{ typeId: 8101, name: 'Heron' }], [{ typeId: 1, name: 'Duplicate Module' }, { typeId: 2, name: ' duplicate   module ' }])
assert.equal(ambiguous.modules[0].resolution.status, 'ambiguous')
assert.equal(ambiguous.modules[0].resolution.candidates.length, 2)

console.log('EFT fitting resolver fixtures passed')

