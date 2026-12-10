import { SIDE_PATH, VENUE, polar } from '../../constants'
import type { ColliderBox } from '../../utils/colliderBox'
import { STONE_COLLISION } from '../Venue/constants'
import { pierOpeningHalfAngle, sidePathEntryAngle } from '../Venue/fence'
import { computeSidePathPieces, sidePathPoint } from '../Venue/sidePath'
import { RAILING, railingRanges } from '../Venue/railings'
import { buildStoneGeometries } from '../Venue/stone'

/** 見えない柵の高さ。ジャンプで越えにくく、見た目の手すりより高い */
export const FENCE_HEIGHT = 1.6
const FENCE_HALF_THICKNESS = 0.15

/** 石の部分の当たり判定。見た目と同じ形を粗く作り、階段は坂にする */
export const buildVenueTrimesh = (): { vertices: Float32Array; indices: Uint32Array } => {
  const { top, wall } = buildStoneGeometries(STONE_COLLISION)
  const parts = [top, wall]
  const vertices = new Float32Array(parts.reduce((n, g) => n + g.getAttribute('position').array.length, 0))
  const indices: number[] = []
  let offset = 0
  for (const g of parts) {
    const pos = g.getAttribute('position').array
    vertices.set(pos, offset * 3)
    const index = g.getIndex()
    if (index) for (const i of index.array) indices.push(i + offset)
    offset += pos.length / 3
    g.dispose()
  }
  return { vertices, indices: new Uint32Array(indices) }
}

/** 弧に沿って並べた箱の壁 */
export const arcFence = (r: number, a0: number, a1: number, base: number, segmentLength = 1.5): ColliderBox[] => {
  const count = Math.max(1, Math.ceil((Math.abs(a1 - a0) * r) / segmentLength))
  const step = (a1 - a0) / count
  return Array.from({ length: count }, (_, i) => {
    const theta = a0 + step * (i + 0.5)
    // 隣の箱と隙間ができないよう、弦より少し長くする
    const half = Math.abs(r * Math.sin(step / 2)) + 0.05
    return {
      position: polar(r, theta, base + FENCE_HEIGHT / 2),
      rotationY: -theta,
      halfExtents: [half, FENCE_HEIGHT / 2, FENCE_HALF_THICKNESS],
    }
  })
}

/** 外側の道の海側の柵。階段の部分は下から上までを 1 つの箱で覆う */
export const sidePathFence = (side: number): ColliderBox[] => [
  ...computeSidePathPieces().map((piece): ColliderBox => {
    const s = SIDE_PATH.width + FENCE_HALF_THICKNESS
    const [x0, , z0] = sidePathPoint(side, piece.r0, s, 0)
    const [x1, , z1] = sidePathPoint(side, piece.r1, s, 0)
    const bottom = Math.min(piece.y0, piece.y1)
    const top = Math.max(piece.y0, piece.y1) + FENCE_HEIGHT
    return {
      position: [(x0 + x1) / 2, (bottom + top) / 2, (z0 + z1) / 2],
      rotationY: -Math.atan2(z1 - z0, x1 - x0),
      halfExtents: [Math.hypot(x1 - x0, z1 - z0) / 2 + 0.1, (top - bottom) / 2, FENCE_HALF_THICKNESS],
    }
  }),
  pathEndFence(side),
]

/** 外側の道の奥の端（丘の下へ入り込まないように） */
const pathEndFence = (side: number): ColliderBox => {
  const lastY = VENUE.tiers[VENUE.tiers.length - 1].y
  const r = SIDE_PATH.end + FENCE_HALF_THICKNESS
  const [x0, , z0] = sidePathPoint(side, r, 0, 0)
  const [x1, , z1] = sidePathPoint(side, r, SIDE_PATH.width, 0)
  return {
    position: [(x0 + x1) / 2, lastY + FENCE_HEIGHT, (z0 + z1) / 2],
    rotationY: -Math.atan2(z1 - z0, x1 - x0),
    halfExtents: [SIDE_PATH.width / 2 + 0.3, FENCE_HEIGHT, FENCE_HALF_THICKNESS],
  }
}

/** 海へ落ちないための見えない柵（広場の海側・外側の道の海側・段の前の手すり・桟橋のまわり） */
export const computeFenceBoxes = (): ColliderBox[] => {
  const A = VENUE.halfSpan + sidePathEntryAngle()
  const opening = Math.PI - pierOpeningHalfAngle()
  const plazaR = VENUE.plazaRadius - 0.1
  const boxes: ColliderBox[] = [...arcFence(plazaR, A, opening, 0), ...arcFence(plazaR, -opening, -A, 0)]

  for (const side of [-1, 1]) boxes.push(...sidePathFence(side))
  VENUE.tiers.forEach((t, i) => {
    for (const [a0, a1] of railingRanges(i)) boxes.push(...arcFence(t.rIn + RAILING.inset, a0, a1, t.y))
  })

  const { halfWidth, zStart, zEnd, deckY } = VENUE.pier
  const length = zEnd - zStart
  for (const side of [-1, 1]) {
    boxes.push({
      position: [side * (halfWidth + FENCE_HALF_THICKNESS), deckY + FENCE_HEIGHT / 2, zStart + length / 2],
      rotationY: 0,
      halfExtents: [FENCE_HALF_THICKNESS, FENCE_HEIGHT / 2, length / 2],
    })
  }
  boxes.push({
    position: [0, deckY + FENCE_HEIGHT / 2, zEnd + FENCE_HALF_THICKNESS],
    rotationY: 0,
    halfExtents: [halfWidth + FENCE_HALF_THICKNESS * 2, FENCE_HEIGHT / 2, FENCE_HALF_THICKNESS],
  })
  return boxes
}

/** 桟橋の床 */
export const PIER_DECK_BOX: ColliderBox = {
  position: [0, VENUE.pier.deckY - 0.15, (VENUE.pier.zStart + VENUE.pier.zEnd) / 2],
  rotationY: 0,
  halfExtents: [VENUE.pier.halfWidth, 0.15, (VENUE.pier.zEnd - VENUE.pier.zStart) / 2],
}
