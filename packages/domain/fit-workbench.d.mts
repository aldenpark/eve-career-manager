export type FitSelection = { typeId: number; quantity: number }

export declare function normalizeFitSelection(value: unknown): FitSelection[]
export declare function updateFitSelection(selection: unknown, typeId: unknown, quantityDelta: unknown): FitSelection[]
export declare function resolveFitModules<T extends { typeId: number }>(modules: T[], selection: unknown): Array<T & { quantity: number }>
