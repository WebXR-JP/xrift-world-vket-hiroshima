import { Color, CylinderGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { VENUE } from '../../constants'
import { type MeshBuilder, type Vec3, placeY } from '../../utils/meshBuilder'
import type { SceneryBuilders } from './builders'
import { SCENERY_COLORS as C } from './constants'
import { toWorld } from './frame'
import { addRope } from './pier'

const barrel = new CylinderGeometry(0.32, 0.32, 0.8, 10).toNonIndexed()
barrel.computeVertexNormals()

export type BoatSpec = { x: number; z: number; yaw: number; length: number; hull: Color; stripe: Color }

/** 桟橋の脇に係留した小舟 */
export const BOATS: readonly BoatSpec[] = [
  { x: 5.6, z: 16.5, yaw: 0.12, length: 5.2, hull: new Color('#F4F1EA'), stripe: new Color('#2F6FC0') },
  { x: -5.8, z: 18.2, yaw: -0.2, length: 4.4, hull: new Color('#F4F1EA'), stripe: new Color('#D9553C') },
  { x: 9.5, z: 21.5, yaw: 0.6, length: 3.8, hull: new Color('#3E7FB8'), stripe: new Color('#F4F1EA') },
]

/** 舟の胴。前が細くなる船体を、底・側面・縁の帯で組む */
const addBoat = (b: MeshBuilder, s: BoatSpec): void => {
  const at = toWorld(placeY(s.x, VENUE.seaLevel, s.z, s.yaw))
  const L = s.length / 2
  const W = s.length * 0.2
  const deck = 0.55
  const bottom = -0.35
  // 上から見た輪郭（後ろ→右→へさき→左）
  const rim: [number, number][] = [[-W * 0.85, -L], [W, -L * 0.3], [W * 0.8, L * 0.45], [0, L], [-W * 0.8, L * 0.45], [-W, -L * 0.3]]
  const keel: [number, number][] = rim.map(([x, z]) => [x * 0.55, z * 0.85])
  const n = rim.length
  rim.forEach(([x0, z0], i) => {
    const [x1, z1] = rim[(i + 1) % n]
    const [kx0, kz0] = keel[i]
    const [kx1, kz1] = keel[(i + 1) % n]
    const p: Vec3[] = [at(kx0, bottom, kz0), at(kx1, bottom, kz1), at(x1, deck, z1), at(x0, deck, z0)]
    b.addQuad(p[1], p[0], p[3], p[2], s.hull)
    b.addQuad(at(x1, deck - 0.12, z1), at(x0, deck - 0.12, z0), at(x0, deck, z0), at(x1, deck, z1), s.stripe)
  })
  // 甲板（板の色）と小さな操舵室
  for (let i = 1; i < n - 1; i++) {
    b.addTriangle(at(rim[0][0], deck - 0.02, rim[0][1]), at(rim[i + 1][0], deck - 0.02, rim[i + 1][1]), at(rim[i][0], deck - 0.02, rim[i][1]), C.plank[0])
  }
  b.addBox(new Matrix4().multiplyMatrices(placeY(s.x, VENUE.seaLevel, s.z, s.yaw), new Matrix4().makeTranslation(0, deck + 0.45, -L * 0.25)), [W * 1.1, 0.9, L * 0.5], s.hull)
  b.addBox(new Matrix4().multiplyMatrices(placeY(s.x, VENUE.seaLevel, s.z, s.yaw), new Matrix4().makeTranslation(0, deck + 0.94, -L * 0.25)), [W * 1.25, 0.08, L * 0.6], s.stripe)
}

/** 樽と木箱（桟橋の付け根と広場の縁） */
const addCargo = (k: SceneryBuilders): void => {
  const { deckY } = VENUE.pier
  for (const [x, z] of [[-1.7, 13.2], [-1.05, 13.5], [-1.45, 14.1]]) {
    const m = new Matrix4().compose(new Vector3(x, deckY + 0.4, z), new Quaternion(), new Vector3(1, 1, 1))
    k.plain.appendGeometry(barrel, m, (p) => (Math.abs(p[1] - (deckY + 0.4)) > 0.28 ? C.pierBeam : C.plank[1]))
  }
  for (const [x, z, s, yaw] of [[1.7, 13.4, 0.7, 0.2], [1.9, 14.3, 0.55, -0.3], [1.8, 13.4, 0.45, 0.5]] as const) {
    const y = deckY + (z === 13.4 && s === 0.45 ? 0.7 + s / 2 : s / 2)
    k.wood.addBox(placeY(x, y, z, yaw), [s, s, s], new Color(0.92, 0.92, 0.92))
  }
}

export const buildHarbor = (k: SceneryBuilders): void => {
  for (const s of BOATS) {
    addBoat(k.plain, s)
    // 舟から桟橋の柱へ渡した係留のロープ
    const side = Math.sign(s.x)
    if (Math.abs(s.x) < 7) addRope(k.plain, [s.x - side * 0.8, VENUE.seaLevel + 0.6, s.z], [side * 2.55, VENUE.pier.deckY + 0.7, s.z - 0.5], 0.4)
  }
  addCargo(k)
}
