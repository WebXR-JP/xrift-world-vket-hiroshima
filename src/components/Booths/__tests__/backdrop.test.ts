import { describe, expect, it } from 'vitest'
import { ATLAS_REGIONS, BOOTH } from '../constants'
import { FACET_SHADE, backdropFraction, backdropShade, foldFractions, tableHiddenFraction } from '../backdrop'
import { foldDistances, unfoldedLength } from '../shape'

describe('背景画像の割り付け', () => {
  it('背景の区画は、広げた壁と同じ縦横比', () => {
    expect(unfoldedLength() / BOOTH.height).toBeCloseTo(ATLAS_REGIONS.backdrop.w / ATLAS_REGIONS.backdrop.h, 2)
  })

  it('広げた壁の左下が画像の左下、右上が右上', () => {
    expect(backdropFraction(0, 0)).toEqual([0, 1])
    const [x, y] = backdropFraction(unfoldedLength(), BOOTH.height)
    expect(x).toBeCloseTo(1)
    expect(y).toBeCloseTo(0)
  })

  it('折れ目は 4 つで、左右対称', () => {
    const f = foldFractions()
    expect(f).toHaveLength(4)
    expect(f[0] + f[3]).toBeCloseTo(1)
    expect(f[1] + f[2]).toBeCloseTo(1)
  })

  it('机で隠れる範囲は、中央を挟んで左右対称で、天板の高さまで', () => {
    const t = tableHiddenFraction()
    expect(t.x0 + t.x1).toBeCloseTo(1)
    expect(t.x0).toBeLessThan(foldFractions()[0])
    expect(1 - t.y0).toBeCloseTo(BOOTH.table.height / BOOTH.height)
  })
})

describe('backdropShade', () => {
  const mid = (foldDistances()[2] + foldDistances()[3]) / 2

  it('足元は暗く、0.5m より上は面の明るさのまま', () => {
    expect(backdropShade(2, mid, 0)).toBeLessThan(0.75)
    expect(backdropShade(2, mid, 1.5)).toBeCloseTo(FACET_SHADE[2])
  })

  it('折れ目の際は暗い', () => {
    expect(backdropShade(2, foldDistances()[2], 1.5)).toBeLessThan(backdropShade(2, mid, 1.5))
  })
})
