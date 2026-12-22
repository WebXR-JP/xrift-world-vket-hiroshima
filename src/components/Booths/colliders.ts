import { type ColliderBox, transformY } from '../../utils/colliderBox'
import { BOOTH } from './constants'
import type { BoothPlacement } from './layout'
import { boothFloor, boothWalls, wallFrame } from './shape'
import { tableArea } from './table'

/** 机の当たり判定の高さ。跳んでも机の上に乗ったり、越えたりできないよう、見た目より高くする */
export const TABLE_COLLIDER_HEIGHT = 1.4

/** 壁の当たり判定の厚みの半分 */
export const WALL_COLLIDER_HALF = Math.max(BOOTH.thickness / 2, 0.06)

/**
 * ブースの当たり判定（箱）: 壁 5 枚と長机（2 台で 1 つ）。
 * 机の両端と翼のあいだを空けてあり、そこから机と中央の壁のあいだへ入れる。
 * 床は形が十角形なので、別に trimesh として作る（buildBoothFloorTrimesh）
 */
export const computeBoothColliderBoxes = (p: BoothPlacement): ColliderBox[] => {
  const walls = boothWalls().map((w): ColliderBox => {
    const { center, length, rotationY } = wallFrame(w)
    const y = BOOTH.floorThickness + BOOTH.height / 2
    return {
      position: transformY([center[0], y, center[1]], p.position, p.rotationY),
      rotationY: p.rotationY + rotationY,
      halfExtents: [length / 2, BOOTH.height / 2, WALL_COLLIDER_HALF],
    }
  })
  const t = tableArea()
  const table: ColliderBox = {
    position: transformY([(t.x0 + t.x1) / 2, TABLE_COLLIDER_HEIGHT / 2, (t.z0 + t.z1) / 2], p.position, p.rotationY),
    rotationY: p.rotationY,
    halfExtents: [(t.x1 - t.x0) / 2, TABLE_COLLIDER_HEIGHT / 2, (t.z1 - t.z0) / 2],
  }
  return [...walls, table]
}


export type BoothFloorTrimesh = { vertices: Float32Array; indices: Uint32Array }

/**
 * ブースの床（十角形の 12cm の厚み）の当たり判定。見た目と同じ形を世界座標へ置き、全ブース分を 1 つの trimesh にまとめる。
 * 足元は床の上の面（床の下の面 + BOOTH.floorThickness）に乗り、外周の側面からはみ出さない
 */
export const buildBoothFloorTrimesh = (placements: readonly BoothPlacement[]): BoothFloorTrimesh => {
  const floor = boothFloor()
  const n = floor.length
  const t = BOOTH.floorThickness
  const per = n * 2 + 2
  const vertices = new Float32Array(placements.length * per * 3)
  const indices: number[] = []
  let v = 0
  for (const placement of placements) {
    const base = v / 3
    // 外周の上・下（同じ順）、そのあとに中心の上・下
    for (const [x, z] of floor) {
      vertices.set(transformY([x, t, z], placement.position, placement.rotationY), v)
      v += 3
    }
    for (const [x, z] of floor) {
      vertices.set(transformY([x, 0, z], placement.position, placement.rotationY), v)
      v += 3
    }
    const topCenter = v / 3
    vertices.set(transformY([0, t, 0], placement.position, placement.rotationY), v)
    v += 3
    const bottomCenter = v / 3
    vertices.set(transformY([0, 0, 0], placement.position, placement.rotationY), v)
    v += 3
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const topI = base + i
      const topJ = base + j
      const bottomI = base + n + i
      const bottomJ = base + n + j
      // 上向きの上面・下向きの底面
      indices.push(topCenter, topJ, topI)
      indices.push(bottomCenter, bottomI, bottomJ)
      // 外側を向く側面
      indices.push(bottomI, topI, topJ, bottomI, topJ, bottomJ)
    }
  }
  return { vertices, indices: new Uint32Array(indices) }
}
