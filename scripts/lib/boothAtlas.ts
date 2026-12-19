import sharp, { type OverlayOptions } from 'sharp'
import {
  ATLAS,
  ATLAS_LABELS,
  ATLAS_QR,
  ATLAS_VARIANTS,
  atlasCellRegion,
  atlasLabelRegion,
  atlasQrRegion,
} from '../../src/components/Booths/constants.ts'
import { BOARD_COLORS } from '../../src/components/GuideBoard/colors.ts'
import type { ExhibitorSource } from './exhibitorSource.ts'
import { drawQrTile } from './qrTile.ts'

/** 使っていない区画の色（ブースの白いパネル） */
const EMPTY = '#F3F4F6'
const WEBP_QUALITY = 90

type AtlasInput = Pick<ExhibitorSource, 'exhibitors' | 'panels' | 'labels' | 'blank'>

export type AtlasLayer = { input: Buffer; left: number; top: number; raw?: { width: number; height: number; channels: 3 } }

const QR_RAW = { width: ATLAS_QR.size, height: ATLAS_QR.size, channels: 3 } as const

/**
 * どの絵をどこへ置くか。ブランクの絵は出展者の次の区画に 1 つだけ入れ、上限までそろったら入れない。
 * QR は入稿システムの短い転送 URL からここで描く（書き出しには QR の絵は無い）
 */
export const atlasLayers = ({ exhibitors, panels, labels, blank }: AtlasInput): AtlasLayer[] => {
  const cells = panels.length < ATLAS_VARIANTS ? [...panels, blank] : panels
  const at = (input: Buffer, r: { x: number; y: number }) => ({ input, left: r.x, top: r.y })
  return [
    ...cells.map((p, i) => at(p, atlasCellRegion(i))),
    ...exhibitors.map((e, i) => ({ ...at(drawQrTile(e.shortUrl), atlasQrRegion(i)), raw: QR_RAW })),
    ...labels.map((l, i) => at(l, atlasLabelRegion(i))),
  ]
}

/** ブースの絵と出展名の絵を 1 枚に並べた WebP を作る */
export const composeBoothAtlas = async (source: AtlasInput): Promise<Buffer> => {
  // 出展名は、案内板の右の欄と同じ色の上に重ねておく（ワールドで半透明のマテリアルを使わないため）
  const labelGround: OverlayOptions = {
    input: {
      create: { width: ATLAS.width, height: ATLAS_LABELS.h * ATLAS_LABELS.rows, channels: 3, background: BOARD_COLORS.panel },
    },
    left: 0,
    top: ATLAS_LABELS.top,
  }
  const flat = await sharp({ create: { width: ATLAS.width, height: ATLAS.height, channels: 3, background: EMPTY } })
    .composite([labelGround, ...atlasLayers(source)])
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return sharp(flat.data, { raw: { width: flat.info.width, height: flat.info.height, channels: 3 } })
    // 色の境目でにじまないようにする（小さい字が多い）
    .webp({ quality: WEBP_QUALITY, smartSubsample: true })
    .toBuffer()
}
