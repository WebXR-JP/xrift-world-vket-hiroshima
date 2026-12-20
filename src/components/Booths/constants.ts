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
  /** ブースの床（無彩色の明るいグレー。ブースの絵の色を邪魔しないようにする） */
  floor: '#D6D7DA',
  tableTop: '#F4F4F1',
  tableEdge: '#C9CBCF',
  tableLeg: '#8E939B',
  /** QR 案内板の紺（以前のブースの床と同じ色） */
  navy: '#3A4672',
} as const

/**
 * ブースの絵の割り付け（px）。出展者 1 組分の区画（セル、1024 × 472）を 4 列 × 7 行に並べた 4096 × 4096 の広さで考える。
 * 絵を貼るジオメトリの UV は、この広さの中のセル 0 を指す。
 * 実際の絵はこの割り付けから取り込みで作り分ける: 全ブースの小さい絵（SMALL_ATLAS）と、セルごとの大きい絵（HD_CELL）。
 * セルの絵は入稿システム（xrift-vket-hiroshima-entry）が描く。セルの大きさは、向こうの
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

/** 出展者の上限（段のブースの数）。区画はこれより多く取ってあり、出展者が足りないときはブランクブースの絵を 1 つ足す */
export const ATLAS_VARIANTS = 26

/** 絵のあるセルの数。出展者の次の 1 つがブランクブースの絵（上限までそろったら無い） */
export const atlasCellCount = (exhibitorCount: number): number => Math.min(exhibitorCount + 1, ATLAS_VARIANTS)

/**
 * 全ブースの小さい絵（1024 × 1024）。セルの並び（4 列 × 7 行）は割り付けと同じで、1 つのセルの枠は 256 × 128。
 * セルの絵は 1/4 ほどに縮めて（248 × 118）枠の中に置き、まわりを絵の端の色で埋める。
 * 枠の大きさを 2 の累乗にそろえ、遠くでミップマップが隣のセルの色を拾わないようにするため
 */
export const SMALL_ATLAS = { size: 1024, slotW: 256, slotH: 128, cellW: 248, cellH: 118, padX: 4, padY: 5 } as const

/**
 * セルの大きい絵（1556 × 512）。左にセル 1 つ（1024 × 472）を左上に置き、右に紹介文のパネルの絵（528 × 432）を
 * HD_DESCRIPTION の位置に置く。残りは地の色（#F3F4F6）で埋める
 */
export const HD_CELL = { width: 1556, height: 512, dir: 'booth-hd' } as const

/** 大きい絵の中の紹介文パネルの絵（px、左上原点）。入稿システムの descriptions/<id>.png（528 × 432）と同じ大きさ */
export const HD_DESCRIPTION = { x: 1028, y: 40, w: 528, h: 432 } as const

/** セルの大きい絵のファイル（public/ の中） */
export const hdCellFile = (cell: number): string => `${HD_CELL.dir}/${cell}.webp`

/**
 * 紹介動画の画面（右の翼）。座標はブースのローカルと同じで、centerY は床の下の面から測った中心の高さ。
 * 入稿システムの src/shared/boothPanel/atlas.ts の SCREEN と同じ値にする
 */
export const SCREEN = {
  width: 2.0,
  height: 1.125,
  centerY: 1.44,
  bezel: 0.06,
} as const

/**
 * 紹介文の立て看板（左の脇）に浮かべる表示パネル。座標はブースのローカル（原点は床の中心、正面 +Z）。
 * centerY は床の下の面から測ったパネルの中心の高さ。厚さのない平らな面 1 枚で、
 * 上から見てブースの正面中央側（+X 側）へ 30° 内向き（Three の rotation.y の正の回転で +Z が +X に寄る）。
 * 前後の傾きは付けない。入稿システムの DESCRIPTION_BOARD と同じ値にする
 */
export const DESCRIPTION_BOARD = {
  width: 1.1,
  height: 0.9,
  centerY: 1.0,
  x: -3.35,
  z: 0.75,
  rotationY: Math.PI / 6,
  image: { w: 528, h: 432 },
} as const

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
 * 案内板のアイコンは、取り込みでこの区画を案内板の絵（boardAtlas.ts）へ写し、そこから切り抜く
 */
export const ATLAS_ICON = { cx: 0.5, cy: 0.5, r: 0.4 } as const

/** セルの範囲（割り付けの中の px） */
export const atlasCellRegion = (cell: number): AtlasRegion => ({
  x: (cell % ATLAS.cols) * ATLAS.cellW,
  y: Math.floor(cell / ATLAS.cols) * ATLAS.cellH,
  w: ATLAS.cellW,
  h: ATLAS.cellH,
})
