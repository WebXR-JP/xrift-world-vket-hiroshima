import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'
import { atlasCellRegion, atlasLabelRegion } from '../../../src/components/Booths/constants'
import { BOARD_COLORS } from '../../../src/components/GuideBoard/colors'
import { atlasLayers, composeBoothAtlas } from '../boothAtlas'

const solid = (width: number, height: number, background: string | { r: number; g: number; b: number; alpha: number }) =>
  sharp({ create: { width, height, channels: 4, background } }).png().toBuffer()

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

describe('アトラスの並べ方', () => {
  const b = (s: string) => Buffer.from(s)
  const source = (n: number) => ({
    panels: Array.from({ length: n }, (_, i) => b(`panel${i}`)),
    labels: Array.from({ length: n }, (_, i) => b(`label${i}`)),
    blank: b('blank'),
  })

  it.each([1, 12, 31])('%i 組: ブランクの絵は、出展者の次の区画に 1 つだけ', (n) => {
    const layers = atlasLayers(source(n))
    expect(layers).toHaveLength(n * 2 + 1)
    const blanks = layers.filter((l) => l.input.toString() === 'blank')
    const { x, y } = atlasCellRegion(n)
    expect(blanks).toEqual([{ input: b('blank'), left: x, top: y }])
  })

  it('32 組: ブランクは入れず、すべて別の場所に置く', () => {
    const layers = atlasLayers(source(32))
    expect(layers.some((l) => l.input.toString() === 'blank')).toBe(false)
    expect(new Set(layers.map((l) => `${l.left},${l.top}`)).size).toBe(64)
  })
})

describe('アトラスの絵', () => {
  let data: Buffer
  beforeAll(async () => {
    const atlas = await composeBoothAtlas({
      panels: [await solid(1024, 472, '#ff0000'), await solid(1024, 472, '#00ff00')],
      labels: [await solid(512, 80, '#ffffff'), await solid(512, 80, { r: 255, g: 255, b: 255, alpha: 0 })],
      blank: await solid(1024, 472, '#0000ff'),
    })
    data = await sharp(atlas).raw().toBuffer()
  })
  /** 範囲の中央の色が、期待した色とほぼ同じか（WebP なのでわずかにずれる） */
  const expectColor = (r: { x: number; y: number; w: number; h: number }, hex: string) => {
    const i = ((r.y + r.h / 2) * 4096 + r.x + r.w / 2) * 3
    rgb(hex).forEach((c, k) => expect(Math.abs(data[i + k] - c)).toBeLessThanOrEqual(4))
  }

  it('区画と出展名を、出展者の並びのとおりに置く', () => {
    expectColor(atlasCellRegion(0), '#ff0000')
    expectColor(atlasCellRegion(1), '#00ff00')
    expectColor(atlasCellRegion(2), '#0000ff')
    expectColor(atlasLabelRegion(0), '#ffffff')
  })

  it('出展名の絵の透明なところは、案内板の右の欄の色になる', () => {
    expectColor(atlasLabelRegion(1), BOARD_COLORS.panel)
  })
})
