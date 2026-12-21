export type DateValue = string | { toDate: () => Date }
export declare function dateValueMillis(value?: DateValue): number
