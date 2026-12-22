import { normalizePersonalFitRecord } from './personal-fit.mjs'
import { buildPersonalSkillPlanRecord, normalizePersonalSkillPlanRecord } from './personal-skill-plan-record.mjs'

export const privateLibraryBackupSchemaVersion = 1
export const maxPrivateLibraryBackupFits = 200
export const maxPrivateLibraryBackupPlans = 200

const fitKeys = ['id', 'schemaVersion', 'name', 'rawText', 'source', 'sourceFormat', 'parseStatus', 'updatedAt']
const planKeys = ['id', 'schemaVersion', 'name', 'createdAt', 'skills', 'source', 'sourceFormat']
const backupKeys = ['schemaVersion', 'exportedAt', 'fits', 'plans']
const safeDocumentId = /^[A-Za-z0-9_-]{1,100}$/

function isRecord(value) {
  return value != null && typeof value === 'object' && !Array.isArray(value)
}

function hasExactKeys(value, keys) {
  const actual = Object.keys(value).sort()
  return actual.length === keys.length && actual.every((key, index) => key === [...keys].sort()[index])
}

function requireSafeId(id) {
  if (typeof id !== 'string' || !safeDocumentId.test(id)) throw new Error('Invalid private library document ID')
  return id
}

function normalizeExportedAt(value) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) throw new Error('Invalid private library export timestamp')
  return new Date(value).toISOString()
}

function normalizeFitEntry(value) {
  if (!isRecord(value) || !hasExactKeys(value, fitKeys)) throw new Error('Invalid private fit backup entry')
  const id = requireSafeId(value.id)
  const record = { ...value }
  delete record.id
  const normalized = normalizePersonalFitRecord(record)
  if (!normalized) throw new Error('Invalid private fit backup record')
  return { id, ...normalized }
}

function normalizePlanEntry(value) {
  if (!isRecord(value) || !hasExactKeys(value, planKeys)) throw new Error('Invalid private skill plan backup entry')
  const id = requireSafeId(value.id)
  const record = { ...value }
  delete record.id
  if ((record.createdAt !== null && typeof record.createdAt !== 'string') || !Array.isArray(record.skills) || record.skills.length > 200 || record.skills.some((skill) => !isRecord(skill) || !hasExactKeys(skill, ['skillId', 'targetLevel']) || !Number.isInteger(skill.skillId) || skill.skillId <= 0 || !Number.isInteger(skill.targetLevel) || skill.targetLevel < 1 || skill.targetLevel > 5)) throw new Error('Invalid private skill plan backup record')
  const normalized = normalizePersonalSkillPlanRecord(record, id)
  if (!normalized) throw new Error('Invalid private skill plan backup record')
  return { id, ...buildPersonalSkillPlanRecord(normalized) }
}

function normalizeBackup(value) {
  if (!isRecord(value) || !hasExactKeys(value, backupKeys) || value.schemaVersion !== privateLibraryBackupSchemaVersion) throw new Error('Invalid private library backup schema')
  if (!Array.isArray(value.fits) || value.fits.length > maxPrivateLibraryBackupFits) throw new Error('Too many or invalid private fits')
  if (!Array.isArray(value.plans) || value.plans.length > maxPrivateLibraryBackupPlans) throw new Error('Too many or invalid private skill plans')
  const fits = value.fits.map(normalizeFitEntry)
  const plans = value.plans.map(normalizePlanEntry)
  if (new Set(fits.map((entry) => entry.id)).size !== fits.length || new Set(plans.map((entry) => entry.id)).size !== plans.length) throw new Error('Duplicate private library document ID')
  return {
    schemaVersion: privateLibraryBackupSchemaVersion,
    exportedAt: normalizeExportedAt(value.exportedAt),
    fits,
    plans,
  }
}

/**
 * Builds the complete, portable allowlist for personal library recovery.
 * Character snapshots, credentials, queues and official plans are intentionally
 * not accepted by this shape.
 */
export function buildPrivateLibraryBackup({ fits, plans, exportedAt }) {
  return normalizeBackup({
    schemaVersion: privateLibraryBackupSchemaVersion,
    exportedAt,
    fits,
    plans,
  })
}

export function parsePrivateLibraryBackup(value) {
  return normalizeBackup(value)
}
