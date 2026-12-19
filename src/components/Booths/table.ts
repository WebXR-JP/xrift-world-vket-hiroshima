import { BOOTH } from './constants'

/** 上から見た長方形（x と z の範囲） */
export type RectXZ = { x0: number; x1: number; z0: number; z1: number }

const { table, cloth, floorThickness } = BOOTH

/** 天板の上の面の高さ（ブースの床の下の面から） */
export const tableTopY = (): number => floorThickness + table.height

/** 長机 2 台を合わせた範囲。左右の真ん中に置く */
export const tableArea = (): RectXZ => {
  const half = (table.width * table.count) / 2
  return { x0: -half, x1: half, z0: table.back, z1: table.back + table.depth }
}

/** 机 1 台ずつの範囲 */
export const tableRects = (): RectXZ[] => {
  const a = tableArea()
  return Array.from({ length: table.count }, (_, i) => ({
    ...a,
    x0: a.x0 + table.width * i,
    x1: a.x0 + table.width * (i + 1),
  }))
}

/** 机の布。天板の上を覆い、前へ垂らす。front は前の面の z、top は天板の上の面の y、drop は前に垂れる長さ */
export const clothFrame = () => {
  const a = tableArea()
  const top = tableTopY() + cloth.lift
  const front = a.z1 + 0.008
  return {
    centerX: (a.x0 + a.x1) / 2,
    width: a.x1 - a.x0 + cloth.overhang * 2,
    front,
    depth: front - a.z0,
    top,
    drop: top - floorThickness - cloth.hem,
  }
}
