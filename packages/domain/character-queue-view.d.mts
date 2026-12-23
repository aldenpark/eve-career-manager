import type { DateValue } from './date-value.d.mts'

export type CharacterQueueViewSnapshot = {
  skills?: Array<{ skillId: number | string; activeLevel?: number; trainedLevel?: number; skillPoints?: number }>
  queue?: Array<{
    queuePosition: number
    skillId: number | string
    finishedLevel: number
    startDate?: DateValue
    finishDate?: DateValue
    levelEndSp?: number
    levelStartSp?: number
    trainingStartSp?: number
  }>
}

export type CharacterQueueViewRow = NonNullable<CharacterQueueViewSnapshot['queue']>[number] & {
  skill: { skillId: number | string; activeLevel?: number; trainedLevel?: number; skillPoints?: number } | null
  progress: { currentSp: number; levelStartSp: number; levelEndSp: number; percent: number } | null
  remainingSp: number | null
  finishMillis: number | null
  remainingMillis: number | null
}

export declare function buildCharacterQueueRows(snapshot?: CharacterQueueViewSnapshot | null, now?: number): CharacterQueueViewRow[]
export declare function summarizeCharacterQueueRows(rows: CharacterQueueViewRow[]): {
  count: number
  activeQueuePosition: number | null
  queuedSp: number | null
  nextFinishMillis: number | null
  unknownSpRows: number
  unknownEtaRows: number
}
