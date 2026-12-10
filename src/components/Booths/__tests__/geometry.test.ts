import { describe, expect, it } from 'vitest'
import { ATLAS, ATLAS_REGIONS } from '../constants'
import { buildBoothArtGeometry, buildBoothStructureGeometry, regionUvs } from '../geometry'

describe('アトラス', () => {
  it('区画はセルの中に収まり、互いに重ならない', () => {
    const regions = Object.values(ATLAS_REGIONS)
    for (const r of regions) {
      expect(r.x + r.w).toBeLessThanOrEqual(ATLAS.cellW)
      expect(r.y + r.h).toBeLessThanOrEqual(ATLAS.cellH)
    }
    regions.forEach((a, i) => {
      for (const b of regions.slice(i + 1)) {
        expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false)
      }
    })
  })

  it('UV は左上原点の px をセル (0,0) の中へ', () => {
    const [bl, , tr] = regionUvs({ x: 0, y: 0, w: ATLAS.cellW, h: ATLAS.cellH })
    expect(bl[1]).toBeCloseTo(1 - ATLAS.cellH / ATLAS.size)
    expect(tr).toEqual([ATLAS.cellW / ATLAS.size, 1])
  })
})

describe('ブースのジオメトリ', () => {
  it('構造に NaN が無く、軽い（36 個並べても 2.5 万三角形未満）', () => {
    const g = buildBoothStructureGeometry()
    for (const v of g.getAttribute('position').array) expect(Number.isFinite(v)).toBe(true)
    expect(((g.getIndex()?.count ?? 0) / 3) * 36).toBeLessThan(25000)
  })

  it('絵の板は 9 枚（壁 5 面と看板の 4 面）', () => {
    expect((buildBoothArtGeometry().getIndex()?.count ?? 0) / 6).toBe(9)
  })
})
