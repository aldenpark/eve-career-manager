export function buildEveActionUrl(configuredUrl: string | undefined, action: 'authorize' | 'disconnect' | 'sync', characterId?: string): string
export function buildEveSyncUrl(configuredUrl: string | undefined, characterId?: string): string
export function buildEveAuthorizeUrl(configuredUrl: string | undefined): string
export function buildEveDisconnectUrl(configuredUrl: string | undefined, characterId: string): string
