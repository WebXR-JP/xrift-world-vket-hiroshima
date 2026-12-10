import { describe, expect, it } from 'vitest'
import { VENUE } from '../../../constants'
import { HILL_START_RADIUS, hillHeight } from '../terrain'

const DEG = Math.PI / 180

describe('hillHeight', () => {
  it('段の奥では擁壁の天端の高さから始まる', () => {
    for (const a of [-60, 0, 60]) expect(hillHeight(HILL_START_RADIUS, a * DEG)).toBeCloseTo(VENUE.backWallTop, 0)
  })

  it('段の両端のすぐ外では海の下へ下がる（灰色の崖を見せない）', () => {
    expect(hillHeight(36, 125 * DEG)).toBeLessThan(VENUE.seaLevel)
    expect(hillHeight(36, -125 * DEG)).toBeLessThan(VENUE.seaLevel)
    expect(hillHeight(80, -150 * DEG)).toBeLessThan(VENUE.seaLevel)
  })

  it('西（左）の奥は高く、東（右）の奥は海へ下がる', () => {
    expect(hillHeight(130, -40 * DEG)).toBeGreaterThan(20)
    expect(hillHeight(130, 60 * DEG)).toBeLessThan(VENUE.seaLevel)
  })
})
