import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  BOARD_ICON,
  boardAtlasLayout,
  boardIconRegion,
  boardLabelRegion,
  boardQrRegion,
} from '../../../src/components/Booths/boardAtlas'
import { ATLAS_REGIONS } from '../../../src/components/Booths/constants'
import { BOARD_COLORS } from '../../../src/components/GuideBoard/colors'
import { boardAtlasLayers, composeBoardAtlas } from '../boardAtlasImage'
import { drawQrTile } from '../qrTile'

const solid = (width: number, height: number, background: string | { r: number; g: number; b: number; alpha: number }) =>
  sharp({ create: { width, height, channels: 4, background } }).png().toBuffer()

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

const exhibitor = (i: number) => ({
  id: `e${i}`,
  name: '',
  description: '',
  url: `https://example.com/${i}`,
  shortUrl: `https://entry.example.com/go/${i}`,
})

/** 小物の区画だけ色を変えたセルの絵 */
const cellWithGoods = async (color: string) => {
  const { x, y, w, h } = ATLAS_REGIONS.goods
  return sharp(await solid(1024, 472, '#000000'))
    .composite([{ input: await solid(w, h, color), left: x, top: y }])
    .png()
    .toBuffer()
}

describe('案内板の絵の並べ方', () => {
  it('QR には出展者の URL ではなく、短い転送 URL を入れ、出展者の並びの順に置く', async () => {
    const source = { exhibitors: [0, 1].map(exhibitor), labels: [], cells: [] }
    const layout = boardAtlasLayout(2)
    const qrs = (await boardAtlasLayers(source)).filter((l) => l.raw)
    expect(qrs.map((l) => [l.left, l.top])).toEqual([0, 1].map((i) => [boardQrRegion(layout, i).x, boardQrRegion(layout, i).y]))
    expect(qrs[0].input.equals(drawQrTile('https://entry.example.com/go/0'))).toBe(true)
  })
})

describe('案内板の絵', () => {
  let data: Buffer
  let width: number
  const layout = boardAtlasLayout(2)
  beforeAll(async () => {
    const webp = await composeBoardAtlas({
      exhibitors: [0, 1].map(exhibitor),
      labels: [await solid(512, 80, '#ffffff'), await solid(512, 80, { r: 255, g: 255, b: 255, alpha: 0 })],
      cells: [await cellWithGoods('#ff0000'), await cellWithGoods('#00ff00'), await cellWithGoods('#0000ff')],
    })
    const out = await sharp(webp).raw().toBuffer({ resolveWithObject: true })
    data = out.data
    width = out.info.width
    expect([out.info.width, out.info.height]).toEqual([layout.width, layout.height])
  })
  const expectColor = (r: { x: number; y: number; w: number; h: number }, hex: string, fx = 0.5, fy = 0.5) => {
    const i = (Math.floor(r.y + r.h * fy) * width + Math.floor(r.x + r.w * fx)) * 3
    rgb(hex).forEach((c, k) => expect(Math.abs(data[i + k] - c)).toBeLessThanOrEqual(6))
  }

  it('出展名の透明なところは、案内板の右の欄の色になる', () => {
    expectColor(boardLabelRegion(layout, 0), '#ffffff')
    expectColor(boardLabelRegion(layout, 1), BOARD_COLORS.panel)
  })

  it('QR の外側の余白は白い', () => {
    expectColor({ ...boardQrRegion(layout, 1), w: 4, h: 4 }, '#ffffff')
  })

  it('アイコンはセルの小物の区画を写し、まわりの枠も端の色で埋める', () => {
    expectColor(boardIconRegion(layout, 0), '#ff0000')
    expectColor(boardIconRegion(layout, 2), '#0000ff')
    const r = boardIconRegion(layout, 1)
    // 枠の境目の 1px は WebP の色の間引きで隣と混ざるので、2px 内側を見る
    expectColor({ x: r.x - BOARD_ICON.pad + 2, y: r.y - BOARD_ICON.pad + 2, w: 1, h: 1 }, '#00ff00', 0, 0)
  })
})
