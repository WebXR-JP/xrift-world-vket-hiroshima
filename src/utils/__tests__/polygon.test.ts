import { describe, expect, it } from 'vitest'
import { insetPolygon } from '../polygon'

describe('insetPolygon', () => {
  it('正方形を内へ均等に縮める（向きによらない）', () => {
    const ccw: [number, number][] = [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ]
    for (const poly of [ccw, [...ccw].reverse()]) {
      const xs = insetPolygon(poly, 0.5).map((p) => p[0]).sort()
      expect(xs[0]).toBeCloseTo(0.5)
      expect(xs[3]).toBeCloseTo(1.5)
    }
  })
})
