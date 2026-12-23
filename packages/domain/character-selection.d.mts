export type CharacterIndexEntry = {
  id: string
  lastSyncAttemptAt?: string | { toDate: () => Date }
  syncedAt?: string | { toDate: () => Date }
}

export declare function selectCharacterId(characters: CharacterIndexEntry[], currentId?: string, preferredId?: string): string
export declare function characterActivityMillis(character: CharacterIndexEntry): number
