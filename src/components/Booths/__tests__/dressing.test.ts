import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { EXHIBITORS } from '../../../exhibitors'
import { PLACARD, clothMatrix } from '../cloth'
import { tableTopY } from '../table'
import { BOOKS_PER_BOOTH, itemPatternFor } from '../items'
import { boothDress, boothDresses, boothInstanceSets } from '../dressing'
import { CAMERA_BOOTH, EXHIBIT_BOOTHS } from '../layout'

const PLACEMENTS = [...EXHIBIT_BOOTHS, CAMERA_BOOTH]

describe('ブースの飾り付け', () => {
  it('出展者のブースは ID の並べ方、余ったブースはブランク', () => {
    expect(boothDress(0)).toEqual({ cell: 0, blank: false, pattern: itemPatternFor(EXHIBITORS[0].id) })
    expect(boothDress(EXHIBITORS.length)).toMatchObject({ cell: EXHIBITORS.length, blank: true })
  })

  it('広場のブースは、映す段のブースと同じ飾り付け', () => {
    const dresses = boothDresses(PLACEMENTS, 5)
    expect(dresses[dresses.length - 1]).toEqual(dresses[5])
  })

  it('インスタンスの数は、映すブースを変えても変わらない', () => {
    const a = boothInstanceSets(PLACEMENTS, boothDresses(PLACEMENTS, 0))
    const b = boothInstanceSets(PLACEMENTS, boothDresses(PLACEMENTS, 31))
    for (const key of Object.keys(a) as (keyof typeof a)[]) expect(b[key].matrices).toHaveLength(a[key].matrices.length)
    expect(a.books.matrices).toHaveLength(PLACEMENTS.length * BOOKS_PER_BOOTH)
    expect(a.books.cells).toHaveLength(a.books.matrices.length)
  })

  it('インスタンスごとに、どのブースのものかを持つ（大きい絵のブースの部品を隠すため）', () => {
    const sets = boothInstanceSets(PLACEMENTS, boothDresses(PLACEMENTS, 0))
    expect(sets.books.owners).toHaveLength(sets.books.matrices.length)
    expect(sets.books.owners.slice(0, BOOKS_PER_BOOTH + 1)).toEqual([...Array(BOOKS_PER_BOOTH).fill(0), 1])
    expect(sets.base.owners).toEqual(PLACEMENTS.map((_, i) => i))
  })

  it('ブランクブースの札は、机の上に立つ', () => {
    const p = new Vector3().setFromMatrixPosition(clothMatrix(true))
    expect(p.y).toBeCloseTo(tableTopY() + PLACARD.height)
  })
})
