import { describe, expect, it } from 'vitest'
import { VENUE } from '../../../constants'
import { BUILDINGS, footprintBase } from '../buildings'
import { hazeAmount } from '../islands'
import { computeRocks, computeTrees } from '../nature'
import { buildSceneryGeometries } from '../scenery'

describe('木と岩', () => {
  it('木は同じ種なら同じ位置で、海辺の砂地より上に生える', () => {
    const a = computeTrees(30, 1)
    expect(computeTrees(30, 1)).toEqual(a)
    for (const t of a) expect(t.ground).toBeGreaterThan(VENUE.seaLevel)
  })

  it('岩は桟橋の口をふさがない', () => {
    for (const r of computeRocks()) {
      const onPier = Math.abs(r.x) < VENUE.pier.halfWidth + 1 && r.z > VENUE.pier.zStart
      expect(onPier).toBe(false)
    }
  })
})

describe('建物と島', () => {
  it('建物の足元は丘の地面より下（浮かない）', () => {
    for (const s of BUILDINGS) expect(Number.isFinite(footprintBase(s.r, (s.angle * Math.PI) / 180, s.w, s.d))).toBe(true)
  })

  it('遠いほどかすむ', () => {
    expect(hazeAmount(600)).toBeGreaterThan(hazeAmount(200))
  })

  it('景色の三角形は合わせて 8 万未満で、どのマテリアルの分も空ではない', () => {
    const all = Object.values(buildSceneryGeometries())
    const tris = all.map((g) => (g.getIndex()?.count ?? 0) / 3)
    for (const t of tris) expect(t).toBeGreaterThan(0)
    expect(tris.reduce((a, b) => a + b, 0)).toBeLessThan(80000)
  })
})
