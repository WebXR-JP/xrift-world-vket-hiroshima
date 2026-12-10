import { describe, expect, it } from 'vitest'
import { VENUE } from '../../../constants'
import { computePierPostZs, computePlazaPostAngles, pierOpeningHalfAngle, sidePathEntryAngle } from '../fence'

describe('computePlazaPostAngles', () => {
  it('外側の道の入口から桟橋の口まで、左右対称に並ぶ', () => {
    const [east, west] = computePlazaPostAngles()
    expect(east.length).toBe(west.length)
    expect(east[0]).toBeGreaterThan(VENUE.halfSpan + sidePathEntryAngle())
    expect(east[east.length - 1]).toBeCloseTo(Math.PI - pierOpeningHalfAngle())
    east.forEach((a, i) => expect(west[i]).toBe(-a))
  })

  it('桟橋の口は桟橋の幅より広い', () => {
    expect(VENUE.plazaRadius * Math.sin(pierOpeningHalfAngle())).toBeGreaterThan(VENUE.pier.halfWidth)
  })
})

describe('computePierPostZs', () => {
  it('桟橋の上に、付け根から先端へ並ぶ', () => {
    const zs = computePierPostZs()
    for (let i = 1; i < zs.length; i++) expect(zs[i]).toBeGreaterThan(zs[i - 1])
    expect(zs[0]).toBeGreaterThan(VENUE.pier.zStart)
    expect(zs[zs.length - 1]).toBeLessThan(VENUE.pier.zEnd)
  })
})
