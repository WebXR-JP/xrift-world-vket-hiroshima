/**
 * ブースの絵を 2 通りに作る。全ブースの小さい絵 1 枚（booth-atlas.webp）と、セルごとの大きい絵（booth-hd/<セル>.webp）。
 * どちらも、区画のまわりの隙間を端の色で埋めてから作る（遠くでミップマップが隙間や隣のセルの色を拾わないように）
 */
import sharp, { type OverlayOptions, type Sharp } from 'sharp'
import { smallAtlasSlot } from '../../src/components/Booths/atlasUv.ts'
import { ATLAS, ATLAS_REGIONS, ATLAS_VARIANTS, HD_CELL, HD_DESCRIPTION, SMALL_ATLAS } from '../../src/components/Booths/constants.ts'
import { bleedRegions } from './bleed.ts'
import type { ExhibitorSource } from './exhibitorSource.ts'

/** 使っていない枠の色（ブースの白いパネル） */
const EMPTY = '#F3F4F6'
const WEBP_QUALITY = 90
/** 区画のまわりを埋める幅（区画どうしの隙間とセルの外周は 4px） */
const BLEED = 4

const REGIONS = Object.values(ATLAS_REGIONS)

/** セルの絵の並び。ブランクの絵は出展者の次のセルに 1 つだけ入れ、上限までそろったら入れない */
export const atlasCells = ({ panels, blank }: Pick<ExhibitorSource, 'panels' | 'blank'>): Buffer[] =>
  panels.length < ATLAS_VARIANTS ? [...panels, blank] : panels

/** セルの絵（1024 × 472）の、区画のまわりを端の色で埋めた生の RGB */
const bledCell = async (png: Buffer): Promise<Buffer> => {
  const { data, info } = await sharp(png).flatten({ background: EMPTY }).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  return bleedRegions(data, info.width, info.height, info.channels, REGIONS, BLEED)
}

const RAW_CELL = { raw: { width: ATLAS.cellW, height: ATLAS.cellH, channels: 3 } } as const

/** 色の境目でにじまないようにする（小さい字が多い） */
const toWebp = (image: Sharp) => image.webp({ quality: WEBP_QUALITY, smartSubsample: true }).toBuffer()

/** 小さい絵の枠 1 つ（256 × 128）。セルを縮めて置き、まわりを端の色で埋める */
const smallSlot = async (cell: Buffer): Promise<Buffer> => {
  const s = SMALL_ATLAS
  const shrunk = await sharp(cell, RAW_CELL).resize(s.cellW, s.cellH, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer()
  const right = s.slotW - s.cellW - s.padX
  const bottom = s.slotH - s.cellH - s.padY
  return sharp(shrunk, { raw: { width: s.cellW, height: s.cellH, channels: 3 } })
    .extend({ left: s.padX, right, top: s.padY, bottom, extendWith: 'copy' })
    .png()
    .toBuffer()
}

/** 全ブースの小さい絵（1024 × 1024）。セルの並びは割り付けと同じ。QR と出展名は入れない（案内板の絵へ） */
export const composeBoothAtlas = async (cells: readonly Buffer[]): Promise<Buffer> => {
  const bled = await Promise.all(cells.map(bledCell))
  const slots = await Promise.all(bled.map(smallSlot))
  const size = SMALL_ATLAS.size
  const flat = await sharp({ create: { width: size, height: size, channels: 3, background: EMPTY } })
    .composite(slots.map((input, i) => ({ input, left: smallAtlasSlot(i).x, top: smallAtlasSlot(i).y })))
    .removeAlpha()
    .raw()
    .toBuffer()
  return toWebp(sharp(flat, { raw: { width: size, height: size, channels: 3 } }))
}

/**
 * セルの大きい絵（1556 × 512）。地の色（#F3F4F6）の上に、セルを左上 (0, 0)、
 * 紹介文のパネルの絵を HD_DESCRIPTION の位置に置く。description が無い（ブランクの）セルは地の色のまま
 */
export const composeHdCell = async (cell: Buffer, description?: Buffer | null): Promise<Buffer> => {
  const bled = await bledCell(cell)
  const layers: OverlayOptions[] = [{ input: bled, raw: RAW_CELL.raw, left: 0, top: 0 }]
  if (description) {
    const desc = await sharp(description)
      .flatten({ background: EMPTY })
      .toColourspace('srgb')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    layers.push({
      input: desc.data,
      raw: { width: desc.info.width, height: desc.info.height, channels: desc.info.channels },
      left: HD_DESCRIPTION.x,
      top: HD_DESCRIPTION.y,
    })
  }
  const ground = sharp({ create: { width: HD_CELL.width, height: HD_CELL.height, channels: 3, background: EMPTY } })
  return toWebp(ground.composite(layers))
}
