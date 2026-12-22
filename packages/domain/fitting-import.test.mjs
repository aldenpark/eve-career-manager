import assert from 'node:assert/strict'
import { parseEftFit } from './fitting-import.mjs'

const example = `[Heron Navy Issue, Deepflow Rift Dredger]
Inertial Stabilizers II
Inertial Stabilizers II /offline

Scan Pinpointing Array II
Scan Rangefinding Array II

Small Tractor Beam II
Core Probe Launcher II

Small Gravity Capacitor Upgrade II
Small Core Defense Field Extender I

Sisters Core Scanner Probe x8`

const parsed = parseEftFit(example)
assert.equal(parsed.status, 'partial')
assert.equal(parsed.hullName, 'Heron Navy Issue')
assert.equal(parsed.fittingName, 'Deepflow Rift Dredger')
assert.deepEqual(parsed.slots.low, [
  { name: 'Inertial Stabilizers II', quantity: 1, offline: false },
  { name: 'Inertial Stabilizers II', quantity: 1, offline: true },
])
assert.equal(parsed.slots.medium[0].name, 'Scan Pinpointing Array II')
assert.equal(parsed.slots.high[1].name, 'Core Probe Launcher II')
assert.equal(parsed.slots.rig.length, 2)
assert.deepEqual(parsed.unclassifiedItems, [{ name: 'Sisters Core Scanner Probe', quantity: 8, offline: false }])
assert.match(parsed.warnings.join(' '), /ambiguous/i)
assert.equal(parsed.provenance, 'user-entered')

const explicit = parseEftFit(`[Venture, Empty slots]
[Empty low slot]

[Empty med slot]

Miner II

Small Core Defense Field Extender I

Mining Drone I x2

Tritanium x42`)
assert.equal(explicit.slots.low.length, 0)
assert.equal(explicit.slots.medium.length, 0)
assert.equal(explicit.slots.high[0].name, 'Miner II')
assert.deepEqual(explicit.drones, [{ name: 'Mining Drone I', quantity: 2, offline: false }])
assert.deepEqual(explicit.cargo, [{ name: 'Tritanium', quantity: 42, offline: false }])
assert.equal(explicit.status, 'parsed')

assert.equal(parseEftFit('').status, 'invalid')
assert.match(parseEftFit('Heron, fit').warnings[0], /First line/)
assert.equal(parseEftFit(null).status, 'invalid')

console.log('EFT fitting import fixtures passed')

