import { describe, expect, it } from 'vitest'
import { VENUE } from '../../../constants'
import { STONE_COLLISION, STONE_VISUAL } from '../constants'
import { buildStoneGeometries } from '../stone'

describe('buildStoneGeometries', () => {
  const merge = (o: typeof STONE_VISUAL) => buildStoneGeometries(o)
  const v = merge(STONE_VISUAL)
  const c = merge(STONE_COLLISION)
  const visual = v.wall
  const collision = c.wall
  const visualTop = v.top
  const collisionTop = c.top

  it('座標と法線に NaN が無い', () => {
    for (const g of [visual, collision, visualTop, collisionTop]) {
      for (const name of ['position', 'normal']) {
        const arr = g.getAttribute(name).array
        for (const v of arr) expect(Number.isFinite(v)).toBe(true)
      }
    }
  })

  it('会場の大きさに収まる（壁は擁壁の天端の笠石まで）', () => {
    const box = visual.boundingBox
    expect(box?.max.y).toBeLessThan(VENUE.backWallTop + 0.1)
    expect(box?.min.y).toBeCloseTo(VENUE.foundationY)
    expect(box?.max.x).toBeLessThan(40)
  })

  it('当たり判定用は見た目より十分に少ない三角形', () => {
    const tris = (g: typeof visual) => (g.getIndex()?.count ?? 0) / 3
    expect(tris(collision) + tris(collisionTop)).toBeLessThan((tris(visual) + tris(visualTop)) / 3)
    expect(tris(collision) + tris(collisionTop)).toBeLessThan(6000)
  })
})
