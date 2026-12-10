import { describe, expect, it } from 'vitest'
import { VENUE } from '../../../constants'
import { arcFence, buildVenueTrimesh, computeFenceBoxes } from '../utils'

describe('buildVenueTrimesh', () => {
  it('index は頂点の範囲内で、3 の倍数', () => {
    const { vertices, indices } = buildVenueTrimesh()
    expect(indices.length % 3).toBe(0)
    const count = vertices.length / 3
    for (const i of indices) expect(i).toBeLessThan(count)
  })
})

describe('arcFence', () => {
  it('弧を隙間なく覆う（箱の幅の合計が弧の長さ以上）', () => {
    const boxes = arcFence(12, 0, Math.PI / 2, 0)
    const total = boxes.reduce((s, b) => s + b.halfExtents[0] * 2, 0)
    expect(total).toBeGreaterThanOrEqual((12 * Math.PI) / 2)
  })
})

describe('computeFenceBoxes', () => {
  it('広場の柵は桟橋の口を空ける', () => {
    const plaza = computeFenceBoxes().filter((b) => b.position[1] < 1 && Math.hypot(b.position[0], b.position[2]) < 12.5)
    for (const b of plaza) {
      const blocksPier = Math.abs(b.position[0]) < VENUE.pier.halfWidth && b.position[2] > 0
      expect(blocksPier).toBe(false)
    }
  })
})
