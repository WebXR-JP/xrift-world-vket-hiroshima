import { describe, expect, it } from 'vitest'
import { buildBackdropGeometry, buildBookGeometry, buildGoodsGeometry, buildPopGeometry } from '../artGeometry'
import { buildClothGeometry } from '../cloth'
import {
  ATLAS,
  ATLAS_ICON,
  ATLAS_LABELS,
  ATLAS_QR,
  ATLAS_REGIONS,
  ATLAS_VARIANTS,
  atlasCellOffset,
  atlasCellRegion,
  atlasIconUv,
  atlasLabelRegion,
  atlasQrRegion,
} from '../constants'
import { buildBoothStructureGeometry, regionUvs } from '../geometry'

const quads = (g: ReturnType<typeof buildBookGeometry>) => (g.getIndex()?.count ?? 0) / 6

describe('アトラス', () => {
  it('4096 × 4096 まで。区画はセルの中に収まり、互いに重ならない', () => {
    expect(ATLAS.width).toBeLessThanOrEqual(4096)
    expect(ATLAS.height).toBeLessThanOrEqual(4096)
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

  it('区画（ブランク 1 つを含む）・QR・出展名の絵が、出展者 26 組分、重ならずに収まる', () => {
    expect(ATLAS_VARIANTS).toBe(26)
    expect(ATLAS.cols * ATLAS.rows).toBeGreaterThanOrEqual(ATLAS_VARIANTS)
    expect(ATLAS_QR.cols * ATLAS_QR.rows).toBeGreaterThanOrEqual(ATLAS_VARIANTS)
    expect(ATLAS_LABELS.cols * ATLAS_LABELS.rows).toBeGreaterThanOrEqual(ATLAS_VARIANTS)
    expect(ATLAS.cols * ATLAS.cellW).toBe(ATLAS.width)
    expect(ATLAS.rows * ATLAS.cellH).toBe(ATLAS_QR.top)
    expect(ATLAS_QR.cols * ATLAS_QR.size).toBeLessThanOrEqual(ATLAS.width)
    expect(ATLAS_QR.top + ATLAS_QR.rows * ATLAS_QR.size).toBe(ATLAS_LABELS.top)
    expect(ATLAS_LABELS.cols * ATLAS_LABELS.w).toBe(ATLAS.width)
    expect(ATLAS_LABELS.top + ATLAS_LABELS.rows * ATLAS_LABELS.h).toBe(ATLAS.height)
    expect(atlasCellRegion(ATLAS_VARIANTS - 1)).toMatchObject({ x: 1024, y: 6 * 472 })
    expect(atlasQrRegion(ATLAS_VARIANTS - 1)).toEqual({ x: 12 * 236, y: 3304 + 236, w: 236, h: 236 })
    expect(atlasLabelRegion(ATLAS_VARIANTS - 1)).toEqual({ x: 512, y: 4016, w: 512, h: 80 })
  })

  it('セル 0 の UV にずらしを足すと、そのセルの UV になる', () => {
    const { backdrop } = ATLAS_REGIONS
    const cell = atlasCellRegion(13)
    const [du, dv] = atlasCellOffset(13)
    const direct = regionUvs({ ...backdrop, x: cell.x + backdrop.x, y: cell.y + backdrop.y })
    regionUvs(backdrop).forEach(([u, v], i) => {
      expect(u + du).toBeCloseTo(direct[i][0])
      expect(v + dv).toBeCloseTo(direct[i][1])
    })
  })

  it('案内板のアイコンは小物の区画の中の正円', () => {
    const { ru, rv } = atlasIconUv()
    expect(ru * ATLAS.width).toBeCloseTo(rv * ATLAS.height)
    expect(ru * ATLAS.width).toBeCloseTo(ATLAS_ICON.r * ATLAS_REGIONS.goods.w)
    expect(ATLAS_ICON.r * ATLAS_REGIONS.goods.w).toBeLessThanOrEqual(ATLAS_REGIONS.goods.h / 2)
  })
})

describe('ブースのジオメトリ', () => {
  it('構造に NaN が無く、軽い（33 個で 2 万三角形未満）', () => {
    const structure = buildBoothStructureGeometry()
    for (const v of structure.getAttribute('position').array) expect(Number.isFinite(v)).toBe(true)
    expect(((structure.getIndex()?.count ?? 0) / 3) * 33).toBeLessThan(20000)
  })

  it('布は 5 面（前・上・左右・裏）、本・小物・ポップは底の無い箱', () => {
    expect(quads(buildClothGeometry())).toBe(5)
    expect(quads(buildBookGeometry())).toBe(5)
    expect(quads(buildGoodsGeometry())).toBe(5)
    expect(quads(buildPopGeometry())).toBe(5)
  })

  it('背景画像の UV は、背景の区画の端から端まで使い、外へ出ない', () => {
    const uv = buildBackdropGeometry().getAttribute('uv')
    const r = ATLAS_REGIONS.backdrop
    const us = Array.from({ length: uv.count }, (_, i) => uv.getX(i) * ATLAS.width)
    const vs = Array.from({ length: uv.count }, (_, i) => (1 - uv.getY(i)) * ATLAS.height)
    expect(Math.min(...us)).toBeCloseTo(r.x)
    expect(Math.max(...us)).toBeCloseTo(r.x + r.w)
    expect(Math.min(...vs)).toBeCloseTo(r.y)
    expect(Math.max(...vs)).toBeCloseTo(r.y + r.h)
  })

  it('絵を貼るものは頂点カラーを持つ（光を受けない面の明暗のため）', () => {
    const geometries = [buildBackdropGeometry(), buildClothGeometry(), buildBookGeometry(), buildGoodsGeometry(), buildPopGeometry()]
    for (const g of geometries) expect(g.getAttribute('color')).toBeDefined()
  })
})
