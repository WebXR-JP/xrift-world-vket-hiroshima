import { AUTO_INTERVAL_MS, CAMERA_ZONE, HOLD_MS } from './constants'

export type ShowcaseState = { mode: 'auto' } | { mode: 'fixed'; boothIndex: number; since: number }

export const AUTO_STATE: ShowcaseState = { mode: 'auto' }

type XYZ = { x: number; y: number; z: number }
type Zone = { x: number; z: number; radius: number }

const mod = (a: number, n: number) => ((a % n) + n) % n

/** 広場に映せる番号か。count は出展者の入っているブースの数（それより後ろはブランクブース） */
export const isSelectable = (boothIndex: unknown, count: number): boolean =>
  Number.isInteger(boothIndex) && (boothIndex as number) >= 0 && (boothIndex as number) < count

/** 自動のときの番号。サーバー時刻だけで決まるので、送らなくても全員（あとから入った人も）同じになる */
export const autoBoothIndex = (now: number, count: number, interval = AUTO_INTERVAL_MS): number =>
  count > 0 ? mod(Math.floor(now / interval), count) : 0

/** 自動のとき、いまの番号が替わるまでの割合（1 → 0） */
export const autoRemainingRatio = (now: number, interval = AUTO_INTERVAL_MS): number => 1 - mod(now, interval) / interval

/**
 * 他の端末から届いた値を、壊れていても使える形に直す（知らない形は自動として扱う）。
 * 出展者が減ったあとに残った、いまはブランクのブースの番号も自動にする
 */
export const normalizeState = (raw: unknown, count: number): ShowcaseState => {
  if (!raw || typeof raw !== 'object') return AUTO_STATE
  const s = raw as Partial<{ mode: string; boothIndex: number; since: number }>
  if (s.mode !== 'fixed') return AUTO_STATE
  const { boothIndex, since } = s
  if (boothIndex === undefined || !isSelectable(boothIndex, count)) return AUTO_STATE
  if (typeof since !== 'number' || !Number.isFinite(since)) return AUTO_STATE
  return { mode: 'fixed', boothIndex, since }
}

/** いま広場のブースに映す、段のブースの番号 */
export const resolveShownBooth = (state: ShowcaseState, now: number, count: number): number =>
  state.mode === 'fixed' ? state.boothIndex : autoBoothIndex(now, count)

/** 固定が自動へ戻れるようになるまでの残り（ms）。選んだ人の時計が先へずれていても HOLD_MS を超えない */
export const fixedRemainingMs = (state: ShowcaseState, now: number, hold = HOLD_MS): number => {
  if (state.mode !== 'fixed') return 0
  return Math.min(hold, Math.max(0, hold - (now - state.since)))
}

/** 固定から自動へ戻す条件: 選んでから HOLD_MS たち、かつカメラゾーンに誰もいない */
export const shouldReturnToAuto = (state: ShowcaseState, now: number, zoneOccupied: boolean, hold = HOLD_MS): boolean =>
  state.mode === 'fixed' && now - state.since >= hold && !zoneOccupied

/** ワールドの座標を、World の position・scale を外した会場の座標へ */
export const toVenueLocal = (p: XYZ, origin: readonly [number, number, number], scale: number): XYZ => ({
  x: (p.x - origin[0]) / scale,
  y: (p.y - origin[1]) / scale,
  z: (p.z - origin[2]) / scale,
})

export const isInZone = (p: XYZ, zone: Zone = CAMERA_ZONE): boolean => Math.hypot(p.x - zone.x, p.z - zone.z) <= zone.radius

export const anyoneInZone = (positions: readonly (XYZ | undefined)[], zone: Zone = CAMERA_ZONE): boolean =>
  positions.some((p) => p !== undefined && isInZone(p, zone))

/** 残りの時間を「3:25」の形に（秒は切り上げ。0 になるまで 0:00 を見せない） */
export const formatRemaining = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** 案内板に出す状態の一文 */
export const statusText = (state: ShowcaseState, now: number, zoneOccupied: boolean): string => {
  if (state.mode === 'auto') return '自動で巡回中'
  const remaining = fixedRemainingMs(state, now)
  if (remaining > 0) return `固定中・あと ${formatRemaining(remaining)} で自動へ`
  return zoneOccupied ? '固定中・広場の人が離れたら自動へ' : '固定中・まもなく自動へ'
}

/** 案内板のバーの長さ（1 → 0）。固定は自動へ戻るまで、自動は次のブースまで */
export const statusRatio = (state: ShowcaseState, now: number): number =>
  state.mode === 'fixed' ? fixedRemainingMs(state, now) / HOLD_MS : autoRemainingRatio(now)

/** 「1段目・西から3番目」 */
export const boothLabel = (p: { tier: number; slot: number }): string => `${p.tier + 1}段目・西から${p.slot + 1}番目`
