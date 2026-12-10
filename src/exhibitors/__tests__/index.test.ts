import { describe, expect, it } from 'vitest'
import { ATLAS_VARIANTS, atlasCellOffset } from '../../components/Booths/constants'
import { CAMERA_BOOTH, EXHIBIT_BOOTHS, assignVariants } from '../../components/Booths/layout'
import { EXHIBITORS, atlasCellForExhibitor, exhibitorForBooth, exhibitorIndexForBooth } from '..'

describe('出展者のデータ', () => {
  it('仮の 12 組で、ID は重ならない', () => {
    expect(EXHIBITORS).toHaveLength(12)
    expect(new Set(EXHIBITORS.map((e) => e.id)).size).toBe(12)
  })

  it('アトラスのセルに収まる', () => {
    expect(EXHIBITORS.length).toBeLessThanOrEqual(ATLAS_VARIANTS)
  })
})

describe('ブースと出展者の対応', () => {
  it('段のブースに出展者を順に割り当て、足りなければ繰り返す', () => {
    expect(exhibitorIndexForBooth(0)).toBe(0)
    expect(exhibitorIndexForBooth(11)).toBe(11)
    expect(exhibitorIndexForBooth(12)).toBe(0)
    expect(exhibitorIndexForBooth(31)).toBe(7)
    expect(exhibitorForBooth(13)).toBe(EXHIBITORS[1])
  })

  it('ブースの絵のセルは出展者と同じ並び。広場のブースは映すブースと同じ絵', () => {
    const cells = assignVariants([...EXHIBIT_BOOTHS, CAMERA_BOOTH], 14)
    expect(cells.slice(0, 3)).toEqual([0, 1, 2])
    expect(cells[EXHIBIT_BOOTHS.length]).toBe(cells[14])
    for (const c of cells) expect(c).toBeLessThan(ATLAS_VARIANTS)
  })

  it('セルのずらしはアトラスの中', () => {
    for (let i = 0; i < EXHIBITORS.length; i++) {
      const [u, v] = atlasCellOffset(atlasCellForExhibitor(i))
      expect(u).toBeGreaterThanOrEqual(0)
      expect(u).toBeLessThan(1)
      expect(v).toBeLessThanOrEqual(0)
      expect(v).toBeGreaterThan(-1)
    }
  })
})
