import { describe, expect, it } from 'vitest'
import {
  BOARD_ICON,
  BOARD_LABEL,
  BOARD_QR,
  boardAtlasLayout,
  boardIconOffset,
  boardIconRegion,
  boardIconUv,
  boardLabelRegion,
  boardQrRegion,
} from '../boardAtlas'
import { ATLAS_REGIONS, ATLAS_VARIANTS, type AtlasRegion, atlasCellCount } from '../constants'

const overlaps = (a: AtlasRegion, b: AtlasRegion) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** 出展者の数のときの、すべての絵の範囲 */
const allRegions = (count: number): AtlasRegion[] => {
  const layout = boardAtlasLayout(count)
  const n = Array.from({ length: count }, (_, i) => i)
  const cells = Array.from({ length: atlasCellCount(count) }, (_, i) => i)
  return [
    ...n.map((i) => boardLabelRegion(layout, i)),
    ...n.map((i) => boardQrRegion(layout, i)),
    // アイコンは端の色で広げた枠ごと
    ...cells.map((c) => {
      const r = boardIconRegion(layout, c)
      return { x: r.x - BOARD_ICON.pad, y: r.y - BOARD_ICON.pad, w: BOARD_ICON.slot, h: BOARD_ICON.slot }
    }),
  ]
}

describe('案内板の絵の割り付け', () => {
  it.each([1, 12, ATLAS_VARIANTS])('%i 組: すべて収まり、重ならない', (count) => {
    const layout = boardAtlasLayout(count)
    const regions = allRegions(count)
    for (const r of regions) {
      expect(r.x).toBeGreaterThanOrEqual(0)
      expect(r.x + r.w).toBeLessThanOrEqual(layout.width)
      expect(r.y + r.h).toBeLessThanOrEqual(layout.height)
    }
    regions.forEach((a, i) => {
      for (const b of regions.slice(i + 1)) expect(overlaps(a, b)).toBe(false)
    })
  })

  it('大きさは中身が入る 2 の累乗で小さいもの', () => {
    expect(boardAtlasLayout(12)).toMatchObject({ width: 2048, height: 1024 })
    expect(boardAtlasLayout(ATLAS_VARIANTS)).toMatchObject({ width: 2048, height: 2048 })
    for (const count of [1, 12, ATLAS_VARIANTS]) {
      const { height } = boardAtlasLayout(count)
      const bottom = Math.max(...allRegions(count).map((r) => r.y + r.h))
      expect(bottom).toBeLessThanOrEqual(height)
      expect(bottom).toBeGreaterThan(height / 2)
    }
  })

  it('出展名・QR・アイコンは元の解像度のまま', () => {
    const layout = boardAtlasLayout(12)
    expect(boardLabelRegion(layout, 0)).toMatchObject({ w: BOARD_LABEL.w, h: BOARD_LABEL.h })
    expect(boardQrRegion(layout, 0)).toMatchObject({ w: BOARD_QR.size, h: BOARD_QR.size })
    expect(boardIconRegion(layout, 0)).toMatchObject({ w: ATLAS_REGIONS.goods.w, h: ATLAS_REGIONS.goods.h })
  })

  it('アイコンの円は、写した小物の区画の中の正円', () => {
    const layout = boardAtlasLayout(12)
    const { u, v, ru, rv } = boardIconUv(layout)
    const r = boardIconRegion(layout, 0)
    expect(ru * layout.width).toBeCloseTo(rv * layout.height)
    expect((u - ru) * layout.width).toBeGreaterThanOrEqual(r.x)
    expect((u + ru) * layout.width).toBeLessThanOrEqual(r.x + r.w)
    expect((1 - v - rv) * layout.height).toBeGreaterThanOrEqual(r.y)
    expect((1 - v + rv) * layout.height).toBeLessThanOrEqual(r.y + r.h)
  })

  it('セル 0 のアイコンにずらしを足すと、そのセルのアイコンになる', () => {
    const layout = boardAtlasLayout(ATLAS_VARIANTS)
    const a = boardIconRegion(layout, 0)
    const b = boardIconRegion(layout, 23)
    const [du, dv] = boardIconOffset(layout, 23)
    expect(a.x / layout.width + du).toBeCloseTo(b.x / layout.width)
    expect(1 - a.y / layout.height + dv).toBeCloseTo(1 - b.y / layout.height)
  })
})
