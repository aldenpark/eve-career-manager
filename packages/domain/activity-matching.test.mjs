import assert from 'node:assert/strict'
import { eligibilityLabel, matchesActivity } from './activity-matching.mjs'

const entry = { activityIds: ['explorer-data-relic-sites', 'explorer-wormhole-space'] }
assert.equal(matchesActivity(entry, []), true)
assert.equal(matchesActivity(entry, ['explorer-data-relic-sites']), true)
assert.equal(matchesActivity(entry, ['explorer-data-relic-sites', 'explorer-wormhole-space'], 'ALL'), true)
assert.equal(matchesActivity(entry, ['explorer-data-relic-sites', 'enforcer-missions'], 'ALL'), false)
assert.equal(matchesActivity(entry, ['enforcer-missions'], 'ANY'), false)
assert.equal(eligibilityLabel(undefined), 'unknown')
assert.throws(() => matchesActivity(entry, ['x'], 'NONE'), /Unsupported/)
console.log('Activity matching fixtures passed')
