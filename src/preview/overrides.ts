/**
 * 見た目確認ページで、時刻と広場のブースの状態を固定するための値（スクリーンショットを安定させるため）
 *   ?clock=<ms>  サーバー時刻を固定する
 *   ?select=<番号>  広場のブースをその番号で固定した状態にする
 */
import type { InstanceStateContextValue, ServerClockContextValue } from '@xrift/world-components'
import { SHOWCASE_STATE_ID } from '../components/Showcase/constants'
import type { ShowcaseState } from '../components/Showcase/utils'

/** 0 以上の整数だけを受け付ける（それ以外は null） */
export const parseNonNegativeInt = (value: string | null): number | null => {
  if (value === null || !/^\d+$/.test(value)) return null
  const n = Number(value)
  return Number.isSafeInteger(n) ? n : null
}

export const parseSelect = (value: string | null, count: number): number | null => {
  const n = parseNonNegativeInt(value)
  return n !== null && n < count ? n : null
}

export const fixedClock = (ms: number): ServerClockContextValue => ({
  now: () => ms,
  uncertainty: 0,
  synced: true,
  timeJumpCount: 0,
  lastTimeJumpMs: 0,
})

export const selectedState = (boothIndex: number, since: number): InstanceStateContextValue => {
  const state: ShowcaseState = { mode: 'fixed', boothIndex, since }
  const states = new Map<string, unknown>([[SHOWCASE_STATE_ID, state]])
  return { states, sendState: (id, payload) => states.set(id, payload) }
}
