export type ModuleFilterState = {
  search: string
  group: string
  tech: string
  meta: string
  cloneGrade: string
}

export const defaultModuleFilterState: ModuleFilterState
export function parseModuleFilterState(search?: string | URLSearchParams): ModuleFilterState
export function serializeModuleFilterState(state: ModuleFilterState): URLSearchParams
