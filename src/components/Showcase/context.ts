import { createContext, useContext } from 'react'
import type { ShowcaseState } from './utils'

export type ShowcaseValue = {
  state: ShowcaseState
  /** いま広場のブースに映している、段のブースの番号（自動か固定かを畳んだもの） */
  shownBooth: number
  /** カメラゾーンに誰かいるか（1 秒に 1 回調べる） */
  zoneOccupied: boolean
  select: (boothIndex: number) => void
  backToAuto: () => void
  /** サーバー時刻（ms）。useFrame の中から呼べる */
  now: () => number
}

export const ShowcaseContext = createContext<ShowcaseValue | null>(null)

export const useShowcase = (): ShowcaseValue => {
  const value = useContext(ShowcaseContext)
  if (!value) throw new Error('useShowcase は ShowcaseProvider の中で使う')
  return value
}
