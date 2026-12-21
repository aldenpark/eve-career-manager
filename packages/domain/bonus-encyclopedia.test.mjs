import assert from 'node:assert/strict'
import { normalizeBonusEntry } from './bonus-encyclopedia.mjs'

assert.deepEqual(normalizeBonusEntry(587, {
  typeID: 3329,
  bonuses: [{ bonus: 7.5, unitID: 105, importance: 1, bonusText: { en: 'bonus to <a href="showinfo:3302">Small Projectile Turret</a> rate of fire' } }],
}), {
  shipTypeId: 587,
  bonusTypeId: 3329,
  bonuses: [{ value: 7.5, unitId: 105, importance: 1, text: 'bonus to Small Projectile Turret rate of fire' }],
})
console.log('Bonus encyclopedia fixtures passed')
