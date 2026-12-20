import { type BufferGeometry, Color } from 'three'
import { MeshBuilder, type Vec2, type Vec3, placeY } from '../../utils/meshBuilder'
import { insetPolygon } from '../../utils/polygon'
import { ATLAS, type AtlasRegion, BOOTH, BOOTH_COLORS } from './constants'
import { boothFloor, boothWalls, wallFrame } from './shape'
import { tableRects, tableTopY } from './table'

const white = new Color(BOOTH_COLORS.white)
const floorColor = new Color(BOOTH_COLORS.floor)
const c = (hex: string) => new Color(hex)

/** 壁の白い面は、足元を暗く・上を明るくする（接地の暗がり） */
const wallShade = (p: Vec3) => white.clone().multiplyScalar(0.72 + 0.3 * Math.min(1, Math.max(0, p[1] / BOOTH.height)))

/**
 * 床の面のタイル。外周の内側を 3 重の十角形に区切り、扇状の石板風にごく薄い色むらを付ける
 * （テクスチャを増やさず、頂点カラーのみ。色は入稿サイトのプレビュー world/geometry.ts と同じ決まり）
 */
const FLOOR_RINGS = [1, 0.72, 0.4] as const

const floorTileColor = (ring: number, sector: number): Color => {
  // 同じ場所はいつも同じ色。隣り合う石で少しずつ違う明るさ（見た目で ±5% ほど。頂点カラーは線形のため ±10% ほど）
  const k = 1 + (((sector * 5 + ring * 3) % 7) - 3) * 0.034
  return floorColor.clone().multiplyScalar(k)
}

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
  const rings = FLOOR_RINGS.map((r) => inner.map(([x, z]): [number, number] => [x * r, z * r]))
  for (let ring = 0; ring < rings.length - 1; ring++) {
    const a = rings[ring]
    const c = rings[ring + 1]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const [ax, az] = a[i]
      const [bx, bz] = a[j]
      const [cx, cz] = c[i]
      const [dx, dz] = c[j]
      b.addQuad([ax, t, az], [cx, t, cz], [dx, t, dz], [bx, t, bz], floorTileColor(ring, i))
    }
  }
  const last = rings[rings.length - 1]
  for (let i = 0; i < n; i++) {
    const [x0, z0] = last[i]
    const [x1, z1] = last[(i + 1) % n]
    b.addTriangle([x0, t, z0], [0, t, 0], [x1, t, z1], floorTileColor(rings.length - 1, i))
  }
}

const buildWalls = (b: MeshBuilder): void => {
  for (const w of boothWalls()) {
    const { center, length, rotationY } = wallFrame(w)
    const m = placeY(center[0], BOOTH.floorThickness + BOOTH.height / 2, center[1], rotationY)
    b.addBox(m, [length, BOOTH.height, BOOTH.thickness], wallShade)
  }
}

/** 折りたたみの長机。白い天板・灰色の細い脚・脚どうしの下の横棒（布に隠れるのは横と後ろから見える） */
const buildTables = (b: MeshBuilder): void => {
  const leg = c(BOOTH_COLORS.tableLeg)
  const edge = c(BOOTH_COLORS.tableEdge)
  const top = tableTopY()
  const y0 = BOOTH.floorThickness
  const inset = 0.05
  const legH = top - BOOTH.table.top - y0
  for (const r of tableRects()) {
    const cx = (r.x0 + r.x1) / 2
    const cz = (r.z0 + r.z1) / 2
    b.addBox(placeY(cx, top - BOOTH.table.top / 2, cz), [r.x1 - r.x0 - 0.006, BOOTH.table.top, r.z1 - r.z0], (p) =>
      p[1] > top - 0.002 ? c(BOOTH_COLORS.tableTop) : edge,
    )
    for (const x of [r.x0 + inset, r.x1 - inset]) {
      for (const z of [r.z0 + inset, r.z1 - inset]) b.addBox(placeY(x, y0 + legH / 2, z), [0.026, legH, 0.026], leg)
      b.addBox(placeY(x, y0 + 0.12, cz), [0.022, 0.022, r.z1 - r.z0 - inset * 2], leg)
    }
    // 天板の裏の枠（後ろから見て厚みが出るように）
    b.addBox(placeY(cx, top - BOOTH.table.top - 0.02, r.z0 + 0.03), [r.x1 - r.x0 - 0.1, 0.04, 0.02], edge)
  }
}

/** ブース 1 つ分の構造（床・壁・長机）。頂点カラーで塗り分けた 1 つのジオメトリ */
export const buildBoothStructureGeometry = (): BufferGeometry => {
  const b = new MeshBuilder()
  buildFloor(b)
  buildWalls(b)
  buildTables(b)
  return b.toGeometry()
}

/** 絵の大きさ（px） */
export type ImageSize = { width: number; height: number }

/** 絵の中の範囲（px、左上原点）を、UV の四隅へ（左下・右下・右上・左上）。size を省くとブースの絵の割り付け */
export const regionUvs = (r: AtlasRegion, size: ImageSize = ATLAS): [Vec2, Vec2, Vec2, Vec2] => {
  const u0 = r.x / size.width
  const u1 = (r.x + r.w) / size.width
  const v1 = 1 - r.y / size.height
  const v0 = 1 - (r.y + r.h) / size.height
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}

/** 区画の中の割合（左上原点）を、アトラスの UV へ */
export const regionUv = (r: AtlasRegion, fx: number, fy: number): Vec2 => [
  (r.x + fx * r.w) / ATLAS.width,
  1 - (r.y + fy * r.h) / ATLAS.height,
]
