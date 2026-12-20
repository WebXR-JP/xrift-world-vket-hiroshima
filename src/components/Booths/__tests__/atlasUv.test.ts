import { describe, expect, it } from 'vitest'
import { hdDescriptionUvs, smallAtlasCellOffset, smallAtlasSlot, smallAtlasUvTransform, toHdUv } from '../atlasUv'
import { ATLAS, ATLAS_VARIANTS, HD_CELL, HD_DESCRIPTION, SMALL_ATLAS, hdCellFile } from '../constants'
import { regionUvs } from '../geometry'

/** 割り付けのセル 0 の UV を、小さい絵のセルの px（左上原点）へ（three と同じ順: repeat・offset のあとにずらし） */
const toSmallPx = (u: number, v: number, cell: number): [number, number] => {
  const { repeat, offset } = smallAtlasUvTransform()
  const [du, dv] = smallAtlasCellOffset(cell)
  return [(u * repeat[0] + offset[0] + du) * SMALL_ATLAS.size, (1 - (v * repeat[1] + offset[1] + dv)) * SMALL_ATLAS.size]
}

const isPow2 = (n: number) => Number.isInteger(Math.log2(n))

describe('小さい絵', () => {
  it('26 セルの枠が 1024 × 1024 に収まり、枠の大きさは 2 の累乗（ミップマップで隣のセルと混ざらない）', () => {
    const last = smallAtlasSlot(ATLAS_VARIANTS - 1)
    expect(last.x + last.w).toBeLessThanOrEqual(SMALL_ATLAS.size)
    expect(last.y + last.h).toBeLessThanOrEqual(SMALL_ATLAS.size)
    expect(isPow2(SMALL_ATLAS.slotW) && isPow2(SMALL_ATLAS.slotH)).toBe(true)
    expect(SMALL_ATLAS.cellW + SMALL_ATLAS.padX * 2).toBe(SMALL_ATLAS.slotW)
    expect(SMALL_ATLAS.cellH + SMALL_ATLAS.padY * 2).toBe(SMALL_ATLAS.slotH)
  })

  it('セルは割り付けのおよそ 1/4（縦横の比はほぼ同じ）', () => {
    expect(SMALL_ATLAS.cellW / ATLAS.cellW).toBeCloseTo(0.25, 1)
    expect(SMALL_ATLAS.cellH / ATLAS.cellH).toBeCloseTo(0.25, 2)
  })

  it.each([0, 5, 13, 25])('セル %i: 割り付けのセル 0 の四隅が、枠の中の絵の四隅へ写る', (cell) => {
    const slot = smallAtlasSlot(cell)
    const [bl, , tr] = regionUvs({ x: 0, y: 0, w: ATLAS.cellW, h: ATLAS.cellH })
    const [x0, y1] = toSmallPx(...bl, cell)
    const [x1, y0] = toSmallPx(...tr, cell)
    expect(x0).toBeCloseTo(slot.x + SMALL_ATLAS.padX)
    expect(y0).toBeCloseTo(slot.y + SMALL_ATLAS.padY)
    expect(x1).toBeCloseTo(slot.x + SMALL_ATLAS.padX + SMALL_ATLAS.cellW)
    expect(y1).toBeCloseTo(slot.y + SMALL_ATLAS.padY + SMALL_ATLAS.cellH)
  })
})

describe('大きい絵', () => {
  it('セル 1 つと紹介文のパネルが並んで入る大きさ（1556 × 512）', () => {
    expect(HD_CELL).toMatchObject({ width: 1556, height: 512 })
    expect(HD_CELL.width).toBeGreaterThanOrEqual(ATLAS.cellW)
    expect(HD_CELL.height).toBeGreaterThanOrEqual(ATLAS.cellH)
    expect(HD_DESCRIPTION.x).toBeGreaterThanOrEqual(ATLAS.cellW)
    expect(HD_DESCRIPTION.x + HD_DESCRIPTION.w).toBeLessThanOrEqual(HD_CELL.width)
    expect(HD_DESCRIPTION.y + HD_DESCRIPTION.h).toBeLessThanOrEqual(HD_CELL.height)
  })

  it('割り付けのセル 0 が、大きい絵の左上（1024 × 472）へ写る', () => {
    const [bl, , tr] = regionUvs({ x: 0, y: 0, w: ATLAS.cellW, h: ATLAS.cellH })
    const [u0, v0] = toHdUv(...bl)
    const [u1, v1] = toHdUv(...tr)
    expect(u0).toBeCloseTo(0)
    expect(u1).toBeCloseTo(ATLAS.cellW / HD_CELL.width)
    expect(v1).toBeCloseTo(1)
    expect(v0).toBeCloseTo(1 - ATLAS.cellH / HD_CELL.height)
  })

  it('紹介文のパネルの UV は HD_DESCRIPTION の範囲を指す', () => {
    const [bl, br, tr, tl] = hdDescriptionUvs()
    expect(bl[0]).toBeCloseTo(HD_DESCRIPTION.x / HD_CELL.width)
    expect(br[0]).toBeCloseTo((HD_DESCRIPTION.x + HD_DESCRIPTION.w) / HD_CELL.width)
    expect(bl[1]).toBeCloseTo(1 - (HD_DESCRIPTION.y + HD_DESCRIPTION.h) / HD_CELL.height)
    expect(tr[1]).toBeCloseTo(1 - HD_DESCRIPTION.y / HD_CELL.height)
    expect(tl).toEqual(hdDescriptionUvs()[3])
  })

  it('ファイルはセルの番号で public/booth-hd/ に置く', () => {
    expect(hdCellFile(12)).toBe('booth-hd/12.webp')
  })
})
