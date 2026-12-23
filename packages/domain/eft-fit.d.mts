export type ParsedEftModule = { name: string; quantity: number }
export type ParsedEftFit = { shipName: string | null; fitName: string | null; modules: ParsedEftModule[]; warnings: string[] }
export type EftFitExport = { shipName: string; fitName?: string | null; modules?: ParsedEftModule[] }

export declare function parseEftFit(value: unknown): ParsedEftFit
export declare function serializeEftFit(value: unknown): string
