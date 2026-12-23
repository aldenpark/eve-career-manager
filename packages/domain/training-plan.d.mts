import type { DateValue } from './date-value.d.mts'

export type TrainingPlanEstimate = {
  status: 'complete' | 'queued' | 'estimated' | 'unknown'
  skillId: number
  targetLevel?: number
  minutes: number | null
  finishDate?: DateValue
  reason: string | null
}

export declare function estimateTrainingPlan(input: {
  skillId: number
  targetLevel?: number
  currentLevel?: number | null
  currentSkillPoints?: number | null
  targetSkillPoints?: number | null
  queueEntry?: { finishDate?: DateValue | null } | null
  queueAvailable?: boolean
  now?: number
  spPerMinute?: number | null
  rateEvidence?: 'validated' | 'unknown'
}): TrainingPlanEstimate
