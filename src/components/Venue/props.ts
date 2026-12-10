import { Euler, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { polar } from '../../constants'
import { type MeshBuilder, type Vec3, placeY } from '../../utils/meshBuilder'
import type { SceneryBuilders } from './builders'
import { setRadialNormals } from '../../utils/normals'
import { createRandom, lerp } from '../../utils/random'
import { SCENERY_COLORS as C } from './constants'

const DEG = Math.PI / 180

/** 広場の縁の街灯（旗付き）と花の植え込みの角度。外側の道の入口と桟橋の口は空ける */
export const LAMP_ANGLES = [-155, -121, 121, 155]
export const PLANTER_ANGLES = [-142, -132, 132, 142]
const PROP_RADIUS = 10.7

const blob = setRadialNormals(new IcosahedronGeometry(1, 0))

const addFlag = (b: MeshBuilder, at: (x: number, y: number, z: number) => Vec3, x: number, top: number): void => {
  const w = 0.62
  const h = 1.5
  const [blue, white] = C.flag
  const half = top - h * 0.55
  // 表と裏を張る（片面だと裏から消えるため）
  for (const z of [0.012, -0.012]) {
    const q = (y0: number, y1: number, color: typeof blue) => {
      const pts: Vec3[] = [at(x, y0, z), at(x + w, y0, z), at(x + w, y1, z), at(x, y1, z)]
      if (z > 0) b.addQuad(pts[0], pts[1], pts[2], pts[3], color)
      else b.addQuad(pts[1], pts[0], pts[3], pts[2], color)
    }
    q(top - h, half, white)
    q(half, top, blue)
  }
}

const addLamp = (b: MeshBuilder, theta: number): void => {
  const [x, , z] = polar(PROP_RADIUS, theta, 0)
  const m = placeY(x, 0, z, -theta)
  const v = new Vector3()
  const at = (lx: number, ly: number, lz: number): Vec3 => {
    v.set(lx, ly, lz).applyMatrix4(m)
    return [v.x, v.y, v.z]
  }
  const height = 4.4
  b.addBox(placeY(x, 0.15, z, -theta), [0.4, 0.3, 0.4], C.lampPole)
  b.addBox(placeY(x, height / 2, z, -theta), [0.13, height, 0.13], C.lampPole)
  const arm = new Matrix4().multiplyMatrices(m, new Matrix4().makeTranslation(0, height - 0.1, 0.4))
  b.addBox(arm, [0.08, 0.08, 0.8], C.lampPole)
  const head = new Matrix4().multiplyMatrices(m, new Matrix4().makeTranslation(0, height - 0.35, 0.78))
  b.addBox(head, [0.34, 0.4, 0.34], C.lampGlass)
  const cap = new Matrix4().multiplyMatrices(m, new Matrix4().makeTranslation(0, height - 0.1, 0.78))
  b.addBox(cap, [0.46, 0.1, 0.46], C.lampPole)
  const flagArm = new Matrix4().multiplyMatrices(m, new Matrix4().makeTranslation(0.4, height - 0.9, 0))
  b.addBox(flagArm, [0.8, 0.06, 0.06], C.lampPole)
  addFlag(b, at, 0.1, height - 0.9)
}

const addPlanter = (b: MeshBuilder, theta: number, seed: number): void => {
  const rand = createRandom(seed)
  const [x, , z] = polar(PROP_RADIUS, theta, 0)
  const m = placeY(x, 0, z, -theta)
  b.addBox(placeY(x, 0.3, z, -theta), [2.2, 0.6, 0.85], C.planter, 2)
  b.addBox(placeY(x, 0.63, z, -theta), [2.3, 0.08, 0.95], C.wall)
  const local = new Vector3()
  for (let i = 0; i < 4; i++) {
    local.set(lerp(-0.8, 0.8, i / 3), 0.85, lerp(-0.1, 0.1, rand())).applyMatrix4(m)
    const bush = new Matrix4().compose(local.clone(), new Quaternion().setFromEuler(new Euler(0, rand() * 3, 0)), new Vector3(0.42, 0.36, 0.38))
    b.appendGeometry(blob, bush, C.bush)
  }
  for (let i = 0; i < 12; i++) {
    local.set(lerp(-1, 1, rand()), lerp(0.95, 1.2, rand()), lerp(-0.35, 0.35, rand())).applyMatrix4(m)
    const flower = new Matrix4().compose(local.clone(), new Quaternion(), new Vector3(0.13, 0.11, 0.13))
    b.appendGeometry(blob, flower, C.flowers[Math.floor(rand() * C.flowers.length)])
  }
}

/** 広場の縁の街灯・旗・花の植え込み */
export const buildPlazaProps = (k: SceneryBuilders): void => {
  const b = k.plain
  for (const a of LAMP_ANGLES) addLamp(b, a * DEG)
  PLANTER_ANGLES.forEach((a, i) => addPlanter(b, a * DEG, 300 + i))
}
