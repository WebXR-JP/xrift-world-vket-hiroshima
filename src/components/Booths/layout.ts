import { BOOTH_COUNTS, BOOTH_GAP, VENUE, polar } from '../../constants'
import { atlasCellForExhibitor, exhibitorIndexForBooth } from '../../exhibitors'
import { boothCorners } from './shape'

export type BoothPlacement = {
  /** 床の中心 */
  position: [number, number, number]
  /** Y 軸回り。ブースの正面（ローカル +Z）が向く方向を決める */
  rotationY: number
  /** 段（0〜）。カメラゾーンのブースは -1 */
  tier: number
  /** 段の中での並び（西から東へ） */
  slot: number
}

export type TierRow = {
  /** ブースの床の中心を置く半径 */
  radius: number
  /** ブースの床の高さ */
  y: number
  /** 中央の階段の脇の、最初のブースの中心の角度 */
  minAngle: number
  /** 段の端の、最後のブースの中心の角度（外側の道から段へ出入りする口を空ける） */
  maxAngle: number
}

/** ブースの奥を段の奥の縁から離す距離 */
const BACK_MARGIN = 0.3
/** 中央の階段の縁からブースの床までの距離 */
const STAIRS_CLEARANCE = 0.6
/** 段の端（外側の道の口）からブースの床までの距離 */
const END_CLEARANCE = 1.5

export const defaultTierRows = (): TierRow[] => {
  const { depth, halfWidth } = boothCorners()
  return VENUE.tiers.map((t) => {
    const radius = t.rOut - BACK_MARGIN - depth / 2
    return {
      radius,
      y: t.y,
      minAngle: Math.asin((VENUE.stairs.halfWidth + STAIRS_CLEARANCE + halfWidth) / radius),
      maxAngle: VENUE.halfSpan - Math.asin((halfWidth + END_CLEARANCE) / radius),
    }
  })
}

/** 中心どうしの角度が step のとき、隣の床（一番広いところ）どうしの間 */
export const gapBetween = (radius: number, step: number): number =>
  2 * radius * Math.sin(step / 2) - 2 * boothCorners().halfWidth * Math.cos(step / 2)

/** 片側に置ける数。帯の両端に置き、間が BOOTH_GAP 以上になる最大の数 */
export const countPerSide = (row: TierRow, gap = BOOTH_GAP): number => {
  const span = row.maxAngle - row.minAngle
  let n = 1
  while (gapBetween(row.radius, span / n) >= gap) n++
  return n
}

/** 1 つの段の角度の並び。左右に同じ数、帯の両端から等分（西から東の順） */
export const computeRowAngles = (count: number, row: TierRow): number[] => {
  if (count <= 0) return []
  const west = Math.floor(count / 2)
  const east = count - west
  const side = (n: number, sign: number) =>
    Array.from({ length: n }, (_, i) =>
      sign * (n === 1 ? row.minAngle : row.minAngle + ((row.maxAngle - row.minAngle) * i) / (n - 1)),
    )
  return [...side(west, -1).reverse(), ...side(east, 1)]
}

/** 段ごとの数。固定の指定が無ければ、段の弧と間隔から決める */
export const resolveBoothCounts = (counts: readonly number[] | null, rows: readonly TierRow[]): number[] =>
  rows.map((row, i) => counts?.[i] ?? countPerSide(row) * 2)

/** 段ごとの数からブースの位置と向きを決める。すべて広場の中心を向く */
export const computeBoothLayout = (
  counts: readonly number[] | null,
  rows: readonly TierRow[] = defaultTierRows(),
): BoothPlacement[] =>
  resolveBoothCounts(counts, rows).flatMap((count, tier) => {
    const row = rows[tier]
    if (!row) return []
    return computeRowAngles(count, row).map((theta, slot) => ({
      position: polar(row.radius, theta, row.y),
      rotationY: -theta,
      tier,
      slot,
    }))
  })

/** カメラゾーンのブース。広場の真ん中で海（+Z）を向く */
export const CAMERA_BOOTH: BoothPlacement = {
  position: [0, 0, -0.6],
  rotationY: 0,
  tier: -1,
  slot: 0,
}

/** 段の上の出展ブース（番号はこの並び。広場のブースの切り替えもこの番号で指す） */
export const EXHIBIT_BOOTHS: readonly BoothPlacement[] = computeBoothLayout(BOOTH_COUNTS)

/**
 * ブースごとのアトラスのセル。段のブースは並びの順に出展者を割り当てる。
 * カメラゾーンのブース（tier < 0）は shownBooth 番の段のブースと同じ絵にする
 */
export const assignVariants = (placements: readonly BoothPlacement[], shownBooth = 0): number[] => {
  let exhibit = 0
  return placements.map((p) =>
    atlasCellForExhibitor(exhibitorIndexForBooth(p.tier < 0 ? shownBooth : exhibit++)),
  )
}
