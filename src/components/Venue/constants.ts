import { Color } from 'three'

/** 石の部分の頂点カラー。色は素材の絵が持つので白に近づけ、面ごとの明暗のわずかな差だけ付ける */
export const STONE_COLORS = {
  plaza: new Color('#FFFFFF'),
  plazaLine: new Color('#F1ECE4'),
  plazaCenter: new Color('#FAF7F2'),
  plazaBorder: new Color('#F0EBE2'),
  tierTop: new Color('#FFFFFF'),
  coping: new Color('#FFFFFF'),
  // 壁はトーンマップで黄土色に沈みやすいので、わずかに白より明るく、黄みを抑える
  riser: new Color(1.1, 1.09, 1.1),
  stepTread: new Color('#FFFFFF'),
  stepRiser: new Color('#F4F0EA'),
  wall: new Color(1.1, 1.09, 1.1),
  endWall: new Color('#FFFFFF'),
  post: new Color('#FFFFFF'),
} as const

export const SCENERY_COLORS = {
  /** 草地のテクスチャに掛ける色（日なたと陰） */
  grassSun: new Color('#FFFFFF'),
  grassShade: new Color('#D3DDCE'),
  sand: new Color('#E9DDBD'),
  rock: new Color('#D8CDB9'),
  rockDark: new Color('#B3A68F'),
  leaf: [new Color('#4E9A3E'), new Color('#3D8635'), new Color('#62AD48'), new Color('#2F7330'), new Color('#71B852')],
  leafTop: new Color('#FFF6B8'),
  leafBottom: new Color('#7FA0B0'),
  trunk: new Color('#7A5538'),
  wall: new Color('#FFFFFF'),
  wallShade: new Color('#F1EEE9'),
  roof: [new Color('#E3773E'), new Color('#D8692F'), new Color('#EE8A4C')],
  window: new Color('#3F6FB0'),
  windowFrame: new Color('#FFFFFF'),
  door: new Color('#7A4A2A'),
  plank: [new Color('#C38E5B'), new Color('#B47E4B'), new Color('#CB9966')],
  pierPost: new Color('#94663D'),
  pierBeam: new Color('#B9A58C'),
  rope: new Color('#E2CC9C'),
  islandGreen: new Color('#3F8A3F'),
  islandBeach: new Color('#E2D6B0'),
  haze: new Color('#A6CDEB'),
  farMountain: new Color('#7FA9D0'),
  lampPole: new Color('#2D2F3A'),
  lampGlass: new Color('#FFF4CF'),
  flag: [new Color('#2B5FD9'), new Color('#FFFFFF')],
  planter: new Color('#F2EADB'),
  flowers: [new Color('#F0507A'), new Color('#FFD23F'), new Color('#FF8FB8'), new Color('#E83F3F')],
  bush: new Color('#3F8F3A'),
  arch: new Color('#4A3526'),
  arcadeWall: new Color(1.1, 1.09, 1.1),
  wallBase: new Color('#D8CBB2'),
  eave: new Color('#6E4A30'),
  railPost: new Color('#B39A80'),
  rail: new Color('#E2D2BE'),
} as const

/** 石の部分の作り方。当たり判定は同じ形を粗く作り、階段は坂にする（段差でつかえないように） */
export type StoneOptions = {
  segmentsPerRadian: number
  plazaRingWidth: number
  plazaSegments: number
  stairsAsSlope: boolean
  decor: boolean
}

export const STONE_VISUAL: StoneOptions = {
  segmentsPerRadian: 30,
  plazaRingWidth: 0.5,
  plazaSegments: 96,
  stairsAsSlope: false,
  decor: true,
}

export const STONE_COLLISION: StoneOptions = {
  segmentsPerRadian: 8,
  plazaRingWidth: 12,
  plazaSegments: 32,
  stairsAsSlope: true,
  decor: false,
}
