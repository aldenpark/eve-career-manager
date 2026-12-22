/**
 * Project a numeric per-level SDE bonus without pretending to simulate Dogma.
 * Text-only traits and invalid/missing levels stay explicitly unsupported or
 * unknown so callers cannot silently turn missing character data into zero.
 */
export function projectShipBonus(bonus, activeLevel, maxLevel = 5) {
  const level = Number(activeLevel)
  const maximumLevel = Number(maxLevel)
  const numericBonus = typeof bonus.value === 'number' && Number.isFinite(bonus.value)
  const hasLevel = activeLevel !== null && activeLevel !== undefined
  const validLevel = hasLevel && Number.isInteger(level) && level >= 0 && level <= maximumLevel
  const validMaximum = Number.isInteger(maximumLevel) && maximumLevel >= 0
  if (!numericBonus || !validMaximum) return { status: 'unsupported', currentValue: null, nextValue: null, maximumValue: null, activeLevel: null, maxLevel: maximumLevel }
  if (!validLevel) return { status: 'unknown', currentValue: null, nextValue: null, maximumValue: bonus.value * maximumLevel, activeLevel: null, maxLevel: maximumLevel }
  return {
    status: 'supported',
    currentValue: bonus.value * level,
    nextValue: level < maximumLevel ? bonus.value * (level + 1) : null,
    maximumValue: bonus.value * maximumLevel,
    activeLevel: level,
    maxLevel: maximumLevel,
  }
}
