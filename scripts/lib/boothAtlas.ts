import sharp, { type OverlayOptions } from 'sharp'
import { ATLAS, ATLAS_LABELS, ATLAS_VARIANTS, atlasCellRegion, atlasLabelRegion } from '../../src/components/Booths/constants.ts'
import { BOARD_COLORS } from '../../src/components/GuideBoard/colors.ts'
import type { ExhibitorSource } from './exhibitorSource.ts'

/** 使っていない区画の色（ブースの壁の紫） */
const EMPTY = '#3A3082'
const WEBP_QUALITY = 90

type AtlasInput = Pick<ExhibitorSource, 'panels' | 'labels' | 'blank'>

/** どの絵をどこへ置くか。ブランクの絵は出展者の次の区画に 1 つだけ入れ、32 組そろったら入れない */
export const atlasLayers = ({ panels, labels, blank }: AtlasInput): { input: Buffer; left: number; top: number }[] => {
  const cells = panels.length < ATLAS_VARIANTS ? [...panels, blank] : panels
  const at = (input: Buffer, r: { x: number; y: number }) => ({ input, left: r.x, top: r.y })
  return [...cells.map((p, i) => at(p, atlasCellRegion(i))), ...labels.map((l, i) => at(l, atlasLabelRegion(i)))]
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
    // 白と紫の境目で色がにじまないようにする（小さい字が多い）
    .webp({ quality: WEBP_QUALITY, smartSubsample: true })
    .toBuffer()
}
