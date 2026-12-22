export type EveSyncResultMessage = { status: 'success' | 'failed'; requestId: string; characterId: string | null }
export function buildEveSyncUrl(configuredUrl: string | undefined, characterId?: string, requestId?: string): string
export function buildEveManagementUrl(configuredUrl: string | undefined): string
export function parseEveSyncMessage(value: unknown): EveSyncResultMessage | null
