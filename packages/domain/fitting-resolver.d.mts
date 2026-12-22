export type FittingResolution = { status: 'resolved' | 'unknown' | 'ambiguous'; typeId: number | null; name: string | null; candidates: Array<{ typeId: number; name: string }> }
export type ResolvedEftFit = {
  status: 'resolved' | 'partial'
  hull: FittingResolution
  modules: Array<{ slot: string; entry: { name: string; quantity: number; offline: boolean }; resolution: FittingResolution }>
  inventory: Array<{ entry: { name: string; quantity: number; offline: boolean }; resolution: FittingResolution }>
  unresolvedModules: number
}

export declare function resolveEftFit(
  fit: { hullName: string | null; slots: Record<string, Array<{ name: string; quantity: number; offline: boolean }>>; drones: Array<{ name: string; quantity: number; offline: boolean }>; cargo: Array<{ name: string; quantity: number; offline: boolean }>; unclassifiedItems: Array<{ name: string; quantity: number; offline: boolean }> },
  ships: Array<{ typeId: number; name: string }>,
  modules: Array<{ typeId: number; name: string }>,
): ResolvedEftFit

