export type PersonalFitRecord = {
  schemaVersion: 1
  name: string
  rawText: string
  source: 'user-entered'
  sourceFormat: 'eft'
  parseStatus: 'parsed' | 'partial' | 'invalid'
  updatedAt: string
}

export declare const personalFitSchemaVersion: 1
export declare const maxPersonalFitTextLength: 20000
export declare function buildPersonalFitRecord(input: { name: string; rawText: string; parseStatus: PersonalFitRecord['parseStatus']; updatedAt: string }): PersonalFitRecord
export declare function normalizePersonalFitRecord(value: unknown): PersonalFitRecord | null

