import { describe, expect, it } from 'vitest'
import { buildBackdropGeometry, buildBookGeometry, buildGoodsGeometry, buildPopGeometry } from '../artGeometry'
import { buildClothGeometry } from '../cloth'
import { ATLAS, HD_CELL } from '../constants'
import { buildHdArtGeometry, hdArtKey } from '../hdArtGeometry'
import { ITEM_PATTERNS } from '../items'

const vertices = (g: { getAttribute: (n: string) => { count: number } }) => g.getAttribute('position').count

describe('大きい絵のブースのまとめたジオメトリ', () => {
  it('出展者のブースは 5 種の部品をすべて（本・小物は並べ方の数だけ）まとめる', () => {
    const p = ITEM_PATTERNS[1]
    const expected =
      vertices(buildBackdropGeometry()) +
      vertices(buildClothGeometry()) +
      vertices(buildBookGeometry()) * p.books.length +
      vertices(buildGoodsGeometry()) * p.goods.length +
      vertices(buildPopGeometry())
    expect(vertices(buildHdArtGeometry({ pattern: 1, blank: false }))).toBe(expected)
  })

  it('ブランクブースは背景画像と札だけ（大きさ 0 の頒布物は入れない）', () => {
    const expected = vertices(buildBackdropGeometry()) + vertices(buildClothGeometry())
    expect(vertices(buildHdArtGeometry({ pattern: 0, blank: true }))).toBe(expected)
  })

  it('UV は大きい絵のセルの範囲（左上の 1024 × 472）の中', () => {
    const uv = buildHdArtGeometry({ pattern: 2, blank: false }).getAttribute('uv')
    const bottom = 1 - ATLAS.cellH / HD_CELL.height
    for (let i = 0; i < uv.count; i++) {
      expect(uv.getX(i)).toBeGreaterThanOrEqual(-1e-6)
      expect(uv.getX(i)).toBeLessThanOrEqual(1 + 1e-6)
      expect(uv.getY(i)).toBeGreaterThanOrEqual(bottom - 1e-6)
      expect(uv.getY(i)).toBeLessThanOrEqual(1 + 1e-6)
    }
  })

  it('頂点カラー（面の明暗）を引き継ぐ', () => {
    const g = buildHdArtGeometry({ pattern: 0, blank: false })
    expect(g.getAttribute('color').count).toBe(vertices(g))
  })

  it('使い回しの鍵は、並べ方とブランクかどうかで決まる（セルによらない）', () => {
    expect(hdArtKey({ pattern: 1, blank: false })).toBe(hdArtKey({ pattern: 1, blank: false }))
    expect(hdArtKey({ pattern: 1, blank: false })).not.toBe(hdArtKey({ pattern: 2, blank: false }))
    expect(hdArtKey({ pattern: 0, blank: true })).not.toBe(hdArtKey({ pattern: 0, blank: false }))
  })
})
