import { describe, expect, it } from 'vitest'
import { ATLAS, ATLAS_ICON, ATLAS_LABELS, ATLAS_REGIONS, ATLAS_VARIANTS, atlasCellOffset, atlasCellRegion, atlasIconUv, atlasLabelRegion } from '../constants'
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
    expect(bl[1]).toBeCloseTo(1 - ATLAS.cellH / ATLAS.height)
    expect(tr).toEqual([ATLAS.cellW / ATLAS.width, 1])
  })

  it('区画 32 個と出展名の絵 32 枚が、重ならずにちょうど収まる', () => {
    expect(ATLAS_VARIANTS).toBe(32)
    expect(ATLAS_LABELS.cols * ATLAS_LABELS.rows).toBe(ATLAS_VARIANTS)
    expect(ATLAS.cols * ATLAS.cellW).toBe(ATLAS.width)
    expect(ATLAS.rows * ATLAS.cellH).toBe(ATLAS_LABELS.top)
    expect(ATLAS_LABELS.cols * ATLAS_LABELS.w).toBe(ATLAS.width)
    expect(ATLAS_LABELS.top + ATLAS_LABELS.rows * ATLAS_LABELS.h).toBe(ATLAS.height)
    expect(atlasCellRegion(31)).toMatchObject({ x: 3072, y: 2380 })
    expect(atlasLabelRegion(31)).toEqual({ x: 3584, y: 2960, w: 512, h: 80 })
  })

  it('セル 0 の UV にずらしを足すと、そのセルの UV になる（縦横の大きさが違っても）', () => {
    const { right } = ATLAS_REGIONS
    const cell = atlasCellRegion(13)
    const [du, dv] = atlasCellOffset(13)
    const direct = regionUvs({ ...right, x: cell.x + right.x, y: cell.y + right.y })
    regionUvs(right).forEach(([u, v], i) => {
      expect(u + du).toBeCloseTo(direct[i][0])
      expect(v + dv).toBeCloseTo(direct[i][1])
    })
  })

  it('アイコンの UV は、px に戻すと正円', () => {
    const { ru, rv } = atlasIconUv()
    expect(ru * ATLAS.width).toBeCloseTo(rv * ATLAS.height)
    expect(ru * ATLAS.width).toBeCloseTo(ATLAS_ICON.r * ATLAS_REGIONS.right.w)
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
