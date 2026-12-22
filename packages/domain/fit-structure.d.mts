export type FitSlot = 'high' | 'medium' | 'low' | 'rig'
export type FitModule = {
  name?: string
  quantity?: number
  slotType?: FitSlot | null
  effects?: Array<{ effectId?: number }>
  hardpointType?: 'turret' | 'launcher' | null
  fitting?: { cpuUsage?: number | null; powergridUsage?: number | null; calibrationCost?: number | null }
}
export type FitShipFitting = {
  cpuOutput?: number | null
  powergridOutput?: number | null
  calibration?: number | null
  highSlots?: number | null
  mediumSlots?: number | null
  lowSlots?: number | null
  rigSlots?: number | null
  turretHardpoints?: number | null
  launcherHardpoints?: number | null
}
export declare function moduleSlotType(effects?: Array<{ effectId?: number }>): FitSlot | null
export declare function evaluateFitStructure(shipFitting: FitShipFitting | null | undefined, modules?: FitModule[]): {
  status: 'valid' | 'invalid' | 'unknown'
  failures: string[]
  unknowns: string[]
  totals: { cpu: number; powergrid: number; calibration: number }
  slotCounts: Record<FitSlot, number>
  hardpoints: { turret: number; launcher: number }
}
