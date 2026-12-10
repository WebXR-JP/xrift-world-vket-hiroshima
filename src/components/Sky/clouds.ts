import { type BufferGeometry, Color, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { MeshBuilder } from '../../utils/meshBuilder'
import { createRandom, lerp } from '../../utils/random'

const DEG = Math.PI / 180

export type CloudSpec = { azimuth: number; elevation: number; distance: number; size: number }

export const CLOUDS: readonly CloudSpec[] = [
  // 空の絵の雲は低い空にあり、丘と村に隠れやすい。村と丘の上に数個だけ立体の雲を足す
  { azimuth: -30, elevation: 24, distance: 620, size: 30 },
  { azimuth: 27, elevation: 21.5, distance: 620, size: 28 },
  { azimuth: 46, elevation: 26, distance: 600, size: 24 },
]

const blob = new IcosahedronGeometry(1, 1).toNonIndexed()
blob.computeVertexNormals()

const top = new Color('#FFFFFF').multiplyScalar(1.12)
const bottom = new Color('#AEC0DA')

/** 玉を置き、底を平らに切りそろえる（積雲の平らな底） */
const addPuff = (b: MeshBuilder, m: Matrix4, floor: number, height: number): void => {
  const pos = blob.getAttribute('position')
  const v = new Vector3()
  const center = new Vector3().setFromMatrixPosition(m)
  const color = (y: number) => bottom.clone().lerp(top, Math.min(1, Math.max(0, (y - floor) / height) ** 0.7))
  for (let i = 0; i < pos.count; i += 3) {
    // 法線は玉の中心から外向き（丸く見せる）。底で切りそろえたところは下向き
    const base = b.vertexCount
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, i + k).applyMatrix4(m)
      const clamped = v.y < floor
      const p: [number, number, number] = [v.x, Math.max(v.y, floor), v.z]
      const n = clamped ? new Vector3(0, -1, 0) : v.clone().sub(center).normalize()
      b.addVertex(p, [n.x, n.y, n.z], [0, 0], color(p[1]))
    }
    b.indices.push(base, base + 1, base + 2)
  }
}

/** 雲。底のそろった白い玉を横に並べ、上に小さな玉を重ねる */
export const buildCloudGeometry = (seed = 3): BufferGeometry => {
  const rand = createRandom(seed)
  const b = new MeshBuilder()
  for (const c of CLOUDS) {
    const az = c.azimuth * DEG
    const el = c.elevation * DEG
    const center = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(c.distance)
    // 雲の横の広がりは視線に直交する向きへ
    const across = new Vector3(Math.cos(az), 0, Math.sin(az))
    const floor = center.y - c.size * 0.25
    const puffs = 5 + Math.floor(rand() * 3)
    for (let i = 0; i < puffs; i++) {
      const t = i / (puffs - 1) - 0.5
      const s = c.size * lerp(0.42, 0.62, rand()) * (1 - Math.abs(t) * 0.7)
      const pos = center.clone().addScaledVector(across, t * c.size * 2.3)
      pos.y = floor + s * 0.45
      addPuff(b, new Matrix4().compose(pos, new Quaternion(), new Vector3(s * 1.2, s, s)), floor, c.size * 0.9)
      if (Math.abs(t) < 0.3) {
        const up = pos.clone().add(new Vector3(0, s * lerp(0.5, 0.8, rand()), 0)).addScaledVector(across, lerp(-0.3, 0.3, rand()) * s)
        addPuff(b, new Matrix4().compose(up, new Quaternion(), new Vector3(s * 0.85, s * 0.8, s * 0.85)), floor, c.size * 0.9)
      }
    }
  }
  return b.toGeometry()
}
