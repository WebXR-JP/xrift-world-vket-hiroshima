/**
 * 案内板と広場の QR の札が使う絵（public/board-atlas.webp）の割り付け（px、左上原点）。
 * 上から出展名・QR・案内板のアイコンの順に棚のように並べる。どれも近くで見るので、元の解像度のまま入れる。
 * 大きさは出展者の数で決まる（中身が入る 2 の累乗で小さいもの）。取り込みのコマンドとワールドが同じ数から同じ割り付けを出す。
 * 取り込みのコマンドからも読むので、three など他のものを import しない
 */
import { ATLAS_ICON, ATLAS_REGIONS, type AtlasRegion, atlasCellCount } from './constants'

/** 出展名の絵 1 枚（入稿システムの書き出しと同じ大きさ） */
export const BOARD_LABEL = { w: 512, h: 80 } as const

/**
 * 広場のブースの QR の札に出す、出展者の URL の QR 1 組（236 × 236）。取り込みのコマンドが描く。
 * QR の点は quiet の内側に広げ、外側は白い余白（隣の絵がにじまないように）
 */
export const BOARD_QR = { size: 236, quiet: 16 } as const

/** 案内板のアイコン 1 つの枠。小物の区画（87 × 87）を pad の位置に置き、まわりを端の色で埋める */
export const BOARD_ICON = { slot: 96, pad: 4 } as const

const WIDTH = 2048

export type BoardAtlasLayout = {
  width: number
  height: number
  labelsTop: number
  qrTop: number
  iconsTop: number
}

const perRow = (w: number) => Math.floor(WIDTH / w)
const rowsFor = (count: number, w: number) => Math.ceil(count / perRow(w))
const pow2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(1, n)))

/** 出展者の数から割り付けを決める。アイコンはセルごと（ブランクブースの「＋」を含む） */
export const boardAtlasLayout = (exhibitorCount: number): BoardAtlasLayout => {
  const labelsTop = 0
  const qrTop = labelsTop + rowsFor(exhibitorCount, BOARD_LABEL.w) * BOARD_LABEL.h
  const iconsTop = qrTop + rowsFor(exhibitorCount, BOARD_QR.size) * BOARD_QR.size
  const bottom = iconsTop + rowsFor(atlasCellCount(exhibitorCount), BOARD_ICON.slot) * BOARD_ICON.slot
  return { width: WIDTH, height: pow2(bottom), labelsTop, qrTop, iconsTop }
}

/** 棚の i 番目の枠 */
const shelf = (top: number, w: number, h: number, i: number): AtlasRegion => ({
  x: (i % perRow(w)) * w,
  y: top + Math.floor(i / perRow(w)) * h,
  w,
  h,
})

/** 出展者の番号の、出展名の絵の範囲 */
export const boardLabelRegion = (layout: BoardAtlasLayout, exhibitorIndex: number): AtlasRegion =>
  shelf(layout.labelsTop, BOARD_LABEL.w, BOARD_LABEL.h, exhibitorIndex)

/** 出展者の番号の、QR の範囲 */
export const boardQrRegion = (layout: BoardAtlasLayout, exhibitorIndex: number): AtlasRegion =>
  shelf(layout.qrTop, BOARD_QR.size, BOARD_QR.size, exhibitorIndex)

/** セルの、小物の区画（アイコン）を写した範囲 */
export const boardIconRegion = (layout: BoardAtlasLayout, cell: number): AtlasRegion => {
  const slot = shelf(layout.iconsTop, BOARD_ICON.slot, BOARD_ICON.slot, cell)
  const { w, h } = ATLAS_REGIONS.goods
  return { x: slot.x + BOARD_ICON.pad, y: slot.y + BOARD_ICON.pad, w, h }
}

/** セル 0 のアイコンの円の中心と半径（UV）。絵の縦横が違うので、半径も縦と横を分ける */
export const boardIconUv = (layout: BoardAtlasLayout): { u: number; v: number; ru: number; rv: number } => {
  const R = boardIconRegion(layout, 0)
  const r = ATLAS_ICON.r * R.w
  return {
    u: (R.x + ATLAS_ICON.cx * R.w) / layout.width,
    v: 1 - (R.y + ATLAS_ICON.cy * R.h) / layout.height,
    ru: r / layout.width,
    rv: r / layout.height,
  }
}

/** セル 0 のアイコンから、セルのアイコンへのずらし（UV） */
export const boardIconOffset = (layout: BoardAtlasLayout, cell: number): [number, number] => {
  const a = boardIconRegion(layout, 0)
  const b = boardIconRegion(layout, cell)
  return [(b.x - a.x) / layout.width, -(b.y - a.y) / layout.height]
}
