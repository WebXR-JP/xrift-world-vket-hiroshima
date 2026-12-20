/**
 * 案内板と広場の QR の札が使う絵（board-atlas.webp）を作る。出展名・QR・案内板のアイコンを元の解像度のまま並べる。
 * 割り付けは src/components/Booths/boardAtlas.ts（ワールドも同じ出展者の数から同じ割り付けを出す）
 */
import sharp, { type OverlayOptions } from 'sharp'
import {
  BOARD_ICON,
  BOARD_QR,
  boardAtlasLayout,
  boardIconRegion,
  boardLabelRegion,
  boardQrRegion,
} from '../../src/components/Booths/boardAtlas.ts'
import { ATLAS_REGIONS } from '../../src/components/Booths/constants.ts'
import { BOARD_COLORS } from '../../src/components/GuideBoard/colors.ts'
import type { ExhibitorSource } from './exhibitorSource.ts'
import { drawQrTile } from './qrTile.ts'

/** 使っていないところの色 */
const EMPTY = '#FFFFFF'
/** セルの絵の透明なところの色（ブースの絵と同じ。scripts/lib/boothAtlas.ts） */
const CELL_GROUND = '#F3F4F6'
const WEBP_QUALITY = 90

type BoardInput = Pick<ExhibitorSource, 'exhibitors' | 'labels'> & { cells: readonly Buffer[] }

export type BoardLayer = { input: Buffer; left: number; top: number; raw?: { width: number; height: number; channels: 3 } }

const QR_RAW = { width: BOARD_QR.size, height: BOARD_QR.size, channels: 3 } as const

/** セルの絵から小物の区画（アイコン）を切り抜き、枠いっぱいまで端の色で広げる */
const iconTile = async (cell: Buffer): Promise<Buffer> => {
  const { x, y, w, h } = ATLAS_REGIONS.goods
  const pad = BOARD_ICON.pad
  const rest = BOARD_ICON.slot - pad
  return sharp(cell)
    .flatten({ background: CELL_GROUND })
    .extract({ left: x, top: y, width: w, height: h })
    .extend({ left: pad, top: pad, right: rest - w, bottom: rest - h, extendWith: 'copy' })
    .png()
    .toBuffer()
}

/**
 * どの絵をどこへ置くか。QR は入稿システムの短い転送 URL からここで描く（書き出しには QR の絵は無い）。
 * アイコンは枠ごと（まわりを広げた分）置く
 */
export const boardAtlasLayers = async ({ exhibitors, labels, cells }: BoardInput): Promise<BoardLayer[]> => {
  const layout = boardAtlasLayout(exhibitors.length)
  const at = (input: Buffer, r: { x: number; y: number }) => ({ input, left: r.x, top: r.y })
  const icons = await Promise.all(cells.map(iconTile))
  return [
    ...labels.map((l, i) => at(l, boardLabelRegion(layout, i))),
    ...exhibitors.map((e, i) => ({ ...at(drawQrTile(e.shortUrl), boardQrRegion(layout, i)), raw: QR_RAW })),
    ...icons.map((t, i) => {
      const r = boardIconRegion(layout, i)
      return { input: t, left: r.x - BOARD_ICON.pad, top: r.y - BOARD_ICON.pad }
    }),
  ]
}

/** 案内板の絵を 1 枚の WebP にする */
export const composeBoardAtlas = async (source: BoardInput): Promise<Buffer> => {
  const layout = boardAtlasLayout(source.exhibitors.length)
  // 出展名は、案内板の右の欄と同じ色の上に重ねておく（ワールドで半透明のマテリアルを使わないため）
  const labelGround: OverlayOptions = {
    input: {
      create: { width: layout.width, height: layout.qrTop - layout.labelsTop, channels: 3, background: BOARD_COLORS.panel },
    },
    left: 0,
    top: layout.labelsTop,
  }
  const flat = await sharp({ create: { width: layout.width, height: layout.height, channels: 3, background: EMPTY } })
    .composite([labelGround, ...(await boardAtlasLayers(source))])
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return sharp(flat.data, { raw: { width: flat.info.width, height: flat.info.height, channels: 3 } })
    // 色の境目でにじまないようにする（小さい字と QR の点）
    .webp({ quality: WEBP_QUALITY, smartSubsample: true })
    .toBuffer()
}
