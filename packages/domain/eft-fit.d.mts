export type ParsedEftModule = { name: string; quantity: number }
export type ParsedEftFit = { shipName: string | null; fitName: string | null; modules: ParsedEftModule[]; warnings: string[] }

export declare function parseEftFit(value: unknown): ParsedEftFit
