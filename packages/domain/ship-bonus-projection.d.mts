export type ShipBonusProjection = {
  status: 'supported' | 'unknown' | 'unsupported'
  currentValue: number | null
  nextValue: number | null
  maximumValue: number | null
  activeLevel: number | null
  maxLevel: number
}
export declare function projectShipBonus(bonus: { value?: number }, activeLevel?: number | null, maxLevel?: number): ShipBonusProjection
