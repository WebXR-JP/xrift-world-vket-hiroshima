/**
 * ブースの寸法と、絵のアトラスの区画
 * 形は VDP 出展のときのプレビュー（memo/2026-12-10/vdp-booth）にそろえ、0.8 倍にする
 * アトラスは取り込みのコマンド（scripts/import-exhibitors.ts）からも読むので、ここでは three など他のものを import しない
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
  /** スポットライトは壁の上端からこれだけ下の壁面に付く */
  fixtureDrop: 0.55 * SCALE,
  sign: {
    size: 2.4 * SCALE,
    height: 0.85 * SCALE,
    radius: 0.3 * SCALE,
    /** 壁の上端からの浮かせ */
    lift: 0.6 * SCALE,
    /** 床の中心からの奥への寄せ */
    back: 0.3 * SCALE,
    yaw: (-20 * Math.PI) / 180,
  },
} as const

export const BOOTH_COLORS = {
  white: '#EEF0F4',
  floor: '#3A4672',
  fixture: '#15171C',
  lens: '#FFF3C4',
} as const

/**
 * アトラス 1 枚（px）。上は出展者 1 組分の区画（1024 × 340）を 4 列 × 8 行、下は案内板に出す出展名の絵。
 * 区画の絵は入稿システム（xrift-vket-hiroshima-entry）が描く。大きさと割り付けは、向こうの
 * src/shared/boothPanel/atlas.ts と同じ値にする
 */
export const ATLAS = {
  width: 4096,
  height: 3040,
  cellW: 1024,
  cellH: 340,
  cols: 4,
  rows: 8,
} as const

export const ATLAS_LABELS = { top: 2720, w: 512, h: 80, cols: 8, rows: 4 } as const

/** 入れられる区画の数（出展者の上限） */
export const ATLAS_VARIANTS = ATLAS.cols * ATLAS.rows

export type AtlasRegion = { x: number; y: number; w: number; h: number }

/** セルの中の区画（px、左上原点）。縦横比は貼る面に合わせる */
export const ATLAS_REGIONS = {
  /** 左の翼（ポスター）2.75 × 2.64m */
  left: { x: 4, y: 4, w: 336, h: 322 },
  /** つなぎ目 0.32 × 2.64m（左右で共用） */
  joint: { x: 344, y: 4, w: 38, h: 322 },
  /** 中央（QR と URL、光の円）1.05 × 2.64m */
  center: { x: 386, y: 4, w: 128, h: 322 },
  /** 右の翼（アイコン・出展名・紹介文） */
  right: { x: 518, y: 4, w: 336, h: 322 },
  /** 吊り看板の側面（4 面で共用） */
  sign: { x: 858, y: 4, w: 160, h: 68 },
} as const satisfies Record<string, AtlasRegion>

/**
 * 右の翼に描く丸いアイコン（白い縁を含む）。区画の幅・高さに対する割合。
 * 案内板のアイコンも、ここを切り抜いて使う（テクスチャを増やさないため）
 */
export const ATLAS_ICON = { cx: 86 / 396, cy: 132 / 380, r: 50 / 396 } as const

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

/** アトラスのセルのずらし（UV）。絵のジオメトリの UV はセル 0 を指す */
export const atlasCellOffset = (cell: number): [number, number] => {
  const { x, y } = atlasCellRegion(cell)
  return [x / ATLAS.width, -y / ATLAS.height]
}

/** セル 0 の中のアイコンの円の中心と半径（UV）。アトラスの縦横が違うので、半径も縦と横で違う */
export const atlasIconUv = (): { u: number; v: number; ru: number; rv: number } => {
  const R = ATLAS_REGIONS.right
  const r = ATLAS_ICON.r * R.w
  return {
    u: (R.x + ATLAS_ICON.cx * R.w) / ATLAS.width,
    v: 1 - (R.y + ATLAS_ICON.cy * R.h) / ATLAS.height,
    ru: r / ATLAS.width,
    rv: r / ATLAS.height,
  }
}
