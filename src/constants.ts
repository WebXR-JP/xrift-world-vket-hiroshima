/**
 * 会場の寸法（m）。北=-Z が丘、南=+Z が海。広場の中心が原点
 * 角度は真北（-Z）を 0 とし、東（+X）へ向かって増える
 */

const DEG = Math.PI / 180

export type TierSpec = {
  /** 段の内側（前の縁）の半径 */
  rIn: number
  /** 段の外側（奥）の半径 */
  rOut: number
  /** 段の上面の高さ */
  y: number
  /** この段へ上がる中央の階段の段数 */
  steps: number
}

export const VENUE = {
  plazaRadius: 12,
  /** 段が広場を囲む角度の半分（左右 100° で計 200°） */
  halfSpan: 100 * DEG,
  seaLevel: -1.2,
  /** 広場や段の壁を海の中まで下ろす深さ */
  foundationY: -3,
  stairs: { halfWidth: 1.5, rise: 0.25, tread: 0.45 },
  /** 段のあいだに石の壁が見えるよう、段差は 2〜3m 取る（固定カメラの絵で段が分かれて見えるように） */
  tiers: [
    { rIn: 12, rOut: 19.5, y: 2, steps: 8 },
    { rIn: 19.5, rOut: 26.5, y: 5, steps: 12 },
    { rIn: 26.5, rOut: 33.5, y: 8, steps: 12 },
  ] as readonly TierSpec[],
  /** 最上段の奥の擁壁の上端（この上から丘が始まる） */
  backWallTop: 10.5,
  backWallDepth: 0.8,
  /** 段の両端の低い石の手すり */
  endWall: { height: 0.9, thickness: 0.3 },
  pier: { halfWidth: 2.5, zStart: 11.6, zEnd: 20, deckY: -0.03 },
} as const

/** 中央の階段のうち、上の段へ切り込む段数。残りは下の段へ張り出す（段の前の通路を広く残すため） */
export const CARVED_STEPS = 6

/**
 * 段の両端の外側をまわる道（見本 01 の左右の斜めの道）。一定の勾配のスロープで、
 * 段の高さと同じになるところに短い踊り場を置き、そこから段へ出入りする
 */
export const SIDE_PATH = {
  width: 3.5,
  /** 広場の上で上り始める半径 */
  start: 8.5,
  /** 勾配（tan）。0.4 で約 21.8° */
  grade: 0.4,
  /** 段の高さの踊り場の長さ */
  landing: 1.8,
  /** 道の奥の端（丘の手前） */
  end: 34.3,
} as const

/** 出展ブースどうしの間（床の一番広いところどうし）の最小 */
export const BOOTH_GAP = 1.2

/**
 * 段ごとのブースの数（内側から）。null なら段の弧と間隔から決めるが、ブースの幅を変えると数が変わってしまうので、
 * 出展の枠（26）に合わせて固定する。各段の左右の端を 1 つずつ減らして、ブースの間隔を空けた
 */
export const BOOTH_COUNTS: readonly number[] | null = [6, 8, 12]

/** 太陽の位置（向き）。南の海側の上から。段とブースの正面（南向き）を明るくする */
export const SUN_POSITION: [number, number, number] = [-48, 58, 48]

/**
 * 焼き込みのライトマップが覆う範囲（上から見た XZ）。R=日向、G=接地の暗がり、B=岸からの距離
 * scripts/bake-lightmap.ts が同じ値で焼く
 */
export const LIGHTMAP = {
  minX: -100,
  minZ: -130,
  size: 200,
  resolution: 2048,
  /** B チャンネルの 1.0 が表す岸からの距離（m） */
  shoreRange: 24,
} as const

/**
 * 繰り返して貼るテクスチャと、1 枚が覆う実寸（m）。画像生成の素材に同じ名前で置き換えられる
 * （memo/2026-12-10/TEXTURE_REQUEST.md）。元の PNG は assets-src/ に置き、
 * scripts/generate-textures.ts が WebP にして public/ へ書き出す
 */
export const TEXTURES = {
  paving: { file: 'textures/paving.webp', size: 3 },
  masonry: { file: 'textures/masonry.webp', size: 3 },
  wood: { file: 'textures/wood-planks.webp', size: 2 },
  roof: { file: 'textures/roof-tiles.webp', size: 3 },
  grass: { file: 'textures/grass.webp', size: 8 },
  plaster: { file: 'textures/plaster.webp', size: 4 },
} as const

export type TextureSpec = (typeof TEXTURES)[keyof typeof TEXTURES]

/**
 * 空の絵（横 360°、下端が水平線、上端が真上）と、海のゆらぎの白黒の絵
 * 空の左右の継ぎ目は、高い丘で隠れる西へ回す。絵の左端が向く方位（真北から東回り）
 */
export const SKY = { file: 'textures/sky.webp', seamAzimuth: (-97 * Math.PI) / 180 } as const
export const CAUSTICS = { file: 'textures/water-caustics.webp', size: 9 } as const

export const SPAWN = {
  position: [0, 0, 13.5] as [number, number, number],
  /** 北（広場と段）を向く */
  yaw: 0,
}

/** 極座標（半径・角度・高さ）からワールド座標へ */
export const polar = (r: number, theta: number, y: number): [number, number, number] => [
  r * Math.sin(theta),
  y,
  -r * Math.cos(theta),
]

/** 段 index（0 始まり）の下の面の高さ。段 0 の下は広場 */
export const tierBaseY = (index: number): number => (index === 0 ? 0 : VENUE.tiers[index - 1].y)

/** 上の段へ切り込む階段の奥行き（段の前の帯） */
export const tierFrontDepth = (tier: TierSpec): number => Math.min(tier.steps, CARVED_STEPS) * VENUE.stairs.tread

/** 下の段へ張り出す階段の奥行き */
export const tierStairsOverhang = (tier: TierSpec): number =>
  Math.max(0, tier.steps - CARVED_STEPS) * VENUE.stairs.tread

/** 中央の階段が占める角度の半分 */
export const tierStairsHalfAngle = (tier: TierSpec): number => VENUE.stairs.halfWidth / tier.rIn
