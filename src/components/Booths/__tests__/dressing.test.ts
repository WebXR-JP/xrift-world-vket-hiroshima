import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { EXHIBITORS } from '../../../exhibitors'
import { PLACARD, clothMatrix } from '../cloth'
import { tableTopY } from '../table'
import { boothDress, boothDresses, boothInstanceSets } from '../dressing'
import { CAMERA_BOOTH, EXHIBIT_BOOTHS } from '../layout'

const PLACEMENTS = [...EXHIBIT_BOOTHS, CAMERA_BOOTH]

describe('ブースの飾り付け', () => {
  it('出展者のブースはセルにその出展者、余ったブースはブランク', () => {
    expect(boothDress(0)).toEqual({ cell: 0, blank: false })
    expect(boothDress(EXHIBITORS.length)).toEqual({ cell: EXHIBITORS.length, blank: true })
  })

  it('広場のブースは、映す段のブースと同じ飾り付け', () => {
    const dresses = boothDresses(PLACEMENTS, 5)
    expect(dresses[dresses.length - 1]).toEqual(dresses[5])
  })

  it('インスタンスの数は、映すブースを変えても変わらない', () => {
    const a = boothInstanceSets(PLACEMENTS, boothDresses(PLACEMENTS, 0))
    const b = boothInstanceSets(PLACEMENTS, boothDresses(PLACEMENTS, 31))
    for (const key of Object.keys(a) as (keyof typeof a)[]) expect(b[key].matrices).toHaveLength(a[key].matrices.length)
    expect(Object.keys(a).sort()).toEqual(['base', 'cloth'])
    expect(a.base.matrices).toHaveLength(PLACEMENTS.length)
    expect(a.cloth.matrices).toHaveLength(PLACEMENTS.length)
    expect(a.cloth.cells).toHaveLength(a.cloth.matrices.length)
  })

  it('インスタンスごとに、どのブースのものかを持つ（大きい絵のブースの部品を隠すため）', () => {
    const sets = boothInstanceSets(PLACEMENTS, boothDresses(PLACEMENTS, 0))
    expect(sets.base.owners).toEqual(PLACEMENTS.map((_, i) => i))
    expect(sets.cloth.owners).toEqual(PLACEMENTS.map((_, i) => i))
  })

  it('ブランクブースの札は、机の上に立つ', () => {
    const p = new Vector3().setFromMatrixPosition(clothMatrix(true))
    expect(p.y).toBeCloseTo(tableTopY() + PLACARD.height)
  })
})
