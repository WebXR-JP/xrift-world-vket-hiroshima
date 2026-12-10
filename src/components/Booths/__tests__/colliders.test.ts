import { describe, expect, it } from 'vitest'
import { BOOTH } from '../constants'
import { computeBoothColliderBoxes } from '../colliders'

describe('computeBoothColliderBoxes', () => {
  it('壁 5 枚。左右対称で、高さは壁と同じ', () => {
    const boxes = computeBoothColliderBoxes({ position: [0, 0, 0], rotationY: 0, tier: 0, slot: 0 })
    expect(boxes).toHaveLength(5)
    expect(boxes[0].position[0]).toBeCloseTo(-boxes[4].position[0])
    expect(boxes[0].rotationY).toBeCloseTo(-boxes[4].rotationY)
    expect(boxes[2].halfExtents[1] * 2).toBeCloseTo(BOOTH.height)
  })

  it('ブースの位置と回転に合わせて動く', () => {
    const boxes = computeBoothColliderBoxes({ position: [5, 2, 0], rotationY: Math.PI, tier: 0, slot: 0 })
    // 180° 回すと中央の壁は +Z 側へ
    expect(boxes[2].position[2]).toBeGreaterThan(0)
    expect(boxes[2].position[1]).toBeCloseTo(2 + BOOTH.floorThickness + BOOTH.height / 2)
  })
})
