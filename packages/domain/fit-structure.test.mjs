import assert from 'node:assert/strict'
import { evaluateFitStructure, moduleSlotType } from './fit-structure.mjs'

assert.equal(moduleSlotType([{ effectId: 13 }]), 'medium')
assert.equal(moduleSlotType([{ effectId: 2663 }]), 'rig')
assert.equal(moduleSlotType([{ effectId: 999999 }]), null)

const ship = { cpuOutput: 100, powergridOutput: 50, calibration: 100, highSlots: 2, mediumSlots: 1, lowSlots: 1, rigSlots: 1, turretHardpoints: 2, launcherHardpoints: 1 }
const valid = evaluateFitStructure(ship, [
  { name: 'Railgun', slotType: 'high', hardpointType: 'turret', quantity: 2, fitting: { cpuUsage: 20, powergridUsage: 10, calibrationCost: 0 } },
  { name: 'Afterburner', effects: [{ effectId: 13 }], fitting: { cpuUsage: 10, powergridUsage: 5, calibrationCost: 0 } },
  { name: 'Rig', effects: [{ effectId: 2663 }], fitting: { cpuUsage: 0, powergridUsage: 0, calibrationCost: 50 } },
])
assert.equal(valid.status, 'valid')
assert.deepEqual(valid.slotCounts, { high: 2, medium: 1, low: 0, rig: 1 })
assert.deepEqual(valid.totals, { cpu: 50, powergrid: 25, calibration: 50 })

const invalid = evaluateFitStructure({ ...ship, highSlots: 1, cpuOutput: 30 }, [
  { name: 'Railguns', slotType: 'high', hardpointType: 'turret', quantity: 2, fitting: { cpuUsage: 20, powergridUsage: 10, calibrationCost: 0 } },
])
assert.equal(invalid.status, 'invalid')
assert.match(invalid.failures.join(' '), /high slots exceed/)
assert.match(invalid.failures.join(' '), /CPU exceeds/)

const unknown = evaluateFitStructure(ship, [{ name: 'Unclassified module', fitting: { cpuUsage: null, powergridUsage: 1, calibrationCost: 0 } }])
assert.equal(unknown.status, 'unknown')
assert.match(unknown.unknowns.join(' '), /Unclassified module slot/)
assert.match(unknown.unknowns.join(' '), /Unclassified module CPU/)

const missingHardpoint = evaluateFitStructure({ ...ship, turretHardpoints: null }, [{ name: 'Turret', slotType: 'high', hardpointType: 'turret', fitting: { cpuUsage: 1, powergridUsage: 1, calibrationCost: 0 } }])
assert.equal(missingHardpoint.status, 'unknown')
assert.match(missingHardpoint.unknowns.join(' '), /turret hardpoints/)

console.log('Fit structure fixtures passed')
