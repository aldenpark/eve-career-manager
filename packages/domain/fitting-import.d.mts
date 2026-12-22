export type FittingImportEntry = { name: string; quantity: number; offline: boolean }
export type EftFit = {
  format: 'eft'
  status: 'parsed' | 'partial' | 'invalid'
  hullName: string | null
  fittingName: string | null
  slots: Record<'low' | 'medium' | 'high' | 'rig' | 'subsystem' | 'service', FittingImportEntry[]>
  drones: FittingImportEntry[]
  cargo: FittingImportEntry[]
  unclassifiedItems: FittingImportEntry[]
  warnings: string[]
  provenance: 'user-entered'
}

export declare function parseEftFit(input: unknown): EftFit

