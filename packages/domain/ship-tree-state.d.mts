export type ShipTreeState = { factionId: string }

export const defaultShipTreeState: ShipTreeState
export function parseShipTreeState(search?: string | URLSearchParams): ShipTreeState
export function serializeShipTreeState(state: ShipTreeState): URLSearchParams
