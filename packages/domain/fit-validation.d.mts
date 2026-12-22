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
}

export declare function validateFitResources(
  ship: { fitting?: { cpuOutput?: number | null; powergridOutput?: number | null; calibration?: number | null } },
  modules: Array<{ fitting?: { cpuUsage?: number | null; powergridUsage?: number | null; calibrationCost?: number | null } }>,
): FitValidation
