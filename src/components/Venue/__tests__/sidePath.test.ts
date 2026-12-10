import { describe, expect, it } from 'vitest'
import { SIDE_PATH, VENUE } from '../../../constants'
import { computeSidePathPieces, sidePathPoint, tierLanding } from '../sidePath'

describe('computeSidePathPieces', () => {
  const pieces = computeSidePathPieces()

  it('坂と踊り場が半径の順に切れ目なく続き、最上段の高さで奥の端まで届く', () => {
    for (let i = 1; i < pieces.length; i++) {
      expect(pieces[i].r0).toBeCloseTo(pieces[i - 1].r1)
      expect(pieces[i].y0).toBeCloseTo(pieces[i - 1].y1)
    }
    expect(pieces[0].r0).toBe(SIDE_PATH.start)
    expect(pieces[pieces.length - 1].r1).toBe(SIDE_PATH.end)
    expect(pieces[pieces.length - 1].y1).toBe(VENUE.tiers[VENUE.tiers.length - 1].y)
  })

  it('坂は一定の勾配（22° 以下）', () => {
    for (const p of pieces.filter((q) => q.y1 !== q.y0)) {
      expect((p.y1 - p.y0) / (p.r1 - p.r0)).toBeCloseTo(SIDE_PATH.grade)
    }
  })

  it('各段の踊り場は段の高さで、段の半径の範囲に 1.2m 以上かかる（段へ出入りできる）', () => {
    VENUE.tiers.forEach((t, i) => {
      const l = tierLanding(i)
      expect(l.y0).toBe(t.y)
      expect(Math.min(l.r1, t.rOut) - Math.max(l.r0, t.rIn)).toBeGreaterThan(1.2)
    })
  })
})

describe('sidePathPoint', () => {
  it('s=0 は段の端の面の上、s が増えると段から離れる（左右対称）', () => {
    const r = 20
    const [x0, , z0] = sidePathPoint(1, r, 0, 0)
    expect(Math.atan2(x0, -z0)).toBeCloseTo(VENUE.halfSpan)
    const [x1, , z1] = sidePathPoint(1, r, SIDE_PATH.width, 0)
    expect(Math.atan2(x1, -z1)).toBeGreaterThan(VENUE.halfSpan)
    const [lx, , lz] = sidePathPoint(-1, r, SIDE_PATH.width, 0)
    expect(lx).toBeCloseTo(-x1)
    expect(lz).toBeCloseTo(z1)
  })
})
