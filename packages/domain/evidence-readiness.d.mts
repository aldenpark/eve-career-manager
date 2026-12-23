export type CloneEvidence = {
  status: 'verified' | 'declared' | 'unknown'
  accountType: 'alpha' | 'omega' | 'unknown'
  source: 'official' | 'owner-declared' | 'unknown'
  reason: string | null
}

export declare function normalizeCloneEvidence(input?: { accountType?: string; source?: string }): CloneEvidence

export type ActivityEvidence = {
  status: 'verified' | 'unsupported' | 'unknown'
  selectedActivityIds: string[]
  missingActivityIds: string[]
  reason: string | null
}

export declare function evaluateActivityEvidence(input?: { selectedActivityIds?: unknown; supportedActivityIds?: unknown; source?: string }): ActivityEvidence
