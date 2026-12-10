import { type Color, DodecahedronGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { SIDE_PATH, VENUE, polar } from '../../constants'
import { placeY } from '../../utils/meshBuilder'
import { setRadialNormals } from '../../utils/normals'
import { createRandom, lerp, smoothstep } from '../../utils/random'
import { ARCADE } from './arcade'
import type { SceneryBuilders } from './builders'
import { BUILDINGS, TOWER } from './buildings'
import { SCENERY_COLORS as C } from './constants'
import { sidePathPoint } from './sidePath'
import { hillHeight } from './terrain'

const DEG = Math.PI / 180

export type TreeSpec = { x: number; z: number; ground: number; size: number; variant: number }

const buildingCenters = (): [number, number][] =>
  [...BUILDINGS, { r: TOWER.r, angle: TOWER.angle }].map((s) => {
    const [x, , z] = polar(s.r, s.angle * DEG, 0)
    return [x, z]
  })

/** 丘に散らす木。建物と重ならず、海辺の砂地には生やさない */
export const computeTrees = (count = 260, seed = 7): TreeSpec[] => {
  const rand = createRandom(seed)
  const avoid = buildingCenters()
  const trees: TreeSpec[] = []
  let guard = 0
  while (trees.length < count && guard++ < count * 40) {
    const r = lerp(36, 150, rand() ** 1.2)
    const theta = lerp(-145, 145, rand()) * DEG
    const [x, , z] = polar(r, theta, 0)
    const ground = hillHeight(r, theta)
    if (ground < VENUE.seaLevel + 1.6) continue
    if (r < ARCADE.r + 4 && theta > (ARCADE.from - 3) * DEG && theta < (ARCADE.to + 3) * DEG) continue
    if (avoid.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 6.5)) continue
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.6 + r * 0.02)) continue
    const size = lerp(1.5, 2.6, rand()) * (r > 70 ? 1.6 : 1)
    trees.push({ x, z, ground, size, variant: Math.floor(rand() * C.leaf.length) })
  }
  return trees
}

const blobBig = setRadialNormals(new IcosahedronGeometry(1, 1))
const blobSmall = setRadialNormals(new IcosahedronGeometry(1, 0))
const rockShape = new DodecahedronGeometry(1, 0).toNonIndexed()
rockShape.computeVertexNormals()

/** 樹冠の色。上は日を受けた黄緑、下は青みの深い緑 */
const leafShade = (base: Color, cy: number, size: number) => (p: [number, number, number]) =>
  C.leafBottom.clone().lerp(C.leafTop, smoothstep(cy - size, cy + size, p[1])).multiply(base)

const addTree = (k: SceneryBuilders, t: TreeSpec): void => {
  const trunkH = 1.2 + t.size * 0.35
  k.plain.addBox(placeY(t.x, t.ground + trunkH / 2 - 0.2, t.z), [0.32, trunkH, 0.32], C.trunk)
  // 大小の塊を重ねて、丸くこんもりした樹冠にする
  const blobs: [number, number, number, number][] = [
    [0, 0.8, 0, 1],
    [0.55, 0.45, 0.25, 0.7],
    [-0.45, 0.42, -0.3, 0.64],
  ]
  const spin = new Quaternion().setFromEuler(new Euler(0, t.x * 0.37, 0))
  const cy = t.ground + trunkH + t.size * 0.7
  blobs.forEach(([dx, dy, dz, s], i) => {
    const offset = new Vector3(dx, 0, dz).applyQuaternion(spin).multiplyScalar(t.size)
    const m = new Matrix4().compose(
      new Vector3(t.x + offset.x, t.ground + trunkH + t.size * dy, t.z + offset.z),
      new Quaternion().setFromEuler(new Euler(i * 0.7, t.x * 0.37 + i, 0)),
      new Vector3(t.size * s, t.size * s * 0.95, t.size * s),
    )
    k.plain.appendGeometry(i === 0 ? blobBig : blobSmall, m, leafShade(C.leaf[(t.variant + i) % C.leaf.length], cy, t.size))
  })
}

/** 擁壁の上の縁と段の奥の茂み（緑の塊を低く並べる） */
const addBushes = (k: SceneryBuilders): void => {
  const rand = createRandom(23)
  for (let i = 0; i < 70; i++) {
    const theta = lerp(-98, 98, rand()) * DEG
    const r = lerp(34.6, 36.4, rand())
    const ground = hillHeight(r, theta)
    const s = lerp(0.6, 1.2, rand())
    const [x, , z] = polar(r, theta, 0)
    const m = new Matrix4().compose(new Vector3(x, ground + s * 0.4, z), new Quaternion(), new Vector3(s * 1.3, s * 0.8, s))
    k.plain.appendGeometry(blobSmall, m, leafShade(C.leaf[i % C.leaf.length], ground + s * 0.4, s))
  }
}

/** 擁壁に垂れる蔦（壁の前の緑の小さな板） */
const addIvy = (k: SceneryBuilders): void => {
  const rand = createRandom(29)
  const wallR = VENUE.tiers[VENUE.tiers.length - 1].rOut - 0.04
  for (let i = 0; i < 26; i++) {
    const theta = lerp(-95, 95, rand()) * DEG
    const w = lerp(0.6, 1.6, rand())
    const len = lerp(0.8, 2.2, rand())
    const top = VENUE.backWallTop + 0.1
    const a0 = theta - w / 2 / wallR
    const a1 = theta + w / 2 / wallR
    const [x0, , z0] = polar(wallR, a0, 0)
    const [x1, , z1] = polar(wallR, a1, 0)
    const [xm, , zm] = polar(wallR, theta, 0)
    const color = C.leaf[i % C.leaf.length].clone().multiplyScalar(0.85)
    k.plain.addQuad([x0, top, z0], [x1, top, z1], [x1, top - len * 0.6, z1], [x0, top - len * 0.75, z0], color)
    k.plain.addTriangle([x0, top - len * 0.75, z0], [x1, top - len * 0.6, z1], [xm, top - len, zm], color)
  }
}

export type RockSpec = { x: number; z: number; y: number; scale: [number, number, number]; spin: number }

/** 広場の海側と段の両端の波打ち際の岩 */
export const computeRocks = (seed = 11): RockSpec[] => {
  const rand = createRandom(seed)
  const rocks: RockSpec[] = []
  const add = (r: number, theta: number, size: number) => {
    const [x, , z] = polar(r, theta, 0)
    rocks.push({
      x,
      z,
      y: VENUE.seaLevel + size * 0.15,
      scale: [size * lerp(1, 1.6, rand()), size * lerp(0.6, 0.9, rand()), size * lerp(0.9, 1.4, rand())],
      spin: rand() * Math.PI,
    })
  }
  for (let i = 0; i < 16; i++) {
    const theta = lerp(108, 252, i / 15) * DEG
    if (Math.abs(theta - Math.PI) < 22 * DEG) continue
    add(lerp(12.9, 13.9, rand()), theta, lerp(0.45, 0.85, rand()))
  }
  // 外側の道の護岸の足元
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const [x, , z] = sidePathPoint(side, lerp(13, 34, i / 8), SIDE_PATH.width + lerp(0.6, 1.8, rand()), 0)
      add(Math.hypot(x, z), Math.atan2(x, -z), lerp(0.6, 1.15, rand()))
    }
  }
  return rocks
}

const addRock = (k: SceneryBuilders, s: RockSpec): void => {
  const m = new Matrix4().compose(
    new Vector3(s.x, s.y, s.z),
    new Quaternion().setFromEuler(new Euler(s.spin * 0.3, s.spin, 0)),
    new Vector3(...s.scale),
  )
  k.plain.appendGeometry(rockShape, m, (p) => (p[1] > s.y ? C.rock : C.rockDark))
}

export const buildNature = (k: SceneryBuilders): void => {
  for (const t of computeTrees()) addTree(k, t)
  for (const r of computeRocks()) addRock(k, r)
  addBushes(k)
  addIvy(k)
}
