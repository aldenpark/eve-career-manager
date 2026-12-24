export type ShipTreeLayoutNode = { x: number; y: number; groupId: number | null; factionId: number | null }
export type ShipTreeLayoutEdge = { from: { x: number; y: number }; to: { x: number; y: number } }
export type ShipTreeLayout = { nodes: ShipTreeLayoutNode[]; edges: ShipTreeLayoutEdge[] }
export function getShipTreeLayout(factionId: number): ShipTreeLayout
export function layoutGroupIds(layout: ShipTreeLayout): Set<number>
