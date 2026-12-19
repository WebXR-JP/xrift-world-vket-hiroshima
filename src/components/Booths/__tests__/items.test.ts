import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { BOOK, BOOKS_PER_BOOTH, GOODS_PER_BOOTH, ITEM_PATTERNS, POP, bookMatrices, goodsMatrices, hashId, itemPatternFor, popMatrix, standLift } from '../items'
import { tableArea, tableTopY } from '../table'

describe('頒布物の並べ方', () => {
  it('3 通りあり、どれも本と小物の数がそろう', () => {
    expect(ITEM_PATTERNS).toHaveLength(3)
    for (const p of ITEM_PATTERNS) {
      expect(p.books).toHaveLength(BOOKS_PER_BOOTH)
      expect(p.goods).toHaveLength(GOODS_PER_BOOTH)
    }
  })

  it('置き場所はどれも机の上（布の上の面より上、机の範囲の中）', () => {
    const t = tableArea()
    ITEM_PATTERNS.forEach((_, i) => {
      for (const m of [...bookMatrices(i, false), ...goodsMatrices(i, false), popMatrix(i, false)]) {
        const p = new Vector3().setFromMatrixPosition(m)
        expect(p.x).toBeGreaterThan(t.x0)
        expect(p.x).toBeLessThan(t.x1)
        expect(p.z).toBeGreaterThan(t.z0)
        expect(p.z).toBeLessThan(t.z1)
        expect(p.y).toBeGreaterThan(tableTopY())
      }
    })
  })

  it('立てた本は、手前の下の角が机に着く高さまで持ち上げる', () => {
    expect(standLift(BOOK.d, 0)).toBeCloseTo(BOOK.d / 2)
    expect(standLift(BOOK.d, Math.PI / 2)).toBeCloseTo(0)
  })

  it('ブランクブースには何も置かない（ポップの札も）', () => {
    for (const m of [...bookMatrices(0, true), ...goodsMatrices(0, true), popMatrix(0, true)]) expect(m.determinant()).toBe(0)
  })

  it('ポップの札は来場者の側（+Z）を向き、後ろへ傾く', () => {
    const m = popMatrix(0, false)
    const front = new Vector3(0, 0, 1).transformDirection(m)
    expect(front.z).toBeGreaterThan(0.9)
    expect(front.y).toBeGreaterThan(0)
    expect(POP.w / POP.h).toBeCloseTo(Math.SQRT2, 1)
  })

  it('ポップの札は、本や小物と重ならない', () => {
    ITEM_PATTERNS.forEach((p) => {
      const half = POP.w / 2
      for (const b of p.books) expect(Math.abs(b.x - p.pop.x) > half + BOOK.w / 2 || Math.abs(b.z - p.pop.z) > 0.2).toBe(true)
      for (const g of p.goods) expect(Math.abs(g.x - p.pop.x) > half + 0.05 || Math.abs(g.z - p.pop.z) > 0.15).toBe(true)
    })
  })

  it('並べ方は出展者の ID から決まり、同じ ID はいつも同じ', () => {
    expect(itemPatternFor('abc')).toBe(itemPatternFor('abc'))
    const ids = Array.from({ length: 60 }, (_, i) => `exhibitor-${i}`)
    expect(new Set(ids.map(itemPatternFor)).size).toBe(3)
  })

  it('hashId は FNV-1a（入稿システムと同じ値）', () => {
    expect(hashId('')).toBe(0x811c9dc5)
    expect(hashId('a')).toBe(0xe40c292c)
  })
})
