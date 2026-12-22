export type FitResourceStatus = 'within' | 'exceeded' | 'unknown'
export type FitValidationStatus = 'within-limits' | 'exceeded' | 'unknown'

export type FitResourceCheck = {
  capacity: number | null
  used: number | null
  remaining: number | null
  status: FitResourceStatus
}

export type FitValidation = {
  status: FitValidationStatus
  resources: {
    cpu: FitResourceCheck
    powergrid: FitResourceCheck
    calibration: FitResourceCheck
  }
  structure: {
    status: FitValidationStatus
    slots: Record<'high' | 'medium' | 'low' | 'rig' | 'service' | 'subsystem', FitResourceCheck>
    hardpoints: { turret: FitResourceCheck; launcher: FitResourceCheck }
    unknownModules: number
  }
}

export declare function validateFitResources(
  ship: { fitting?: { cpuOutput?: number | null; powergridOutput?: number | null; calibration?: number | null; highSlots?: number | null; mediumSlots?: number | null; lowSlots?: number | null; rigSlots?: number | null; serviceSlots?: number | null; subsystemSlots?: number | null; turretHardpoints?: number | null; launcherHardpoints?: number | null } },
  modules: Array<{ fitting?: { cpuUsage?: number | null; powergridUsage?: number | null; calibrationCost?: number | null }; quantity?: number; slot?: 'high' | 'medium' | 'low' | 'rig' | 'service' | 'subsystem' | null; requiresTurretHardpoint?: boolean; requiresLauncherHardpoint?: boolean }>,
): FitValidation
