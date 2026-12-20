import { describe, expect, it } from 'vitest'
import { ATLAS_VARIANTS } from '../../components/Booths/constants'
import { CAMERA_BOOTH, EXHIBIT_BOOTHS, assignVariants } from '../../components/Booths/layout'
import { EXHIBITORS, atlasCellForBooth, exhibitorForBooth, exhibitorIndexForBooth } from '..'

// 取り込むたびに組数と中身が変わるので、特定の組数を前提にしない
describe('取り込んだ出展者のデータ', () => {
  it('1〜26 組で、ID は重ならない', () => {
    expect(EXHIBITORS.length).toBeGreaterThanOrEqual(1)
    expect(EXHIBITORS.length).toBeLessThanOrEqual(ATLAS_VARIANTS)
    expect(new Set(EXHIBITORS.map((e) => e.id)).size).toBe(EXHIBITORS.length)
  })

  it('公開する項目だけが入っている（担当者名・Discord ID を公開リポジトリに入れない）', () => {
    const allowed = new Set(['id', 'name', 'description', 'url', 'shortUrl', 'videoUrl', 'modelUrl', 'modelPlacement'])
    for (const e of EXHIBITORS) {
      for (const key of Object.keys(e)) expect(allowed.has(key)).toBe(true)
      for (const key of ['id', 'name', 'description', 'url', 'shortUrl'] as const) expect(typeof e[key]).toBe('string')
    }
  })

  it('出展者の上限とブースの数が同じ', () => {
    expect(EXHIBIT_BOOTHS).toHaveLength(ATLAS_VARIANTS)
  })
})

describe('ブースと出展者の対応', () => {
  it('番号の小さいブースから 1 組ずつ入れ、繰り返さない。残りはブランク', () => {
    expect(exhibitorIndexForBooth(0, 12)).toBe(0)
    expect(exhibitorIndexForBooth(11, 12)).toBe(11)
    expect(exhibitorIndexForBooth(12, 12)).toBeNull()
    expect(exhibitorIndexForBooth(25, 12)).toBeNull()
    expect(exhibitorIndexForBooth(-1, 12)).toBeNull()
    expect(exhibitorForBooth(0)).toBe(EXHIBITORS[0])
    expect(exhibitorForBooth(ATLAS_VARIANTS)).toBeNull()
  })

  it.each([
    [1, 25],
    [12, 14],
    [25, 1],
    [26, 0],
  ])('%i 組ならブランクは %i 個で、どのセルもアトラスに収まる', (count, blanks) => {
    const cells = EXHIBIT_BOOTHS.map((_, i) => atlasCellForBooth(i, count))
    expect(cells.filter((c) => c === count)).toHaveLength(blanks)
    expect(new Set(cells).size).toBe(Math.min(count + 1, ATLAS_VARIANTS))
    expect(Math.max(...cells)).toBeLessThan(ATLAS_VARIANTS)
  })

  it('広場のブースは、映すブースと同じ絵', () => {
    const shown = EXHIBITORS.length - 1
    const cells = assignVariants([...EXHIBIT_BOOTHS, CAMERA_BOOTH], shown)
    expect(cells[EXHIBIT_BOOTHS.length]).toBe(cells[shown])
  })
})
