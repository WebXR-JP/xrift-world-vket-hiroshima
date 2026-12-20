import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { smallAtlasSlot } from '../../../src/components/Booths/atlasUv'
import { ATLAS_REGIONS, ATLAS_VARIANTS, HD_CELL, HD_DESCRIPTION, SMALL_ATLAS } from '../../../src/components/Booths/constants'
import { atlasCells, composeBoothAtlas, composeHdCell } from '../boothAtlas'

const solid = (width: number, height: number, background: string) =>
  sharp({ create: { width, height, channels: 3, background } }).png().toBuffer()

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

/** 背景画像の区画だけ色を変えたセルの絵（ほかは隙間の色） */
const cellWithBackdrop = async (gap: string, backdrop: string) => {
  const { x, y, w, h } = ATLAS_REGIONS.backdrop
  return sharp(await solid(1024, 472, gap))
    .composite([{ input: await solid(w, h, backdrop), left: x, top: y }])
    .png()
    .toBuffer()
}

type Raw = { data: Buffer; width: number; height: number }
const decode = async (webp: Buffer): Promise<Raw> => {
  const { data, info } = await sharp(webp).raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}
/** その点の色が、期待した色とほぼ同じか（WebP なのでわずかにずれる） */
const expectColorAt = ({ data, width }: Raw, x: number, y: number, hex: string, tolerance = 6) => {
  const i = (y * width + x) * 3
  rgb(hex).forEach((c, k) => expect(Math.abs(data[i + k] - c)).toBeLessThanOrEqual(tolerance))
}

describe('セルの並び', () => {
  const b = (s: string) => Buffer.from(s)
  it.each([1, 12, 25])('%i 組: ブランクの絵は、出展者の次のセルに 1 つだけ', (n) => {
    const cells = atlasCells({ panels: Array.from({ length: n }, (_, i) => b(`p${i}`)), blank: b('blank') })
    expect(cells.map(String)).toEqual([...Array.from({ length: n }, (_, i) => `p${i}`), 'blank'])
  })

  it(`${ATLAS_VARIANTS} 組: ブランクは入れない`, () => {
    const cells = atlasCells({ panels: Array.from({ length: ATLAS_VARIANTS }, () => b('p')), blank: b('blank') })
    expect(cells.map(String)).not.toContain('blank')
  })
})

describe('小さい絵', () => {
  let atlas: Raw
  beforeAll(async () => {
    atlas = await decode(
      await composeBoothAtlas([await cellWithBackdrop('#000000', '#ff0000'), await cellWithBackdrop('#000000', '#00ff00')]),
    )
  })

  it('1024 × 1024 で、セルは割り付けと同じ並びの枠に入る', async () => {
    expect(atlas.width).toBe(SMALL_ATLAS.size)
    const at = (cell: number) => smallAtlasSlot(cell)
    expectColorAt(atlas, at(0).x + 128, at(0).y + 40, '#ff0000')
    expectColorAt(atlas, at(1).x + 128, at(1).y + 40, '#00ff00')
  })

  it('枠のまわり（隙間の色だったところ）は背景画像の端の色で埋まる', () => {
    const slot = smallAtlasSlot(1)
    // 枠の左上の角の近くと、背景画像の上の縁の上（枠の境目の 1px は WebP の色の間引きで隣と混ざるので、2px 内側を見る）
    expectColorAt(atlas, slot.x + 2, slot.y + 2, '#00ff00', 12)
    expectColorAt(atlas, slot.x + 128, slot.y + 1, '#00ff00', 12)
  })
})

describe('大きい絵', () => {
  it('1556 × 512。左にセルを左上に置き、右に紹介文のパネルの絵を HD_DESCRIPTION の位置に置く', async () => {
    const description = await solid(HD_DESCRIPTION.w, HD_DESCRIPTION.h, '#00ff00')
    const hd = await decode(await composeHdCell(await cellWithBackdrop('#000000', '#0000ff'), description))
    expect(hd.width).toBe(HD_CELL.width)
    expect(hd.height).toBe(HD_CELL.height)
    expect(hd.data.length).toBe(HD_CELL.width * HD_CELL.height * 3)
    expectColorAt(hd, 500, 100, '#0000ff')
    // 背景画像のまわりの隙間も、端の色で埋まる
    expectColorAt(hd, 0, 0, '#0000ff', 12)
    // セルの下（帯の区画のさらに下）は地の色
    expectColorAt(hd, 500, 500, '#F3F4F6', 12)
    // 紹介文のパネルの絵と、そのまわり（隙間）は地の色
    expectColorAt(hd, HD_DESCRIPTION.x + 264, HD_DESCRIPTION.y + 216, '#00ff00')
    expectColorAt(hd, 1026, 250, '#F3F4F6', 12)
    expectColorAt(hd, HD_DESCRIPTION.x - 2, 100, '#F3F4F6', 12)
  })

  it('紹介文の絵が無いセル（ブランク）は、地の色のまま', async () => {
    const hd = await decode(await composeHdCell(await cellWithBackdrop('#000000', '#0000ff'), null))
    expect(hd.width).toBe(HD_CELL.width)
    expectColorAt(hd, HD_DESCRIPTION.x + 264, HD_DESCRIPTION.y + 216, '#F3F4F6', 12)
  })
})
