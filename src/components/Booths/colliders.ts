import { type ColliderBox, transformY } from '../../utils/colliderBox'
import { BOOTH } from './constants'
import type { BoothPlacement } from './layout'
import { boothWalls, wallFrame } from './shape'
import { tableArea } from './table'

/** 机の当たり判定の高さ。跳んでも机の上に乗ったり、越えたりできないよう、見た目より高くする */
export const TABLE_COLLIDER_HEIGHT = 1.4

/** 壁の当たり判定の厚みの半分 */
export const WALL_COLLIDER_HALF = Math.max(BOOTH.thickness / 2, 0.06)

/**
 * ブースの当たり判定: 壁 5 枚と長机（2 台で 1 つ）。床は 12cm しかないので見た目だけにする。
 * 机の両端と翼のあいだを空けてあり、そこから机と中央の壁のあいだへ入れる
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
