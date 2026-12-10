import { Matrix4, Vector3 } from 'three'
import { SIDE_PATH, VENUE } from '../../constants'
import { type ColorFn, type MeshBuilder, type Vec2, type Vec3, faceNormal } from '../../utils/meshBuilder'
import { mottledColor } from './colors'
import { STONE_COLORS as C, type StoneOptions } from './constants'
import type { StoneBuilders } from './stone'

export type PathPiece = { r0: number; r1: number; y0: number; y1: number }

/** 外側の道を、坂と踊り場に分ける。坂は一定の勾配で、段の高さの踊り場をはさむ */
export const computeSidePathPieces = (): PathPiece[] => {
  const { start, grade, landing, end } = SIDE_PATH
  const pieces: PathPiece[] = []
  // 広場の高さで始まる端は、広場の面と重ならないよう少しだけ上げる
  let r: number = start
  let y = 0.01
  VENUE.tiers.forEach((t, i) => {
    const r1 = r + (t.y - y) / grade
    pieces.push({ r0: r, r1, y0: y, y1: t.y })
    const last = i === VENUE.tiers.length - 1
    const r2 = last ? end : r1 + landing
    pieces.push({ r0: r1, r1: r2, y0: t.y, y1: t.y })
    r = r2
    y = t.y
  })
  return pieces
}

/** 段 index の踊り場（段へ出入りする口） */
export const tierLanding = (index: number): PathPiece => computeSidePathPieces()[index * 2 + 1]

/** 段の端の面に沿った座標（r: 中心からの距離、s: 端の面から外への距離）をワールドへ */
export const sidePathPoint = (side: number, r: number, s: number, y: number): Vec3 => {
  const a = side * VENUE.halfSpan
  return [r * Math.sin(a) + side * s * Math.cos(a), y, -r * Math.cos(a) + side * s * Math.sin(a)]
}

/** 向きを指定して四角を張る（頂点の並びの向きを気にしないで済むように） */
const quad = (b: MeshBuilder, pts: [Vec3, Vec3, Vec3, Vec3], want: Vec3, color: ColorFn, uvs: [Vec2, Vec2, Vec2, Vec2]) => {
  const n = faceNormal(pts[0], pts[1], pts[2])
  const ok = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0
  if (ok) b.addQuad(pts[0], pts[1], pts[2], pts[3], color, uvs)
  else b.addQuad(pts[3], pts[2], pts[1], pts[0], color, [uvs[3], uvs[2], uvs[1], uvs[0]])
}

const buildSide = (k: StoneBuilders, side: number): void => {
  const W = SIDE_PATH.width
  const P = (r: number, s: number, y: number) => sidePathPoint(side, r, s, y)
  const out = P(0, 1, 0)
  const outward: Vec3 = [out[0], 0, out[2]]
  const along = P(1, 0, 0)
  const forward: Vec3 = [along[0], 0, along[2]]
  const up: Vec3 = [0, 1, 0]
  const top = mottledColor(C.tierTop)
  const wall = mottledColor(C.wall, 0.03)
  const bottom = VENUE.foundationY
  const sideWalls = (r0: number, r1: number, y0: number, y1: number) => {
    for (const [s, want] of [
      [W, outward],
      [0, [-outward[0], 0, -outward[2]] as Vec3],
    ] as [number, Vec3][]) {
      quad(k.wall, [P(r0, s, bottom), P(r1, s, bottom), P(r1, s, y1), P(r0, s, y0)], want, wall, [
        [r0, bottom],
        [r1, bottom],
        [r1, y1],
        [r0, y0],
      ])
    }
  }
  const topUv = (r0: number, r1: number): [Vec2, Vec2, Vec2, Vec2] => [
    [0, r0],
    [W, r0],
    [W, r1],
    [0, r1],
  ]

  for (const { r0, r1, y0, y1 } of computeSidePathPieces()) {
    quad(k.top, [P(r0, 0, y0), P(r0, W, y0), P(r1, W, y1), P(r1, 0, y1)], up, top, topUv(r0, r1))
    sideWalls(r0, r1, y0, y1)
  }
  const lastY = VENUE.tiers[VENUE.tiers.length - 1].y
  const endR = SIDE_PATH.end
  quad(k.wall, [P(endR, 0, bottom), P(endR, W, bottom), P(endR, W, lastY), P(endR, 0, lastY)], forward, wall, [
    [0, 0],
    [W, 0],
    [W, 1],
    [0, 1],
  ])
}

/** 道の海側の低い石の手すり。階段の部分は勾配に合わせて傾ける */
const buildParapet = (b: MeshBuilder, side: number): void => {
  const W = SIDE_PATH.width
  const { height, thickness } = VENUE.endWall
  for (const piece of computeSidePathPieces()) {
    const a = new Vector3(...sidePathPoint(side, piece.r0, W - thickness / 2, piece.y0 + height / 2))
    const c = new Vector3(...sidePathPoint(side, piece.r1, W - thickness / 2, piece.y1 + height / 2))
    const dir = c.clone().sub(a)
    const length = dir.length()
    dir.normalize()
    const sideAxis = new Vector3().crossVectors(dir, new Vector3(0, 1, 0)).normalize()
    const upAxis = new Vector3().crossVectors(sideAxis, dir)
    const m = new Matrix4().makeBasis(dir, upAxis, sideAxis).setPosition(a.add(c).multiplyScalar(0.5))
    b.addBox(m, [length + 0.3, height, thickness], mottledColor(C.endWall, 0.03), 1)
  }
}

/** 段の両端の外側をまわる道（左右） */
export const buildSidePaths = (k: StoneBuilders, o: StoneOptions): void => {
  for (const side of [-1, 1]) {
    buildSide(k, side)
    if (o.decor) buildParapet(k.wall, side)
  }
}
