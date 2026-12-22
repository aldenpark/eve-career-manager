import type { PersonalFitRecord } from './personal-fit.mjs'
import type { PersonalSkillPlan } from './skill-plans.mjs'

export type PrivateFitBackupEntry = PersonalFitRecord & { id: string }
export type PrivatePlanBackupEntry = {
  id: string
  schemaVersion: 1
  name: string
  createdAt: string | null
  skills: PersonalSkillPlan['skills']
  source: 'user-entered'
  sourceFormat: 'sde-skill-plan'
}
export type PrivateLibraryBackup = {
  schemaVersion: 1
  exportedAt: string
  fits: PrivateFitBackupEntry[]
  plans: PrivatePlanBackupEntry[]
}

export declare const privateLibraryBackupSchemaVersion: 1
export declare const maxPrivateLibraryBackupFits: 200
export declare const maxPrivateLibraryBackupPlans: 200
export declare function buildPrivateLibraryBackup(input: { fits: PrivateFitBackupEntry[]; plans: PrivatePlanBackupEntry[]; exportedAt: string }): PrivateLibraryBackup
export declare function parsePrivateLibraryBackup(value: unknown): PrivateLibraryBackup
