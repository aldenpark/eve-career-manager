export type ShipFilterState = {
  search: string
  career: string
  group: string
  treeGroup: string
  tech: string
  faction: string
  communityRole: string
  cloneGrade: string
  characteristics: string[]
  characteristicMode: 'and' | 'or'
  onlyFly: boolean
}

export const defaultShipFilterState: ShipFilterState
export function parseShipFilterState(search?: string | URLSearchParams): ShipFilterState
export function serializeShipFilterState(state: ShipFilterState): URLSearchParams
