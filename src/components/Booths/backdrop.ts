/**
 * 背景画像の割り付け。壁 5 面を広げた長さ（s）と床からの高さ（y）で、画像の上の位置と明るさを決める。
 * 入稿システムのテンプレート画像（折れ目と、机で隠れる範囲）も、ここと同じ値で描く
 */
import { BOOTH } from './constants'
import { foldDistances, unfoldedLength } from './shape'
import { tableArea } from './table'

/** 広げた壁の上の位置（s: 左端からの m、y: 床の上の面からの m）を、背景画像の中の割合（左上原点）へ */
export const backdropFraction = (s: number, y: number): [number, number] => [s / unfoldedLength(), 1 - y / BOOTH.height]

/** 折れ目の位置（背景画像の幅に対する割合、左から 4 つ） */
export const foldFractions = (): number[] => foldDistances().slice(1, -1).map((s) => s / unfoldedLength())

/**
 * 正面から見て机に隠れる範囲（背景画像の幅・高さに対する割合、左上原点）。
 * 机の左右の端を正面からまっすぐ壁へ写した位置まで、高さは机の天板まで
 */
export const tableHiddenFraction = (): { x0: number; x1: number; y0: number; y1: number } => {
  const half = tableArea().x1
  const L = unfoldedLength()
  const mid = L / 2
  const { center, joint, wing, jointAngle, wingAngle } = BOOTH
  // 正面から見た x を、広げた壁の上の中心からの距離へ（中央 → つなぎ目 → 翼の順に、面の傾きで伸ばす）
  const jointX = joint * Math.cos(jointAngle)
  const along = (x: number): number => {
    if (x <= center / 2) return x
    if (x <= center / 2 + jointX) return center / 2 + (x - center / 2) / Math.cos(jointAngle)
    return Math.min(center / 2 + joint + (x - center / 2 - jointX) / Math.cos(wingAngle), center / 2 + joint + wing)
  }
  const d = along(half)
  return { x0: (mid - d) / L, x1: (mid + d) / L, y0: 1 - BOOTH.table.height / BOOTH.height, y1: 1 }
}

/** 足元の暗がり（床から 0.5m で消える） */
const groundShade = (y: number): number => 1 - 0.3 * (1 - Math.min(1, y / 0.5)) ** 2

/** 内側へ折れた角の暗がり（角から 0.25m で消える） */
const foldShade = (distanceToFold: number): number => 1 - 0.16 * (1 - Math.min(1, distanceToFold / 0.25)) ** 2

/**
 * 面ごとの明るさ。広場のブースは南を向き、太陽は南西の上から当たるので、
 * 東を向く左の翼をわずかに暗くする（屏風の折れが平らに見えないように）
 */
export const FACET_SHADE = [0.9, 0.95, 1, 0.99, 0.97] as const

/** 背景画像に掛ける明るさ。絵は光を受けないので、接地と折れ目の暗がりをここで付ける */
export const backdropShade = (facet: number, s: number, y: number): number => {
  const folds = foldDistances().slice(1, -1)
  const nearest = Math.min(...folds.map((f) => Math.abs(f - s)))
  return FACET_SHADE[facet] * groundShade(y) * foldShade(nearest)
}
