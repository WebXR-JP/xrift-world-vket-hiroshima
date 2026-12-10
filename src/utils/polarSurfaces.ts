import type { Color } from 'three'
import { VENUE, polar } from '../constants'
import { type ColorFn, MeshBuilder } from './meshBuilder'
import { lerp, smoothstep } from './random'

/** UV は実寸（m）。テクスチャ 1 枚の大きさはマテリアルの repeat で決める */
export const STONE_TILE = 1

const segmentsFor = (range: number, perRadian: number): number => Math.max(1, Math.ceil(Math.abs(range) * perRadian))

type SectorSpec = {
  r0: number
  r1: number
  a0: number
  a1: number
  y: (theta: number, r: number) => number
}

/** 上を向いた扇形の帯（広場・段の上面・スロープ・踏み面） */
export const addSector = (b: MeshBuilder, s: SectorSpec, color: Color | ColorFn, perRadian: number, radialSegments = 1): void => {
  b.addGrid(
    segmentsFor(s.a1 - s.a0, perRadian),
    radialSegments,
    (u, v) => {
      const theta = lerp(s.a0, s.a1, u)
      const r = lerp(s.r0, s.r1, v)
      return { p: polar(r, theta, s.y(theta, r)), uv: [(theta * r) / STONE_TILE, r / STONE_TILE] }
    },
    color,
  )
}

/**
 * 縦の面の頂点カラーに、足元を暗く・上を明るくする濃淡を掛ける（接地の暗がり）
 * 足元は面の下端か海面の高いほう
 */
const footShade = (color: Color | ColorFn, foot: (p: [number, number, number]) => number): ColorFn => (p) => {
  const base = typeof color === 'function' ? color(p) : color
  const y0 = Math.max(foot(p), VENUE.seaLevel)
  return base.clone().multiplyScalar(0.84 + 0.18 * smoothstep(y0, y0 + 1.6, p[1]))
}

type ArcWallSpec = {
  r: number
  a0: number
  a1: number
  bottom: (theta: number) => number
  top: (theta: number) => number
}

/** 半径 r の弧に沿った縦の壁。既定は中心側を向く。outward で外を向く */
export const addArcWall = (b: MeshBuilder, s: ArcWallSpec, color: Color | ColorFn, perRadian: number, outward = false): void => {
  b.addGrid(
    segmentsFor(s.a1 - s.a0, perRadian),
    1,
    (u, v) => {
      const theta = lerp(s.a0, s.a1, u)
      const y = lerp(s.bottom(theta), s.top(theta), v)
      return { p: polar(s.r, theta, y), uv: [(theta * s.r) / STONE_TILE, y / STONE_TILE] }
    },
    footShade(color, (p) => s.bottom(Math.atan2(p[0], -p[2]))),
    outward,
  )
}

type RadialWallSpec = {
  theta: number
  r0: number
  r1: number
  bottom: number
  top: number
}

/** 角度 theta の半径方向の縦の壁。既定は角度が増える側を向く。towardDecreasing で反対側 */
export const addRadialWall = (b: MeshBuilder, s: RadialWallSpec, color: Color | ColorFn, towardDecreasing = false): void => {
  b.addGrid(
    1,
    1,
    (u, v) => {
      const r = lerp(s.r0, s.r1, u)
      const y = lerp(s.bottom, s.top, v)
      return { p: polar(r, s.theta, y), uv: [r / STONE_TILE, y / STONE_TILE] }
    },
    footShade(color, () => s.bottom),
    towardDecreasing,
  )
}
