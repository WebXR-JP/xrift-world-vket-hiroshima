import type { BufferGeometry, Color } from 'three'
import {
  TEXTURES,
  type TierSpec,
  VENUE,
  polar,
  tierBaseY,
  tierFrontDepth,
  tierStairsHalfAngle,
  tierStairsOverhang,
} from '../../constants'
import { MeshBuilder, placeY } from '../../utils/meshBuilder'
import { addArcWall, addRadialWall, addSector } from '../../utils/polarSurfaces'
import { lerp } from '../../utils/random'
import { mottledColor } from './colors'
import { STONE_COLORS as C, type StoneOptions } from './constants'
import { PLAZA_POST_RADIUS, computePlazaPostAngles } from './fence'
import { buildSidePaths, tierLanding } from './sidePath'

const mottled = mottledColor

const flat = (y: number) => () => y

const plazaRingColor = (index: number, rings: number): Color => {
  if (index === rings - 1) return C.plazaBorder
  if ((index + 1) % 6 === 0) return C.plazaLine
  if (index < 3) return C.plazaCenter
  return C.plaza
}

const buildPlaza = (k: StoneBuilders, o: StoneOptions): void => {
  const R = VENUE.plazaRadius
  const rings = Math.max(1, Math.round(R / o.plazaRingWidth))
  const width = R / rings
  for (let i = 0; i < rings; i++) {
    const r0 = Math.max(0.02, i * width)
    const r1 = (i + 1) * width
    // 輪ごとに一周の長さをテクスチャの大きさの整数倍にして、一周したところで目地がずれないようにする
    const tile = TEXTURES.paving.size
    const around = Math.max(1, Math.round((Math.PI * (r0 + r1)) / tile)) * tile
    // 輪ごとに分割数を変えると継ぎ目に隙間ができて下の海が光って見えるので、全部同じ数にする
    const segments = o.plazaSegments
    k.top.addGrid(
      segments,
      1,
      (u, v) => {
        const theta = -Math.PI + u * Math.PI * 2
        const r = lerp(r0, r1, v)
        return { p: polar(r, theta, 0), uv: [u * around, r] }
      },
      mottled(plazaRingColor(i, rings), 0.03),
    )
  }
  addArcWall(
    k.wall,
    { r: R, a0: VENUE.halfSpan, a1: Math.PI * 2 - VENUE.halfSpan, bottom: flat(VENUE.foundationY), top: flat(0) },
    mottled(C.wall),
    o.segmentsPerRadian,
    true,
  )
}

/** 中央の階段。上の段へ切り込む部分と、下の段へ張り出す部分がある */
const buildStairs = (k: StoneBuilders, t: TierSpec, yb: number, o: StoneOptions): void => {
  const s = tierStairsHalfAngle(t)
  const { tread, rise } = VENUE.stairs
  const start = t.rIn - tierStairsOverhang(t)
  const end = t.rIn + tierFrontDepth(t)
  const slope = (r: number) => lerp(yb, t.y, (r - start) / (end - start))
  if (o.stairsAsSlope) {
    addSector(k.top, { r0: start, r1: end, a0: -s, a1: s, y: (_, r) => slope(r) }, C.stepTread, o.segmentsPerRadian)
    for (const side of [-1, 1]) {
      // 張り出す部分は坂の下まで、切り込む部分は段の上面まで壁を立てる
      if (start < t.rIn) {
        k.wall.addGrid(1, 1, (u, v) => {
          const r = lerp(start, t.rIn, u)
          return { p: polar(r, side * s, lerp(yb, slope(r), v)), uv: [0, 0] }
        }, C.riser, side < 0)
      }
      k.wall.addGrid(1, 1, (u, v) => {
        const r = lerp(t.rIn, end, u)
        return { p: polar(r, side * s, lerp(slope(r), t.y, v)), uv: [0, 0] }
      }, C.riser, side > 0)
    }
    return
  }
  for (let i = 0; i < t.steps; i++) {
    const r0 = start + i * tread
    const y0 = yb + i * rise
    // 段鼻（踏み面の前の縁）を明るくして、段が 1 つずつ見えるようにする
    addSector(k.top, { r0, r1: r0 + 0.07, a0: -s, a1: s, y: flat(y0 + rise) }, C.coping, o.segmentsPerRadian)
    addSector(k.top, { r0: r0 + 0.07, r1: r0 + tread, a0: -s, a1: s, y: flat(y0 + rise) }, mottled(C.stepTread, 0.05), o.segmentsPerRadian)
    addArcWall(k.wall, { r: r0, a0: -s, a1: s, bottom: flat(y0), top: flat(y0 + rise) }, C.stepRiser, o.segmentsPerRadian)
    for (const side of [-1, 1]) {
      if (r0 < t.rIn - 1e-6) {
        addRadialWall(k.wall, { theta: side * s, r0, r1: r0 + tread, bottom: yb, top: y0 + rise }, mottled(C.riser), side < 0)
      } else if (i < t.steps - 1) {
        addRadialWall(k.wall, { theta: side * s, r0, r1: r0 + tread, bottom: y0 + rise, top: t.y }, mottled(C.riser), side > 0)
      }
    }
  }
}

const buildTier = (k: StoneBuilders, index: number, o: StoneOptions): void => {
  const t = VENUE.tiers[index]
  const yb = tierBaseY(index)
  const A = VENUE.halfSpan
  const s = tierStairsHalfAngle(t)
  const rF = t.rIn + tierFrontDepth(t)
  const per = o.segmentsPerRadian
  const coping = 0.35
  const sides: [number, number][] = [
    [-A, -s],
    [s, A],
  ]
  for (const [a0, a1] of sides) {
    addSector(k.top, { r0: t.rIn, r1: t.rIn + coping, a0, a1, y: flat(t.y) }, C.coping, per)
    addSector(k.top, { r0: t.rIn + coping, r1: rF, a0, a1, y: flat(t.y) }, mottled(C.tierTop), per)
    addArcWall(k.wall, { r: t.rIn, a0, a1, bottom: flat(yb), top: flat(t.y) }, mottled(C.riser, 0.06), per)
    if (o.decor) addCopingLip(k, t.rIn, a0, a1, t.y, per)
  }
  addSector(k.top, { r0: rF, r1: t.rOut, a0: -A, a1: A, y: flat(t.y) }, mottled(C.tierTop), per)
  buildStairs(k, t, yb, o)
  for (const side of [-1, 1]) {
    addRadialWall(k.wall, { theta: side * A, r0: t.rIn, r1: t.rOut, bottom: VENUE.foundationY, top: t.y }, mottled(C.wall), side < 0)
  }
  if (o.decor) buildEndWalls(k, t, index)
}

/** 壁の上の笠石。少し張り出した明るい石の帯で、段の縁の線を出す */
const addCopingLip = (k: StoneBuilders, r: number, a0: number, a1: number, y: number, per: number): void => {
  const lip = 0.07
  addArcWall(k.wall, { r: r - lip, a0, a1, bottom: flat(y - 0.16), top: flat(y + 0.03) }, C.coping, per)
  addSector(k.top, { r0: r - lip, r1: r + 0.35, a0, a1, y: flat(y + 0.03) }, C.coping, per)
}

/** 段の両端の低い石の手すり。外側の道の踊り場の前だけ空ける */
const buildEndWalls = (k: StoneBuilders, t: TierSpec, index: number): void => {
  const { height, thickness } = VENUE.endWall
  const landing = tierLanding(index)
  const segments = (
    [
      [t.rIn, landing.r0],
      [landing.r1, t.rOut],
    ] as [number, number][]
  ).filter(([r0, r1]) => r1 - r0 > 0.2)
  for (const side of [-1, 1]) {
    for (const [r0, r1] of segments) {
      const rm = (r0 + r1) / 2
      const theta = side * (VENUE.halfSpan - thickness / 2 / rm)
      const [x, , z] = polar(rm, theta, 0)
      k.wall.addBox(placeY(x, t.y + height / 2, z, Math.PI - theta), [thickness, height, r1 - r0], C.endWall, 1)
    }
  }
}

const buildBackWall = (k: StoneBuilders, o: StoneOptions): void => {
  const top = VENUE.tiers[VENUE.tiers.length - 1]
  const A = VENUE.halfSpan
  const r0 = top.rOut
  const r1 = r0 + VENUE.backWallDepth
  addArcWall(k.wall, { r: r0, a0: -A, a1: A, bottom: flat(top.y), top: flat(VENUE.backWallTop) }, mottled(C.wall, 0.06), o.segmentsPerRadian)
  addSector(k.top, { r0, r1, a0: -A, a1: A, y: flat(VENUE.backWallTop) }, C.coping, o.segmentsPerRadian)
  if (o.decor) addCopingLip(k, r0, -A, A, VENUE.backWallTop, o.segmentsPerRadian)
  for (const side of [-1, 1]) {
    addRadialWall(k.wall, { theta: side * A, r0, r1, bottom: top.y, top: VENUE.backWallTop }, mottled(C.wall), side < 0)
  }
}

const buildPlazaPosts = (k: StoneBuilders): void => {
  for (const row of computePlazaPostAngles()) {
    for (const theta of row) {
      const [x, , z] = polar(PLAZA_POST_RADIUS, theta, 0)
      k.wall.addBox(placeY(x, 0.55, z, -theta), [0.36, 1.1, 0.36], C.post, 1)
      k.wall.addBox(placeY(x, 1.14, z, -theta), [0.46, 0.1, 0.46], C.coping, 1)
    }
  }
}

/** 敷石（上を向いた面）と石積み（壁）の 2 つ。テクスチャを分けるため */
export type StoneBuilders = { top: MeshBuilder; wall: MeshBuilder }

/** 広場・段・階段・外側の道・擁壁など石の部分。上面と壁をそれぞれ 1 つのジオメトリにまとめる */
export const buildStoneGeometries = (o: StoneOptions): { top: BufferGeometry; wall: BufferGeometry } => {
  const k: StoneBuilders = { top: new MeshBuilder(), wall: new MeshBuilder() }
  buildPlaza(k, o)
  VENUE.tiers.forEach((_, i) => buildTier(k, i, o))
  buildBackWall(k, o)
  buildSidePaths(k, o)
  if (o.decor) buildPlazaPosts(k)
  return { top: k.top.toGeometry(), wall: k.wall.toGeometry() }
}
