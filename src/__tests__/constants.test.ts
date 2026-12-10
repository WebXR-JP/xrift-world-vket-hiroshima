import { describe, expect, it } from 'vitest'
import { CARVED_STEPS, SIDE_PATH, VENUE, polar, tierBaseY, tierFrontDepth, tierStairsOverhang } from '../constants'

describe('polar', () => {
  it('角度 0 は北（-Z）、90° は東（+X）', () => {
    const [x0, , z0] = polar(10, 0, 0)
    expect(x0).toBeCloseTo(0)
    expect(z0).toBeCloseTo(-10)
    const [x1, , z1] = polar(10, Math.PI / 2, 0)
    expect(x1).toBeCloseTo(10)
    expect(z1).toBeCloseTo(0)
  })
})

describe('段の寸法', () => {
  it('段は内から外へ隙間なく続き、高さが上がる', () => {
    VENUE.tiers.forEach((t, i) => {
      if (i > 0) expect(t.rIn).toBe(VENUE.tiers[i - 1].rOut)
      expect(t.y).toBeGreaterThan(tierBaseY(i))
    })
    expect(VENUE.tiers[0].rIn).toBe(VENUE.plazaRadius)
  })

  it('階段の段数×蹴上げが段の高低差と一致する', () => {
    VENUE.tiers.forEach((t, i) => {
      expect(t.steps * VENUE.stairs.rise).toBeCloseTo(t.y - tierBaseY(i))
    })
  })

  it('段の上面は +2・+5・+8（段のあいだに 3m 前後の壁が見える）', () => {
    expect(VENUE.tiers.map((t) => t.y)).toEqual([2, 5, 8])
  })

  it('中央の階段は、切り込む分と張り出す分を足すと段数×踏み面', () => {
    for (const t of VENUE.tiers) {
      expect(tierFrontDepth(t) + tierStairsOverhang(t)).toBeCloseTo(t.steps * VENUE.stairs.tread)
      expect(tierFrontDepth(t)).toBeLessThanOrEqual(CARVED_STEPS * VENUE.stairs.tread + 1e-9)
    }
  })
})

describe('外側の道', () => {
  it('勾配は 22° 以下', () => {
    expect(Math.atan(SIDE_PATH.grade)).toBeLessThan((22 * Math.PI) / 180)
  })
})
