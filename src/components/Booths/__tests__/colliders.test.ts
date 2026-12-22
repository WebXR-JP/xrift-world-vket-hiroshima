import { describe, expect, it } from 'vitest'
import { TABLE_COLLIDER_HEIGHT, WALL_COLLIDER_HALF, buildBoothFloorTrimesh, computeBoothColliderBoxes } from '../colliders'
import { BOOTH } from '../constants'
import { boothCorners, boothFloor } from '../shape'
import { CAMERA_BOOTH, type BoothPlacement } from '../layout'
import { tableArea } from '../table'

describe('computeBoothColliderBoxes', () => {
  const origin: BoothPlacement = { position: [0, 0, 0], rotationY: 0, tier: 0, slot: 0 }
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


describe('buildBoothFloorTrimesh', () => {
  const origin: BoothPlacement = { position: [0, 0, 0], rotationY: 0, tier: 0, slot: 0 }

  it('全ブースの床を十角形の上面・底面・側面の trimesh にする', () => {
    const moved: BoothPlacement = { ...origin, position: [5, 2, 0], rotationY: Math.PI }
    const placements: BoothPlacement[] = [origin, moved]
    const { vertices, indices } = buildBoothFloorTrimesh(placements)
    const n = boothFloor().length
    expect(vertices.length / 3).toBe(placements.length * (n * 2 + 2))
    expect(indices.length).toBe(placements.length * n * 12)
    expect(indices.length % 3).toBe(0)
    const count = vertices.length / 3
    for (const i of indices) expect(i).toBeLessThan(count)
  })

  it('床の上面は床の下の面 + 0.12m、下面は床の下の面、幅と奥行きは見た目の十角形と同じ', () => {
    const placements: BoothPlacement[] = [origin]
    const { vertices } = buildBoothFloorTrimesh(placements)
    const values = [...vertices]
    const xs = values.filter((_, i) => i % 3 === 0)
    const ys = values.filter((_, i) => i % 3 === 1)
    const zs = values.filter((_, i) => i % 3 === 2)
    const { halfWidth, depth } = boothCorners()
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(halfWidth * 2, 5)
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(depth, 5)
    expect(new Set(ys.map((y) => Number(y.toFixed(5))))).toEqual(new Set([0, BOOTH.floorThickness]))
  })

  it('置き場所の高さ・向きに合わせて動く', () => {
    const placements: BoothPlacement[] = [{ ...CAMERA_BOOTH, position: [5, 2, 0], rotationY: Math.PI }]
    const moved = buildBoothFloorTrimesh(placements)
    const ys = [...moved.vertices].filter((_, i) => i % 3 === 1)
    expect(Math.min(...ys)).toBeCloseTo(2, 5)
    expect(Math.max(...ys)).toBeCloseTo(2 + BOOTH.floorThickness, 5)
  })
})
