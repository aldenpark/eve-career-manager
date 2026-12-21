function plainText(value) {
  return value?.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() ?? null
}

export function normalizeBonusEntry(parentTypeId, entry) {
  return {
    shipTypeId: parentTypeId,
    bonusTypeId: entry.typeID,
    bonuses: (entry.bonuses ?? []).map((bonus) => ({
      value: bonus.bonus ?? null,
      unitId: bonus.unitID ?? null,
      importance: bonus.importance ?? null,
      text: plainText(bonus.bonusText?.en),
    })),
  }
}
