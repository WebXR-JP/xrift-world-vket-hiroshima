/**
 * 案内板の寸法と、板の上の配置。板の上の座標は cm で、左上が原点（右が +u、下が +v）
 */
import { VENUE } from '../../constants'
import { BOARD_LABEL } from '../Booths/boardAtlas'
import type { BoothPlacement } from '../Booths/layout'

const DEG = Math.PI / 180

/**
 * 置き場所。広場の東側で、段 1 の端の外側の道（スロープ）の口をふさがず、
 * 固定カメラ（(0, 1.6, 7.6) から北向き・横の画角 約 74°）の画角の外。広場の中心〜桟橋の側を向く
 */
export const BOARD = {
  position: [7.75, 0, -0.15] as [number, number, number],
  /** 板の正面が向く点（XZ） */
  faceTarget: [0, 6] as [number, number],
  /** 板の中心の高さ */
  centerY: 1.4,
  /** 後ろへの傾き */
  tilt: 12 * DEG,
  /** 板の大きさ（cm） */
  width: 240,
  height: 150,
  /** 白い縁の太さ（cm） */
  rim: 4,
} as const

/** 板の正面が faceTarget を向く Y 回転 */
export const boardYaw = (): number =>
  Math.atan2(BOARD.faceTarget[0] - BOARD.position[0], BOARD.faceTarget[1] - BOARD.position[2])

/** 左の扇形の図。会場の 1m を scale cm にし、広場の中心を (cx, cy) に置く */
export const MAP = { cx: 80, cy: 108, scale: 2.1 } as const

export const ICON_DIAMETER = 12
/** 選ばれたアイコンの大きさ（倍） */
export const SELECTED_SCALE = 1.15
/** ブランクブースの「＋」の大きさ（倍）。押せる出展者のアイコンより控えめに見せる */
export const BLANK_SCALE = 0.7

/** 右の欄（いま映しているブース・残り時間・自動に戻す） */
export const PANEL = { left: 156, top: 28, right: 234, bottom: 140 } as const

const panelCenter = (PANEL.left + PANEL.right) / 2
const nameWidth = PANEL.right - PANEL.left - 4

/** 右の欄の中の部品（cm） */
export const PANEL_PARTS = {
  bigIcon: { u: panelCenter, v: 52, diameter: 24 },
  /** 出展名の絵。案内板の絵の中の出展名と同じ縦横比にする */
  name: { left: panelCenter - nameWidth / 2, top: 65, width: nameWidth, height: (nameWidth * BOARD_LABEL.h) / BOARD_LABEL.w },
  bar: { left: PANEL.left + 6, right: PANEL.right - 6, top: 103, height: 3 },
  button: { left: PANEL.left + 9, right: PANEL.right - 9, top: 114, height: 17 },
} as const

/** 会場の XZ（m）を板の上の位置（cm）へ */
export const mapPoint = (x: number, z: number): [number, number] => [MAP.cx + x * MAP.scale, MAP.cy + z * MAP.scale]

/** 段のブースのアイコンの位置（板の上、cm） */
export const boardIconPosition = (p: Pick<BoothPlacement, 'position'>): [number, number] =>
  mapPoint(p.position[0], p.position[2])

/** 板の上の位置（cm）を、板のローカル座標（m、中心が原点、上が +y）へ */
export const boardToLocal = (u: number, v: number, z = 0): [number, number, number] => [
  (u - BOARD.width / 2) / 100,
  (BOARD.height / 2 - v) / 100,
  z,
]

/** 扇形の図の半径（cm）。広場と、段ごとの内側・外側 */
export const mapRadii = () => ({
  plaza: VENUE.plazaRadius * MAP.scale,
  tiers: VENUE.tiers.map((t) => ({ inner: t.rIn * MAP.scale, outer: t.rOut * MAP.scale })),
})
