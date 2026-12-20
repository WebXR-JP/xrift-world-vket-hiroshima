/**
 * 絵のジオメトリの UV（割り付けの中のセル 0 を指す）を、実際の絵の UV へ写す決まり。
 * 小さい絵はマテリアルで（セルのずらしとテクスチャの repeat・offset）、大きい絵はジオメトリをまとめるときに写す。
 * 取り込みのコマンドからも読むので、three など他のものを import しない
 */
import { ATLAS, HD_CELL, HD_DESCRIPTION, SMALL_ATLAS, type AtlasRegion } from './constants'

/** 小さい絵の中の、セルの枠（px、左上原点） */
export const smallAtlasSlot = (cell: number): AtlasRegion => ({
  x: (cell % ATLAS.cols) * SMALL_ATLAS.slotW,
  y: Math.floor(cell / ATLAS.cols) * SMALL_ATLAS.slotH,
  w: SMALL_ATLAS.slotW,
  h: SMALL_ATLAS.slotH,
})

/** 小さい絵のセルのずらし（UV）。インスタンスごとに、セル 0 の枠からそのセルの枠へずらす */
export const smallAtlasCellOffset = (cell: number): [number, number] => {
  const { x, y } = smallAtlasSlot(cell)
  return [x / SMALL_ATLAS.size, -y / SMALL_ATLAS.size]
}

/**
 * 割り付けのセル 0 の UV を、小さい絵のセル 0 の枠の中の絵へ写す repeat と offset（テクスチャに設定する）。
 * three は uv × repeat + offset のあとに、シェーダーでセルのずらしを足す
 */
export const smallAtlasUvTransform = (): { repeat: [number, number]; offset: [number, number] } => {
  const s = SMALL_ATLAS
  // 割り付けのセルの幅・高さ（UV）を、小さい絵の中の絵の幅・高さ（UV）へ
  const ru = s.cellW / s.size / (ATLAS.cellW / ATLAS.width)
  const rv = s.cellH / s.size / (ATLAS.cellH / ATLAS.height)
  // セル 0 の左上（u = 0、v = 1）が、枠の中の絵の左上（padX、padY）に来るように
  return { repeat: [ru, rv], offset: [s.padX / s.size, 1 - s.padY / s.size - rv] }
}

/** 割り付けのセル 0 の UV を、大きい絵（セルを左上に置いた 1 枚）の UV へ */
export const toHdUv = (u: number, v: number): [number, number] => [
  (u * ATLAS.width) / HD_CELL.width,
  1 - ((1 - v) * ATLAS.height) / HD_CELL.height,
]

/** 大きい絵の右上に置いた紹介文のパネルの絵（HD_DESCRIPTION）の UV（左下・右下・右上・左上） */
export const hdDescriptionUvs = (): [[number, number], [number, number], [number, number], [number, number]] => {
  const r = HD_DESCRIPTION
  const u0 = r.x / HD_CELL.width
  const u1 = (r.x + r.w) / HD_CELL.width
  const v1 = 1 - r.y / HD_CELL.height
  const v0 = 1 - (r.y + r.h) / HD_CELL.height
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}
