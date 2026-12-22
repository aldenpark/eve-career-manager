import assert from 'node:assert/strict'
import { validateFitResources } from './fit-validation.mjs'

const ship = { fitting: { cpuOutput: 100, powergridOutput: 50, calibration: 400 } }
const completeModules = [
  { fitting: { cpuUsage: 25, powergridUsage: 10, calibrationCost: 100 } },
  { fitting: { cpuUsage: 15, powergridUsage: 20, calibrationCost: 50 } },
]

const withinLimits = validateFitResources(ship, completeModules)
assert.equal(withinLimits.status, 'within-limits')
assert.deepEqual(withinLimits.resources.cpu, { capacity: 100, used: 40, remaining: 60, status: 'within' })
assert.deepEqual(withinLimits.resources.powergrid, { capacity: 50, used: 30, remaining: 20, status: 'within' })
assert.deepEqual(withinLimits.resources.calibration, { capacity: 400, used: 150, remaining: 250, status: 'within' })

const exceeded = validateFitResources(ship, [{ fitting: { cpuUsage: 101, powergridUsage: 1, calibrationCost: 1 } }])
assert.equal(exceeded.status, 'exceeded')
assert.equal(exceeded.resources.cpu.status, 'exceeded')
assert.equal(exceeded.resources.cpu.remaining, -1)

const missingCalibration = validateFitResources(ship, [{ fitting: { cpuUsage: 10, powergridUsage: 1, calibrationCost: null } }])
assert.equal(missingCalibration.status, 'unknown')
assert.equal(missingCalibration.resources.cpu.status, 'within')
assert.equal(missingCalibration.resources.powergrid.status, 'within')
assert.deepEqual(missingCalibration.resources.calibration, { capacity: 400, used: null, remaining: null, status: 'unknown' })

const missingCapacity = validateFitResources({ fitting: { cpuOutput: null, powergridOutput: 50, calibration: 400 } }, completeModules)
assert.equal(missingCapacity.resources.cpu.status, 'unknown')
assert.equal(missingCapacity.status, 'unknown')

assert.equal(validateFitResources(ship, []).status, 'within-limits')

console.log('Fit resource validation fixtures passed')
