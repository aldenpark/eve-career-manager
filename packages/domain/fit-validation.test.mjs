import assert from 'node:assert/strict'
import { validateFitResources } from './fit-validation.mjs'

const ship = { fitting: { cpuOutput: 100, powergridOutput: 50, calibration: 400, highSlots: 2, mediumSlots: 2, lowSlots: 2, rigSlots: 2, turretHardpoints: 2, launcherHardpoints: 2 } }
const completeModules = [
  { fitting: { cpuUsage: 25, powergridUsage: 10, calibrationCost: 100 }, slot: 'high', requiresTurretHardpoint: true, requiresLauncherHardpoint: false },
  { fitting: { cpuUsage: 15, powergridUsage: 20, calibrationCost: 50 }, slot: 'medium', requiresTurretHardpoint: false, requiresLauncherHardpoint: false },
]

const withinLimits = validateFitResources(ship, completeModules)
assert.equal(withinLimits.status, 'within-limits')
assert.deepEqual(withinLimits.resources.cpu, { capacity: 100, used: 40, remaining: 60, status: 'within' })
assert.deepEqual(withinLimits.resources.powergrid, { capacity: 50, used: 30, remaining: 20, status: 'within' })
assert.deepEqual(withinLimits.resources.calibration, { capacity: 400, used: 150, remaining: 250, status: 'within' })
assert.equal(withinLimits.structure.status, 'within-limits')
assert.equal(withinLimits.structure.slots.high.used, 1)
assert.equal(withinLimits.structure.hardpoints.turret.used, 1)

const quantityFit = validateFitResources(ship, [{ ...completeModules[0], quantity: 2 }])
assert.equal(quantityFit.resources.cpu.used, 50)
assert.equal(quantityFit.structure.slots.high.used, 2)
assert.equal(quantityFit.structure.hardpoints.turret.used, 2)

const exceeded = validateFitResources(ship, [{ fitting: { cpuUsage: 101, powergridUsage: 1, calibrationCost: 1 }, slot: 'high', requiresTurretHardpoint: true, requiresLauncherHardpoint: false }, { fitting: { cpuUsage: 0, powergridUsage: 1, calibrationCost: 1 }, slot: 'high', requiresTurretHardpoint: false, requiresLauncherHardpoint: false }, { fitting: { cpuUsage: 0, powergridUsage: 1, calibrationCost: 1 }, slot: 'high', requiresTurretHardpoint: false, requiresLauncherHardpoint: false }])
assert.equal(exceeded.status, 'exceeded')
assert.equal(exceeded.resources.cpu.status, 'exceeded')
assert.equal(exceeded.resources.cpu.remaining, -1)
assert.equal(exceeded.structure.slots.high.status, 'exceeded')

const missingCalibration = validateFitResources(ship, [{ fitting: { cpuUsage: 10, powergridUsage: 1, calibrationCost: null }, slot: 'medium', requiresTurretHardpoint: false, requiresLauncherHardpoint: false }])
assert.equal(missingCalibration.status, 'unknown')
assert.equal(missingCalibration.resources.cpu.status, 'within')
assert.equal(missingCalibration.resources.powergrid.status, 'within')
assert.deepEqual(missingCalibration.resources.calibration, { capacity: 400, used: null, remaining: null, status: 'unknown' })

const missingCapacity = validateFitResources({ fitting: { cpuOutput: null, powergridOutput: 50, calibration: 400, highSlots: 2, mediumSlots: 2, lowSlots: 2, rigSlots: 2, turretHardpoints: 2, launcherHardpoints: 2 } }, completeModules)
assert.equal(missingCapacity.resources.cpu.status, 'unknown')
assert.equal(missingCapacity.status, 'unknown')

assert.equal(validateFitResources(ship, []).status, 'within-limits')
assert.equal(validateFitResources(ship, [{ fitting: { cpuUsage: 1, powergridUsage: 1, calibrationCost: 1 }, slot: null, requiresTurretHardpoint: false, requiresLauncherHardpoint: false }]).structure.status, 'unknown')

console.log('Fit resource validation fixtures passed')
