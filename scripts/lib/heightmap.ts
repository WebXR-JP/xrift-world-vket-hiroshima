/**
 * 上から見た高さの地図。三角形を XZ へ落として、各画素で一番高い Y を残す
 * 縦の面（壁）は面積が 0 になるので、辺も線として描いて高さを残す
 */
import type { BufferGeometry, Matrix4 } from 'three'
import { Vector3 } from 'three'
import { LIGHTMAP } from '../../src/constants.ts'

export const N = LIGHTMAP.resolution
export const CELL = LIGHTMAP.size / N

export const toPixel = (x: number, z: number): [number, number] => [(x - LIGHTMAP.minX) / CELL - 0.5, (z - LIGHTMAP.minZ) / CELL - 0.5]

export const createHeightmap = (): Float32Array => new Float32Array(N * N).fill(Number.NEGATIVE_INFINITY)

const put = (h: Float32Array, i: number, j: number, y: number) => {
  if (i < 0 || j < 0 || i >= N || j >= N) return
  const k = j * N + i
  if (y > h[k]) h[k] = y
}

const line = (h: Float32Array, a: Vector3, b: Vector3) => {
  const [ax, az] = toPixel(a.x, a.z)
  const [bx, bz] = toPixel(b.x, b.z)
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 2))
  for (let s = 0; s <= steps; s++) {
    const t = s / steps
    put(h, Math.round(ax + (bx - ax) * t), Math.round(az + (bz - az) * t), a.y + (b.y - a.y) * t)
  }
}

const triangle = (h: Float32Array, a: Vector3, b: Vector3, c: Vector3) => {
  const [ax, az] = toPixel(a.x, a.z)
  const [bx, bz] = toPixel(b.x, b.z)
  const [cx, cz] = toPixel(c.x, c.z)
  const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
  if (Math.abs(area) > 1e-6) {
    const i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)))
    const i1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx, cx)))
    const j0 = Math.max(0, Math.floor(Math.min(az, bz, cz)))
    const j1 = Math.min(N - 1, Math.ceil(Math.max(az, bz, cz)))
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const w0 = ((bx - i) * (cz - j) - (cx - i) * (bz - j)) / area
        const w1 = ((cx - i) * (az - j) - (ax - i) * (cz - j)) / area
        const w2 = 1 - w0 - w1
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue
        put(h, i, j, a.y * w0 + b.y * w1 + c.y * w2)
      }
    }
  }
  line(h, a, b)
  line(h, b, c)
  line(h, c, a)
}

/** ジオメトリ（とその置き方）を高さの地図へ描く */
export const rasterize = (h: Float32Array, geometry: BufferGeometry, matrix?: Matrix4): void => {
  const pos = geometry.getAttribute('position')
  const index = geometry.getIndex()
  const count = index ? index.count : pos.count
  const v = [new Vector3(), new Vector3(), new Vector3()]
  for (let t = 0; t < count; t += 3) {
    for (let k = 0; k < 3; k++) {
      const idx = index ? index.getX(t + k) : t + k
      v[k].fromBufferAttribute(pos, idx)
      if (matrix) v[k].applyMatrix4(matrix)
    }
    triangle(h, v[0], v[1], v[2])
  }
}
