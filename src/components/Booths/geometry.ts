import { type BufferGeometry, Color, Matrix4 } from 'three'
import { MeshBuilder, type Vec2, type Vec3, placeY } from '../../utils/meshBuilder'
import { insetPolygon } from '../../utils/polygon'
import { ATLAS, ATLAS_REGIONS, type AtlasRegion, BOOTH, BOOTH_COLORS } from './constants'
import { boothFloor, boothWalls, roundedSquare, wallFrame } from './shape'

const white = new Color(BOOTH_COLORS.white)
const floorColor = new Color(BOOTH_COLORS.floor)
const fixture = new Color(BOOTH_COLORS.fixture)
const lens = new Color(BOOTH_COLORS.lens)

/** 壁の白い面は、足元を暗く・上を明るくする（接地の暗がり） */
const wallShade = (p: Vec3) => white.clone().multiplyScalar(0.72 + 0.3 * Math.min(1, Math.max(0, p[1] / BOOTH.height)))

const buildFloor = (b: MeshBuilder): void => {
  const t = BOOTH.floorThickness
  const outer = boothFloor()
  const inner = insetPolygon(outer, BOOTH.floorRim)
  const n = outer.length
  const side = floorColor.clone().multiplyScalar(0.7)
  for (let i = 0; i < n; i++) {
    const [x0, z0] = outer[i]
    const [x1, z1] = outer[(i + 1) % n]
    const [ix0, iz0] = inner[i]
    const [ix1, iz1] = inner[(i + 1) % n]
    b.addQuad([x1, 0, z1], [x0, 0, z0], [x0, t, z0], [x1, t, z1], side)
    b.addQuad([x0, t, z0], [ix0, t, iz0], [ix1, t, iz1], [x1, t, z1], white)
  }
  for (let i = 0; i < n; i++) {
    const [x0, z0] = inner[i]
    const [x1, z1] = inner[(i + 1) % n]
    b.addTriangle([x0, t, z0], [0, t, 0], [x1, t, z1], floorColor)
  }
}

/** 壁面に付く黒いスポットライト。短い腕で取り付け、下向きに 35° 傾ける */
const addFixture = (b: MeshBuilder, wall: Matrix4, xLocal: number): void => {
  const y = BOOTH.height / 2 - BOOTH.fixtureDrop
  const z = BOOTH.thickness / 2
  b.addBox(wall.clone().multiply(new Matrix4().makeTranslation(xLocal, y, z + 0.05)), [0.025, 0.025, 0.1], fixture)
  const head = wall
    .clone()
    .multiply(new Matrix4().makeTranslation(xLocal, y - 0.016, z + 0.13))
    .multiply(new Matrix4().makeRotationX((35 * Math.PI) / 180))
  b.addBox(head, [0.1, 0.08, 0.13], fixture)
  b.addBox(head.clone().multiply(new Matrix4().makeTranslation(0, 0, 0.066)), [0.075, 0.06, 0.004], lens)
}

const buildWalls = (b: MeshBuilder): void => {
  for (const w of boothWalls()) {
    const { center, length, rotationY } = wallFrame(w)
    const m = placeY(center[0], BOOTH.floorThickness + BOOTH.height / 2, center[1], rotationY)
    b.addBox(m, [length, BOOTH.height, BOOTH.thickness], wallShade)
    if (w.region === 'left' || w.region === 'right') {
      for (const k of [1, 3, 5]) addFixture(b, m, -length / 2 + (length * k) / 6)
    }
    if (w.region === 'center') addFixture(b, m, 0)
  }
}

export const signMatrix = (): Matrix4 => {
  const s = BOOTH.sign
  const y = BOOTH.floorThickness + BOOTH.height + s.lift + s.height / 2
  return placeY(0, y, -s.back, s.yaw)
}

/** 吊り看板。角の丸い正方形の白い箱で、底は紺の枠に白い発光パネル */
const buildSign = (b: MeshBuilder): void => {
  const s = BOOTH.sign
  const m = signMatrix()
  const at = (x: number, y: number, z: number): Vec3 => {
    const e = m.elements
    return [e[0] * x + e[8] * z + e[12], y + e[13], e[2] * x + e[10] * z + e[14]]
  }
  const ring = roundedSquare(s.size, s.radius)
  const h = s.height / 2
  ring.forEach(([x0, z0], i) => {
    const [x1, z1] = ring[(i + 1) % ring.length]
    b.addQuad(at(x1, -h, z1), at(x0, -h, z0), at(x0, h, z0), at(x1, h, z1), white)
    b.addTriangle(at(x0, h, z0), at(0, h, 0), at(x1, h, z1), white)
  })
  const layers: [number, Color][] = [
    [1, floorColor],
    [0.86, new Color(1.3, 1.3, 1.3)],
    [0.8, floorColor],
    [0.78, new Color(1.3, 1.3, 1.3)],
  ]
  layers.forEach(([k, color], li) => {
    const y = -h - 0.004 * (li + 1)
    const pts = roundedSquare(s.size * k, s.radius * k)
    pts.forEach(([x0, z0], i) => {
      const [x1, z1] = pts[(i + 1) % pts.length]
      b.addTriangle(at(x0, y, z0), at(x1, y, z1), at(0, y, 0), color)
    })
  })
}

/** ブース 1 つ分の構造（床・壁・灯体・吊り看板）。頂点カラーで塗り分けた 1 つのジオメトリ */
export const buildBoothStructureGeometry = (): BufferGeometry => {
  const b = new MeshBuilder()
  buildFloor(b)
  buildWalls(b)
  buildSign(b)
  return b.toGeometry()
}

/** アトラスの中の範囲（px、左上原点）を、UV の四隅へ（左下・右下・右上・左上） */
export const regionUvs = (r: AtlasRegion): [Vec2, Vec2, Vec2, Vec2] => {
  const u0 = r.x / ATLAS.width
  const u1 = (r.x + r.w) / ATLAS.width
  const v1 = 1 - r.y / ATLAS.height
  const v0 = 1 - (r.y + r.h) / ATLAS.height
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}

const addArtQuad = (b: MeshBuilder, m: Matrix4, w: number, h: number, z: number, region: AtlasRegion): void => {
  const e = m.elements
  const corner = (x: number, y: number): Vec3 => [
    e[0] * x + e[4] * y + e[8] * z + e[12],
    e[1] * x + e[5] * y + e[9] * z + e[13],
    e[2] * x + e[6] * y + e[10] * z + e[14],
  ]
  b.addQuad(corner(-w / 2, -h / 2), corner(w / 2, -h / 2), corner(w / 2, h / 2), corner(-w / 2, h / 2), white, regionUvs(region))
}

/**
 * ブースの絵の板（5 面の壁の表と、看板の 4 つの側面）。UV はアトラスのセル (0,0) を指し、
 * インスタンスごとのずらしで出展者の絵へ切り替える
 */
export const buildBoothArtGeometry = (): BufferGeometry => {
  const b = new MeshBuilder()
  for (const w of boothWalls()) {
    const { center, length, rotationY } = wallFrame(w)
    const m = placeY(center[0], BOOTH.floorThickness + BOOTH.height / 2, center[1], rotationY)
    addArtQuad(b, m, length - 0.01, BOOTH.height - 0.01, BOOTH.thickness / 2 + 0.003, ATLAS_REGIONS[w.region])
  }
  const s = BOOTH.sign
  const faceW = s.size - 2 * s.radius
  const faceH = s.height * 0.9
  for (const turn of [0, 1, 2, 3]) {
    const m = signMatrix().multiply(new Matrix4().makeRotationY((turn * Math.PI) / 2))
    addArtQuad(b, m, faceW, faceH, s.size / 2 + 0.004, ATLAS_REGIONS.sign)
  }
  return b.toGeometry()
}
