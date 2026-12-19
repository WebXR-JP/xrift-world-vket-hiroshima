import { Color, type Matrix4 } from 'three'
import { polar } from '../../constants'
import { type ColorFn, placeY } from '../../utils/meshBuilder'
import { smoothstep } from '../../utils/random'
import type { SceneryBuilders } from './builders'
import { SCENERY_COLORS as C } from './constants'
import { toWorld } from './frame'
import { hillHeight } from './terrain'

const DEG = Math.PI / 180

export type BuildingSpec = { r: number; angle: number; w: number; d: number; h: number; trim: number }

/** 村は左奥の丘にまとめ、右奥は丘が下がって海が見える（見本 01）。会場（中心）へ正面を向ける */
export const BUILDINGS: readonly BuildingSpec[] = [
  { r: 41, angle: -66, w: 7, d: 5, h: 4.6, trim: 0 },
  { r: 43.5, angle: -52, w: 8, d: 5.5, h: 5.6, trim: 1 },
  { r: 41, angle: -39, w: 6, d: 5, h: 4.2, trim: 2 },
  { r: 51, angle: -72, w: 6.5, d: 5, h: 4.4, trim: 2 },
  { r: 53, angle: -59, w: 7.5, d: 5.5, h: 5.2, trim: 0 },
  { r: 50, angle: -44, w: 6, d: 4.8, h: 4.6, trim: 1 },
  { r: 62, angle: -67, w: 7, d: 5, h: 5, trim: 1 },
  { r: 61, angle: -52, w: 8, d: 6, h: 6, trim: 2 },
  { r: 59, angle: -37, w: 6.5, d: 5, h: 4.5, trim: 0 },
  { r: 71, angle: -60, w: 7, d: 5, h: 5, trim: 0 },
  { r: 70, angle: -44, w: 6, d: 5, h: 4.6, trim: 2 },
  { r: 43, angle: -20, w: 6, d: 5, h: 4.3, trim: 1 },
  { r: 43, angle: 34, w: 6.5, d: 5, h: 4.4, trim: 0 },
  { r: 49, angle: 47, w: 7, d: 5, h: 4.8, trim: 2 },
]

/** 鐘楼は中心線から左へ外す（固定カメラの絵で広場のブースの真後ろに重ならないように） */
export const TOWER = { r: 48, angle: -28, w: 3.2, h: 13 }

const SHUTTERS = [new Color('#5E9C7A'), new Color('#4F7FB5'), new Color('#B5654F')]

/** 建物の足元の高さ。斜面に浮かないよう、四隅の一番低いところまで下ろす */
export const footprintBase = (r: number, theta: number, w: number, d: number): number => {
  const at = toWorld(placeY(...polar(r, theta, 0), -theta))
  let min = Number.POSITIVE_INFINITY
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]]) {
    const [px, , pz] = at(x, 0, z)
    min = Math.min(min, hillHeight(Math.hypot(px, pz), Math.atan2(px, -pz)))
  }
  return min - 0.4
}

/** 漆喰の壁は足元を暗く、上を明るく */
const plasterShade = (base: number): ColorFn => (p) =>
  C.wall.clone().multiplyScalar(0.86 + 0.16 * smoothstep(base, base + 3, p[1]))

const addRoof = (k: SceneryBuilders, m: Matrix4, w: number, d: number, eave: number, tint: number): void => {
  const at = toWorld(m)
  const o = 0.45
  const ridge = eave + d * 0.4
  const x0 = -w / 2 - o
  const x1 = w / 2 + o
  const zf = d / 2 + o
  const yEave = eave - o * 0.8
  const slope = Math.hypot(zf, ridge - yEave)
  const color = new Color(1, 1, 1).multiplyScalar(0.92 + tint * 0.06)
  const uv = (u0: number, u1: number): [[number, number], [number, number], [number, number], [number, number]] => [[u0, 0], [u1, 0], [u1, slope], [u0, slope]]
  k.roof.addQuad(at(x0, yEave, zf), at(x1, yEave, zf), at(x1, ridge, 0), at(x0, ridge, 0), color, uv(x0, x1))
  k.roof.addQuad(at(x1, yEave, -zf), at(x0, yEave, -zf), at(x0, ridge, 0), at(x1, ridge, 0), color.clone().multiplyScalar(0.85), uv(x0, x1))
  // 軒先の板（屋根の厚み）
  k.plain.addQuad(at(x0, yEave - 0.12, zf), at(x1, yEave - 0.12, zf), at(x1, yEave, zf), at(x0, yEave, zf), C.eave)
  k.plaster.addTriangle(at(w / 2, eave, d / 2), at(w / 2, eave, -d / 2), at(w / 2, ridge - 0.05, 0), C.wallShade, [[0, eave], [d, eave], [d / 2, ridge]])
  k.plaster.addTriangle(at(-w / 2, eave, -d / 2), at(-w / 2, eave, d / 2), at(-w / 2, ridge - 0.05, 0), C.wallShade, [[0, eave], [d, eave], [d / 2, ridge]])
}

/** 正面の窓（枠・ガラス・窓台・雨戸）とアーチのドア */
const addFacade = (k: SceneryBuilders, m: Matrix4, s: BuildingSpec, base: number, h: number): void => {
  const at = toWorld(m)
  const z = s.d / 2 + 0.02
  const count = Math.max(1, Math.floor(s.w / 2.2))
  const rows = h > 5 ? [0.42, 0.75] : [0.6]
  const shutter = SHUTTERS[s.trim % SHUTTERS.length]
  const doorX = count % 2 === 0 ? 0 : s.w / count / 2
  const q = (x0: number, y0: number, x1: number, y1: number, dz: number, color: Color) =>
    k.plain.addQuad(at(x0, y0, z + dz), at(x1, y0, z + dz), at(x1, y1, z + dz), at(x0, y1, z + dz), color)
  for (const row of rows) {
    for (let i = 0; i < count; i++) {
      const x = -s.w / 2 + (s.w * (i + 0.5)) / count
      if (row === rows[0] && Math.abs(x - doorX) < 0.9) continue
      const y = base + h * row
      q(x - 0.5, y - 0.62, x + 0.5, y + 0.62, 0, C.windowFrame)
      q(x - 0.38, y - 0.5, x + 0.38, y + 0.5, 0.01, C.window)
      q(x - 0.58, y - 0.72, x + 0.58, y - 0.62, 0.04, C.windowFrame)
      q(x - 0.95, y - 0.55, x - 0.55, y + 0.55, 0.02, shutter)
      q(x + 0.55, y - 0.55, x + 0.95, y + 0.55, 0.02, shutter)
    }
  }
  // アーチのドア
  const top = base + 2.0
  q(doorX - 0.6, base + 0.4, doorX + 0.6, top, 0.01, C.door)
  for (let j = 0; j < 8; j++) {
    const a0 = Math.PI * (j / 8)
    const a1 = Math.PI * ((j + 1) / 8)
    k.plain.addTriangle(at(doorX, top, z + 0.01), at(doorX + Math.cos(a0) * 0.6, top + Math.sin(a0) * 0.6, z + 0.01), at(doorX + Math.cos(a1) * 0.6, top + Math.sin(a1) * 0.6, z + 0.01), C.door)
  }
}

const addBuilding = (k: SceneryBuilders, s: BuildingSpec): void => {
  const theta = s.angle * DEG
  const base = footprintBase(s.r, theta, s.w, s.d)
  const [x, , z] = polar(s.r, theta, 0)
  const wallH = s.h + 0.4
  k.plaster.addBox(placeY(x, base + wallH / 2, z, -theta), [s.w, wallH, s.d], plasterShade(base + 0.4))
  // 壁の裾の石
  k.plain.addBox(placeY(x, base + 0.5, z, -theta), [s.w + 0.08, 1.0, s.d + 0.08], C.wallBase)
  const frame = placeY(x, 0, z, -theta)
  addRoof(k, frame, s.w, s.d, base + wallH, s.trim)
  addFacade(k, frame, s, base, wallH)
  // 煙突
  const cx = s.w * 0.28 * (s.trim % 2 === 0 ? 1 : -1)
  const at = toWorld(frame)
  const [chx, chy, chz] = at(cx, base + wallH + s.d * 0.32, -s.d * 0.12)
  k.plaster.addBox(placeY(chx, chy + 0.5, chz, -theta), [0.6, 1.4, 0.6], plasterShade(chy - 0.5))
  k.plain.addBox(placeY(chx, chy + 1.25, chz, -theta), [0.75, 0.12, 0.75], C.eave)
}

const addTower = (k: SceneryBuilders): void => {
  const theta = TOWER.angle * DEG
  const base = footprintBase(TOWER.r, theta, TOWER.w, TOWER.w)
  const [x, , z] = polar(TOWER.r, theta, 0)
  const top = base + TOWER.h
  k.plaster.addBox(placeY(x, base + TOWER.h / 2, z, -theta), [TOWER.w, TOWER.h, TOWER.w], plasterShade(base + 0.4))
  k.plain.addBox(placeY(x, top - 0.1, z, -theta), [TOWER.w + 0.3, 0.2, TOWER.w + 0.3], C.wallBase)
  const at = toWorld(placeY(x, 0, z, -theta))
  const hw = TOWER.w / 2 + 0.3
  const apex = at(0, top + 2.6, 0)
  const ring = [at(-hw, top, hw), at(hw, top, hw), at(hw, top, -hw), at(-hw, top, -hw)]
  const slope = Math.hypot(hw, 2.6)
  ring.forEach((p, i) => {
    k.roof.addTriangle(p, ring[(i + 1) % 4], apex, new Color(1, 1, 1).multiplyScalar(i % 2 === 0 ? 1 : 0.86), [[0, 0], [hw * 2, 0], [hw, slope]])
  })
  const zf = TOWER.w / 2 + 0.02
  k.plain.addQuad(at(-0.6, top - 3, zf), at(0.6, top - 3, zf), at(0.6, top - 1, zf), at(-0.6, top - 1, zf), C.arch)
}

export const buildVillage = (k: SceneryBuilders): void => {
  for (const s of BUILDINGS) addBuilding(k, s)
  addTower(k)
}
