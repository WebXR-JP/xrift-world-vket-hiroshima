import { BufferAttribute, BufferGeometry, type Color, Matrix3, Matrix4, Vector3 } from 'three'
import { faceNormal, gridNormal } from './normals'

export type Vec3 = [number, number, number]
export type Vec2 = [number, number]
export type ColorFn = (p: Vec3) => Color

export type SurfacePoint = { p: Vec3; uv: Vec2 }

const tmpA = new Vector3()
const tmpB = new Vector3()
const tmpC = new Vector3()

export { faceNormal }

const resolveColor = (color: Color | ColorFn, p: Vec3): Color =>
  typeof color === 'function' ? color(p) : color

/**
 * 頂点カラー付きの静的なジオメトリを組み立てる
 * 動かない地形をマテリアルごとに 1 つへまとめ、ドローコールを減らすため
 */
export class MeshBuilder {
  readonly positions: number[] = []
  readonly normals: number[] = []
  readonly uvs: number[] = []
  readonly colors: number[] = []
  readonly indices: number[] = []

  get vertexCount(): number {
    return this.positions.length / 3
  }

  get triangleCount(): number {
    return this.indices.length / 3
  }

  addVertex(p: Vec3, n: Vec3, uv: Vec2, c: Color): number {
    this.positions.push(p[0], p[1], p[2])
    this.normals.push(n[0], n[1], n[2])
    this.uvs.push(uv[0], uv[1])
    this.colors.push(c.r, c.g, c.b)
    return this.vertexCount - 1
  }

  /** 面法線の三角形（低ポリの見た目にする） */
  addTriangle(p0: Vec3, p1: Vec3, p2: Vec3, color: Color | ColorFn, uvs?: [Vec2, Vec2, Vec2]): void {
    const n = faceNormal(p0, p1, p2)
    const base = this.vertexCount
    const pts = [p0, p1, p2]
    pts.forEach((p, i) => {
      this.addVertex(p, n, uvs ? uvs[i] : [0, 0], resolveColor(color, p))
    })
    this.indices.push(base, base + 1, base + 2)
  }

  /** p0→p1→p2→p3 を表から見て反時計回りに渡す */
  addQuad(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, color: Color | ColorFn, uvs?: [Vec2, Vec2, Vec2, Vec2]): void {
    const n = faceNormal(p0, p1, p2)
    const base = this.vertexCount
    const pts = [p0, p1, p2, p3]
    const defaultUvs: Vec2[] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]
    pts.forEach((p, i) => {
      this.addVertex(p, n, (uvs ?? defaultUvs)[i], resolveColor(color, p))
    })
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  /**
   * (u, v) ∈ [0,1]² の曲面を格子で張る。法線は dP/du × dP/dv の向き
   * flip で裏返す（壁を反対側から見せるとき）
   */
  addGrid(
    nu: number,
    nv: number,
    fn: (u: number, v: number) => SurfacePoint,
    color: Color | ColorFn,
    flip = false,
  ): void {
    const base = this.vertexCount
    const eps = 1e-3
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = i / nu
        const v = j / nv
        const { p, uv } = fn(u, v)
        const n = gridNormal(fn, u, v, eps)
        if (flip) {
          n[0] = -n[0]
          n[1] = -n[1]
          n[2] = -n[2]
        }
        this.addVertex(p, n, uv, resolveColor(color, p))
      }
    }
    const row = nu + 1
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * row + i
        const b = a + 1
        const c = a + row + 1
        const d = a + row
        if (flip) this.indices.push(a, c, b, a, d, c)
        else this.indices.push(a, b, c, a, c, d)
      }
    }
  }

  /** 直方体。size は回転前の幅・高さ・奥行き。UV は面の実寸（m / uvScale） */
  addBox(matrix: Matrix4, size: Vec3, color: Color | ColorFn, uvScale = 1): void {
    const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2]
    const corner = (x: number, y: number, z: number): Vec3 => {
      tmpA.set(x * hx, y * hy, z * hz).applyMatrix4(matrix)
      return [tmpA.x, tmpA.y, tmpA.z]
    }
    const faces: [Vec3, Vec3, Vec3, Vec3, number, number][] = [
      [corner(-1, -1, 1), corner(1, -1, 1), corner(1, 1, 1), corner(-1, 1, 1), size[0], size[1]],
      [corner(1, -1, -1), corner(-1, -1, -1), corner(-1, 1, -1), corner(1, 1, -1), size[0], size[1]],
      [corner(1, -1, 1), corner(1, -1, -1), corner(1, 1, -1), corner(1, 1, 1), size[2], size[1]],
      [corner(-1, -1, -1), corner(-1, -1, 1), corner(-1, 1, 1), corner(-1, 1, -1), size[2], size[1]],
      [corner(-1, 1, 1), corner(1, 1, 1), corner(1, 1, -1), corner(-1, 1, -1), size[0], size[2]],
      [corner(-1, -1, -1), corner(1, -1, -1), corner(1, -1, 1), corner(-1, -1, 1), size[0], size[2]],
    ]
    for (const [p0, p1, p2, p3, w, h] of faces) {
      const su = w / uvScale
      const sv = h / uvScale
      this.addQuad(p0, p1, p2, p3, color, [
        [0, 0],
        [su, 0],
        [su, sv],
        [0, sv],
      ])
    }
  }

  /** three のジオメトリを変換して取り込む。index 無しにしてから渡すと面ごとの法線になる */
  appendGeometry(geometry: BufferGeometry, matrix: Matrix4, color: Color | ColorFn): void {
    const pos = geometry.getAttribute('position')
    const nor = geometry.getAttribute('normal')
    const uv = geometry.getAttribute('uv')
    const normalMatrix = new Matrix3().getNormalMatrix(matrix)
    const base = this.vertexCount
    for (let i = 0; i < pos.count; i++) {
      tmpB.fromBufferAttribute(pos, i).applyMatrix4(matrix)
      tmpC.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize()
      const p: Vec3 = [tmpB.x, tmpB.y, tmpB.z]
      this.addVertex(p, [tmpC.x, tmpC.y, tmpC.z], uv ? [uv.getX(i), uv.getY(i)] : [0, 0], resolveColor(color, p))
    }
    const index = geometry.getIndex()
    if (index) {
      for (let i = 0; i < index.count; i++) this.indices.push(base + index.getX(i))
    } else {
      for (let i = 0; i < pos.count; i++) this.indices.push(base + i)
    }
  }

  toGeometry(): BufferGeometry {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3))
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3))
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uvs), 2))
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colors), 3))
    geometry.setIndex(this.indices)
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
    return geometry
  }
}

/** 平行移動と Y 軸回転だけの行列 */
export const placeY = (x: number, y: number, z: number, rotationY = 0): Matrix4 =>
  new Matrix4().makeRotationY(rotationY).setPosition(x, y, z)
