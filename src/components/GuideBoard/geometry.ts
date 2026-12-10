import { type BufferGeometry, Color, Matrix4, Vector3 } from 'three'
import { VENUE } from '../../constants'
import { MeshBuilder, type Vec3 } from '../../utils/meshBuilder'
import { CAMERA_BOOTH } from '../Booths/layout'
import { BOARD, MAP, PANEL, PANEL_PARTS, boardToLocal, mapPoint, mapRadii } from './layout'

export const BOARD_COLORS = {
  face: '#2A2560',
  rim: '#EEF0F4',
  panel: '#363078',
  tier: '#3F398C',
  stairs: '#5A54AA',
  plaza: '#4C469C',
  booth: '#EEF0F4',
  accent: '#F2B33D',
  track: '#1B1844',
  leg: '#24214F',
} as const

export const LEG_X = [-0.85, 0.85] as const
export const LEG_Z = -0.12

const c = (hex: string) => new Color(hex)

/** 板のローカル（中心が原点・傾けたあと）を、案内板の group の座標へ */
export const tiltMatrix = (): Matrix4 =>
  new Matrix4().makeTranslation(0, BOARD.centerY, 0).multiply(new Matrix4().makeRotationX(-BOARD.tilt))

const v3 = new Vector3()

/** 板の上の点を描くための小さな道具。z は板の面からの浮かせ（m） */
const onBoard = (b: MeshBuilder, m: Matrix4) => {
  const P = (u: number, v: number, z: number): Vec3 => {
    v3.set(...boardToLocal(u, v, z)).applyMatrix4(m)
    return [v3.x, v3.y, v3.z]
  }
  const rect = (u0: number, v0: number, u1: number, v1: number, z: number, color: Color) =>
    b.addQuad(P(u0, v1, z), P(u1, v1, z), P(u1, v0, z), P(u0, v0, z), color)
  // 角度は北（上）を 0 とし、東（右）へ増える
  const at = (cu: number, cv: number, r: number, a: number): [number, number] => [cu + r * Math.sin(a), cv - r * Math.cos(a)]
  const sector = (cu: number, cv: number, r0: number, r1: number, a0: number, a1: number, z: number, color: Color) => {
    const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / (4 * (Math.PI / 180))))
    for (let i = 0; i < n; i++) {
      const s = a0 + ((a1 - a0) * i) / n
      const e = a0 + ((a1 - a0) * (i + 1)) / n
      b.addQuad(P(...at(cu, cv, r0, s), z), P(...at(cu, cv, r0, e), z), P(...at(cu, cv, r1, e), z), P(...at(cu, cv, r1, s), z), color)
    }
  }
  const disc = (cu: number, cv: number, r: number, z: number, color: Color) => {
    const n = 40
    for (let i = 0; i < n; i++) {
      const s = (i / n) * Math.PI * 2
      const e = ((i + 1) / n) * Math.PI * 2
      b.addTriangle(P(cu, cv, z), P(...at(cu, cv, r, e), z), P(...at(cu, cv, r, s), z), color)
    }
  }
  return { rect, sector, disc }
}

/** 会場を上から見た扇形の図（広場・3 段・中央の階段・広場のブースと現在地） */
const buildMap = (b: MeshBuilder, m: Matrix4) => {
  const { rect, sector, disc } = onBoard(b, m)
  const [cu, cv] = mapPoint(0, 0)
  const { plaza, tiers } = mapRadii()
  const span = VENUE.halfSpan
  // 段どうしの境目に、地の色の細い線を残す
  for (const t of tiers) sector(cu, cv, t.inner + 0.35, t.outer - 0.35, -span, span, 0.002, c(BOARD_COLORS.tier))
  const stairs = VENUE.stairs.halfWidth * MAP.scale
  rect(cu - stairs, cv - tiers[tiers.length - 1].outer + 0.35, cu + stairs, cv - plaza + 1, 0.003, c(BOARD_COLORS.stairs))
  disc(cu, cv, plaza, 0.002, c(BOARD_COLORS.plaza))
  const [bu, bv] = mapPoint(CAMERA_BOOTH.position[0], CAMERA_BOOTH.position[2])
  rect(bu - 4.5, bv - 2.2, bu + 4.5, bv + 2.2, 0.003, c(BOARD_COLORS.booth))
  const [hu, hv] = mapPoint(BOARD.position[0], BOARD.position[2])
  disc(hu, hv, 1.6, 0.003, c(BOARD_COLORS.accent))
}

/** 右の欄の地・バーの溝 */
const buildPanel = (b: MeshBuilder, m: Matrix4) => {
  const { rect } = onBoard(b, m)
  rect(PANEL.left, PANEL.top, PANEL.right, PANEL.bottom, 0.001, c(BOARD_COLORS.panel))
  const bar = PANEL_PARTS.bar
  rect(bar.left, bar.top, bar.right, bar.top + bar.height, 0.002, c(BOARD_COLORS.track))
}

/** 脚と台座。板の後ろに立て、板は後ろへ傾ける */
const buildStand = (b: MeshBuilder) => {
  const leg = c(BOARD_COLORS.leg)
  // 脚の上端は、傾けた板の裏に隠れる高さまで（上げすぎると板の面を突き抜ける）
  const top = BOARD.centerY + 0.05
  for (const x of LEG_X) {
    b.addBox(new Matrix4().makeTranslation(x, top / 2, LEG_Z), [0.07, top, 0.07], leg)
    b.addBox(new Matrix4().makeTranslation(x, 0.025, LEG_Z + 0.04), [0.16, 0.05, 0.55], leg)
  }
  b.addBox(new Matrix4().makeTranslation(0, 0.45, LEG_Z), [1.7, 0.05, 0.04], leg)
}

/** 案内板の動かない部分。頂点カラーで塗り分けた 1 つのジオメトリ */
export const buildBoardGeometry = (): BufferGeometry => {
  const b = new MeshBuilder()
  const m = tiltMatrix()
  const W = BOARD.width / 100
  const H = BOARD.height / 100
  // 白い縁は、板の箱の前の面がそのまま見えるところ
  b.addBox(m.clone().multiply(new Matrix4().makeTranslation(0, 0, -0.026)), [W, H, 0.05], c(BOARD_COLORS.rim))
  const { rect } = onBoard(b, m)
  rect(BOARD.rim, BOARD.rim, BOARD.width - BOARD.rim, BOARD.height - BOARD.rim, 0, c(BOARD_COLORS.face))
  buildMap(b, m)
  buildPanel(b, m)
  buildStand(b)
  return b.toGeometry()
}
