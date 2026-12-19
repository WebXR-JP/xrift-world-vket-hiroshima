import { describe, expect, it } from 'vitest'
import { BOOTH_COUNTS, BOOTH_GAP, VENUE } from '../../../constants'
import { EXHIBITORS } from '../../../exhibitors'
import { CAMERA_BOOTH, assignVariants, computeBoothLayout, computeRowAngles, countPerSide, defaultTierRows, gapBetween, resolveBoothCounts } from '../layout'

describe('ブースの数と並び', () => {
  const rows = defaultTierRows()
  const layout = computeBoothLayout(BOOTH_COUNTS)

  it('段ごとの数は 6・8・12 に固定（26 個）', () => {
    expect(BOOTH_COUNTS).toEqual([6, 8, 12])
    expect(layout).toHaveLength(26)
    expect(VENUE.tiers.map((_, t) => layout.filter((p) => p.tier === t).length)).toEqual([6, 8, 12])
  })

  it('左右とも、階段の脇から段の端まで等しい間隔で広げる', () => {
    VENUE.tiers.forEach((_, tier) => {
      const angles = layout.filter((p) => p.tier === tier).map((p) => Math.atan2(p.position[0], -p.position[2]))
      const east = angles.filter((a) => a > 0)
      expect(east[0]).toBeCloseTo(rows[tier].minAngle)
      expect(east[east.length - 1]).toBeCloseTo(rows[tier].maxAngle)
      for (let i = 2; i < east.length; i++) expect(east[i] - east[i - 1]).toBeCloseTo(east[1] - east[0])
    })
  })

  it('数を固定しないときも、段の弧から 30 個ほど並べられる', () => {
    expect(computeBoothLayout(null).length).toBeGreaterThanOrEqual(30)
  })

  it('隣のブースとの間は 1.2m 以上あく', () => {
    VENUE.tiers.forEach((_, tier) => {
      const row = layout.filter((p) => p.tier === tier)
      for (let i = 1; i < row.length; i++) {
        const a0 = Math.atan2(row[i - 1].position[0], -row[i - 1].position[2])
        const a1 = Math.atan2(row[i].position[0], -row[i].position[2])
        if (a0 < 0 && a1 > 0) continue
        expect(gapBetween(rows[tier].radius, a1 - a0)).toBeGreaterThanOrEqual(BOOTH_GAP - 1e-9)
      }
    })
  })

  it('間隔を狭めれば数が増える（数を増やせる作り）', () => {
    expect(countPerSide(rows[2], 0.3)).toBeGreaterThan(countPerSide(rows[2]))
  })

  it('数を固定することもできる', () => {
    expect(resolveBoothCounts([2, 4, 6], rows)).toEqual([2, 4, 6])
    expect(computeBoothLayout([2, 4, 6])).toHaveLength(12)
  })

  it('すべて広場の中心を向き、段の上面の高さに置かれる', () => {
    for (const p of layout) {
      const [x, , z] = p.position
      const len = Math.hypot(x, z)
      expect(Math.sin(p.rotationY) * (-x / len) + Math.cos(p.rotationY) * (-z / len)).toBeCloseTo(1)
      expect(p.position[1]).toBe(VENUE.tiers[p.tier].y)
    }
  })

  it('左右に同じ数', () => {
    const row = computeRowAngles(8, rows[0])
    expect(row.filter((a) => a < 0)).toHaveLength(4)
    expect(row[0]).toBeCloseTo(-rows[0].maxAngle)
  })

  it('カメラゾーンのブースは広場の真ん中（カメラゾーンの半径 5m の中）で海を向く', () => {
    expect(Math.hypot(CAMERA_BOOTH.position[0], CAMERA_BOOTH.position[2])).toBeLessThan(2)
    expect(CAMERA_BOOTH.rotationY).toBe(0)
  })

  it('出展者の絵は 1 つのブースにだけ出し、残りは同じブランクの絵', () => {
    const v = assignVariants(layout)
    const n = EXHIBITORS.length
    expect(v.slice(0, n)).toEqual(EXHIBITORS.map((_, i) => i))
    for (const x of v.slice(n)) expect(x).toBe(n)
  })
})
