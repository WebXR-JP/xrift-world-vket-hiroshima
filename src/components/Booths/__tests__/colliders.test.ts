import { describe, expect, it } from 'vitest'
import { TABLE_COLLIDER_HEIGHT, WALL_COLLIDER_HALF, computeBoothColliderBoxes } from '../colliders'
import { BOOTH } from '../constants'
import { boothCorners } from '../shape'
import { tableArea } from '../table'

describe('computeBoothColliderBoxes', () => {
  const origin = { position: [0, 0, 0] as [number, number, number], rotationY: 0, tier: 0, slot: 0 }
  const boxes = computeBoothColliderBoxes(origin)

  it('壁 5 枚と机。壁は左右対称で壁と同じ高さ、机は跳んでも越えられない高さ', () => {
    expect(boxes).toHaveLength(6)
    expect(boxes[0].position[0]).toBeCloseTo(-boxes[4].position[0])
    expect(boxes[0].rotationY).toBeCloseTo(-boxes[4].rotationY)
    expect(boxes[2].halfExtents[1] * 2).toBeCloseTo(BOOTH.height)
    expect(boxes[5].halfExtents[1] * 2).toBe(TABLE_COLLIDER_HEIGHT)
    expect(TABLE_COLLIDER_HEIGHT).toBeGreaterThan(BOOTH.floorThickness + BOOTH.table.height + 0.5)
  })

  it('机と中央の壁のあいだに、人（直径 0.8m）が立てる', () => {
    const { backZ } = boothCorners()
    expect(tableArea().z0 - (backZ + WALL_COLLIDER_HALF)).toBeGreaterThan(1.2)
  })

  it('机の両端と翼のあいだを、人（直径 0.8m）が通れる', () => {
    const t = tableArea()
    const { p1, p2, backZ } = boothCorners()
    // 右の翼の直線（壁の芯）から、机の奥の右の角までの距離
    const [ax, az] = [p1[0], backZ + p1[1]]
    const [dx, dz] = [p2[0] - p1[0], p2[1] - p1[1]]
    const len = Math.hypot(dx, dz)
    const dist = Math.abs((t.x1 - ax) * dz - (t.z0 - az) * dx) / len
    expect(dist - WALL_COLLIDER_HALF).toBeGreaterThan(0.85)
  })

  it('ブースの位置と回転に合わせて動く', () => {
    const moved = computeBoothColliderBoxes({ position: [5, 2, 0], rotationY: Math.PI, tier: 0, slot: 0 })
    // 180° 回すと中央の壁は +Z 側へ
    expect(moved[2].position[2]).toBeGreaterThan(0)
    expect(moved[2].position[1]).toBeCloseTo(2 + BOOTH.floorThickness + BOOTH.height / 2)
  })
})
