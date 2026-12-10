import { describe, expect, it } from 'vitest'
import { VENUE, tierStairsHalfAngle } from '../../../constants'
import { railingRanges } from '../railings'

describe('railingRanges', () => {
  it('段の端から端まで、中央の階段の口だけ空ける', () => {
    VENUE.tiers.forEach((t, i) => {
      const [[a0, a1], [b0, b1]] = railingRanges(i)
      expect(a0).toBe(-VENUE.halfSpan)
      expect(b1).toBe(VENUE.halfSpan)
      expect(-a1).toBeGreaterThan(tierStairsHalfAngle(t))
      expect(b0).toBeGreaterThan(tierStairsHalfAngle(t))
    })
  })
})
