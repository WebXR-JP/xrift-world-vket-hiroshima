/**
 * ブースの寸法と、絵のアトラスの区画
 * 壁と床は VDP 出展のときのプレビュー（memo/2026-12-10/vdp-booth）の形を 0.8 倍にしたもの。その中に長机を置く
 * アトラスは取り込みのコマンド（scripts/import-exhibitors.ts）からも読むので、ここでは three など他のものを import しない
 * 原点は床の中心（床の下の面）。奥は -Z、正面（広場の側）は +Z
 */

const SCALE = 0.8
/** プレビューの背景ボードは縦 752px が壁の高さ 3.3m */
const PX = 752 / 3.3

export const BOOTH = {
  height: 3.3 * SCALE,
  /** 翼・つなぎ目・中央の長さ（テンプレートの区切り 784 : 90 : 300 px） */
  wing: (784 / PX) * SCALE,
  joint: (90 / PX) * SCALE,
  center: (300 / PX) * SCALE,
  thickness: 0.06,
  /** 翼は奥の辺から 45°、つなぎ目はその半分 */
  wingAngle: Math.PI / 4,
  jointAngle: Math.PI / 8,
  floorThickness: 0.12,
  floorRim: 0.05,
  table: {
    /** 2 台並べる。両端と翼のあいだは、人（直径 0.8m）が通れるだけ空ける */
    width: 1.2,
    count: 2,
    depth: 0.45,
    /** 床の上の面からの高さ */
    height: 0.7,
    top: 0.025,
    /** 机の奥の縁の z。翼の先（z = 0）の少し奥。机と中央の壁のあいだが出展者の立つところ */
    back: -0.2,
  },
  cloth: {
    /** 机の端からのはみ出し・床からの裾の高さ・天板からの浮かせ */
    overhang: 0.02,
    hem: 0.06,
    lift: 0.003,
    /** 横に垂れる部分の奥行き */
    flap: 0.22,
  },
} as const

export const BOOTH_COLORS = {
  white: '#EEF0F4',
  floor: '#3A4672',
  tableTop: '#F4F4F1',
  tableEdge: '#C9CBCF',
  tableLeg: '#8E939B',
} as const

/**
 * アトラス 1 枚（px）。上は出展者 1 組分の区画（1024 × 472）を 4 列 × 7 行、その下に広場のブースの QR、
 * 一番下に案内板に出す出展名の絵。
 * 区画の絵は入稿システム（xrift-vket-hiroshima-entry）が描く。大きさと割り付けは、向こうの
 * src/shared/boothPanel/atlas.ts と同じ値にする
 */
export const ATLAS = {
  width: 4096,
  height: 4096,
  cellW: 1024,
  cellH: 472,
  cols: 4,
  rows: 7,
} as const

export const ATLAS_LABELS = { top: 3776, w: 512, h: 80, cols: 8, rows: 4 } as const

/** 出展者の上限（段のブースの数）。区画はこれより多く取ってあり、出展者が足りないときはブランクブースの絵を 1 つ足す */
export const ATLAS_VARIANTS = 26

/**
 * 広場のブースの案内板に出す、出展者の URL の QR（1 組 236 × 236）。13 列 × 2 行。
 * 取り込みのコマンドが描く。QR の点は quiet の内側に広げ、外側は白い余白（隣の絵がにじまないように）
 */
export const ATLAS_QR = { top: 3304, size: 236, quiet: 16, cols: 13, rows: 2 } as const

export type AtlasRegion = { x: number; y: number; w: number; h: number }

/** セルの中の区画（px、左上原点）。縦横の比は貼る面と同じ */
export const ATLAS_REGIONS = {
  /** 背景画像。壁 5 面を広げた 7.19 × 2.64m に 1 枚を続けて貼る（1m がおよそ 141px） */
  backdrop: { x: 4, y: 4, w: 1016, h: 373 },
  /** 机の布の前の面 2.44 × 0.64m。ブランクブースでは「出展者募集中」の札 */
  cloth: { x: 4, y: 381, w: 330, h: 87 },
  /** 布の色だけの面（天板の上・横に垂れる部分。札では縁） */
  clothPlain: { x: 338, y: 381, w: 20, h: 87 },
  /** 頒布物の本の表紙（B5 の縦横比） */
  cover: { x: 362, y: 381, w: 62, h: 87 },
  /** 小物の表の面（アイコン） */
  goods: { x: 428, y: 381, w: 87, h: 87 },
  /** 本の小口と、小物・ポップの裏と横の面 */
  paper: { x: 519, y: 381, w: 20, h: 87 },
  /** 机の上のポップ（A5 の横長）。リンクの印と「サイトを見る」 */
  pop: { x: 543, y: 381, w: 123, h: 87 },
} as const satisfies Record<string, AtlasRegion>

/**
 * 小物の区画の丸いアイコン（白い縁を含む）。区画の幅・高さに対する割合（半径は幅に対する割合）。
 * 案内板のアイコンも、ここを切り抜いて使う（テクスチャを増やさないため）
 */
export const ATLAS_ICON = { cx: 0.5, cy: 0.5, r: 0.4 } as const

/** セルの範囲（アトラスの中の px） */
export const atlasCellRegion = (cell: number): AtlasRegion => ({
  x: (cell % ATLAS.cols) * ATLAS.cellW,
  y: Math.floor(cell / ATLAS.cols) * ATLAS.cellH,
  w: ATLAS.cellW,
  h: ATLAS.cellH,
})

/** 出展者の番号の、出展名の絵の範囲（アトラスの中の px） */
export const atlasLabelRegion = (exhibitorIndex: number): AtlasRegion => ({
  x: (exhibitorIndex % ATLAS_LABELS.cols) * ATLAS_LABELS.w,
  y: ATLAS_LABELS.top + Math.floor(exhibitorIndex / ATLAS_LABELS.cols) * ATLAS_LABELS.h,
  w: ATLAS_LABELS.w,
  h: ATLAS_LABELS.h,
})

/** 出展者の番号の、QR の範囲（アトラスの中の px） */
export const atlasQrRegion = (exhibitorIndex: number): AtlasRegion => ({
  x: (exhibitorIndex % ATLAS_QR.cols) * ATLAS_QR.size,
  y: ATLAS_QR.top + Math.floor(exhibitorIndex / ATLAS_QR.cols) * ATLAS_QR.size,
  w: ATLAS_QR.size,
  h: ATLAS_QR.size,
})

/** アトラスのセルのずらし（UV）。絵のジオメトリの UV はセル 0 を指す */
export const atlasCellOffset = (cell: number): [number, number] => {
  const { x, y } = atlasCellRegion(cell)
  return [x / ATLAS.width, -y / ATLAS.height]
}

/** セル 0 の中のアイコンの円の中心と半径（UV）。アトラスの縦横が違うときのため、半径も縦と横を分ける */
export const atlasIconUv = (): { u: number; v: number; ru: number; rv: number } => {
  const R = ATLAS_REGIONS.goods
  const r = ATLAS_ICON.r * R.w
  return {
    u: (R.x + ATLAS_ICON.cx * R.w) / ATLAS.width,
    v: 1 - (R.y + ATLAS_ICON.cy * R.h) / ATLAS.height,
    ru: r / ATLAS.width,
    rv: r / ATLAS.height,
  }
}
