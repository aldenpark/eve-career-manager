import assert from 'node:assert/strict'
import { evaluateFitEligibility } from './fit-eligibility.mjs'

const shipFitting = { cpuOutput: 100, powergridOutput: 50, calibration: 100, highSlots: 2, mediumSlots: 1, lowSlots: 1, rigSlots: 1, turretHardpoints: 2, launcherHardpoints: 1 }
const modules = [
  { name: 'Railgun', slotType: 'high', hardpointType: 'turret', fitting: { cpuUsage: 20, powergridUsage: 10, calibrationCost: 0 }, prerequisites: [{ skillId: 3300, skillName: 'Small Hybrid Turret', level: 3 }] },
  { name: 'Afterburner', slotType: 'medium', fitting: { cpuUsage: 10, powergridUsage: 5, calibrationCost: 0 }, prerequisites: [{ skillId: 3301, skillName: 'Afterburner', level: 1 }] },
]

const eligible = evaluateFitEligibility({ shipFitting, modules, skills: [{ skillId: 3300, activeLevel: 3 }, { skillId: 3301, activeLevel: 4 }], skillsComplete: true })
assert.equal(eligible.status, 'eligible')
assert.equal(eligible.fitStatus, 'valid')
assert.deepEqual(eligible.requirements.map((entry) => entry.skillId), [3300, 3301])
assert.equal(evaluateFitEligibility({ shipFitting, modules: [] }).status, 'eligible')

const missing = evaluateFitEligibility({ shipFitting, modules, skills: [{ skillId: 3300, activeLevel: 2 }], skillsComplete: true })
assert.equal(missing.status, 'ineligible')
assert.equal(missing.skillStatus, 'ineligible')
assert.deepEqual(missing.missingSkills.map((entry) => [entry.skillId, entry.currentLevel]), [[3300, 2], [3301, 0]])

const unavailable = evaluateFitEligibility({ shipFitting, modules, skills: [{ skillId: 3300, activeLevel: 3 }], skillsComplete: false })
assert.equal(unavailable.status, 'unknown')
assert.equal(unavailable.skillStatus, 'unknown')
assert.equal(unavailable.missingSkills.length, 0)

const invalid = evaluateFitEligibility({ shipFitting: { ...shipFitting, highSlots: 0 }, modules, skills: [{ skillId: 3300, activeLevel: 3 }, { skillId: 3301, activeLevel: 1 }], skillsComplete: true })
assert.equal(invalid.status, 'ineligible')
assert.equal(invalid.fitStatus, 'invalid')
assert.match(invalid.failures.join(' '), /high slots exceed/)

const unknownFit = evaluateFitEligibility({ shipFitting, modules: [{ ...modules[0], fitting: { cpuUsage: null, powergridUsage: 10, calibrationCost: 0 } }], skills: [{ skillId: 3300, activeLevel: 3 }], skillsComplete: true })
assert.equal(unknownFit.status, 'unknown')
assert.equal(unknownFit.fitStatus, 'unknown')

console.log('Fit eligibility fixtures passed')
