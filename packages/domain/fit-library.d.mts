import type { FitSelection } from './fit-workbench.d.mts'

export type SavedFit = { id: string; name: string; shipTypeId: number; selection: FitSelection[]; createdAt: string | null }

export declare function normalizeFitLibrary(value: unknown): SavedFit[]
export declare function upsertSavedFit(fits: unknown, fit: unknown): SavedFit[]
export declare function removeSavedFit(fits: unknown, fitId: string): SavedFit[]
