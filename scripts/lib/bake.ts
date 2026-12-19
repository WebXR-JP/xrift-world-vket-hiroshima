/**
 * 焼き込みのライトマップ。会場の形から高さの地図を作り、
 *   R = 日向（太陽の向きへたどって、何かに遮られたら 0）
 *   G = 接地の暗がり（まわりの高いものが空を隠す割合）
 *   B = 岸からの距離（海の色と波打ち際に使う）
 * を 1 枚に焼く。見た目と同じ関数で形を作るので、ずれない
 */
import { Matrix4 } from 'three'
import { CAMERA_BOOTH, computeBoothLayout } from '../../src/components/Booths/layout.ts'
import { buildBoothStructureGeometry } from '../../src/components/Booths/geometry.ts'
import { buildQrStandGeometry } from '../../src/components/Booths/qrStandGeometry.ts'
import { STONE_VISUAL } from '../../src/components/Venue/constants.ts'
import { buildSceneryGeometries } from '../../src/components/Venue/scenery.ts'
import { buildStoneGeometries } from '../../src/components/Venue/stone.ts'
import { BOOTH_COUNTS, LIGHTMAP, SUN_POSITION, VENUE } from '../../src/constants.ts'
import { CELL, N, createHeightmap, rasterize } from './heightmap.ts'
import { Raster } from './raster.ts'

const buildHeights = (): Float32Array => {
  const h = createHeightmap()
  const stone = buildStoneGeometries(STONE_VISUAL)
  for (const g of [stone.top, stone.wall, ...Object.values(buildSceneryGeometries())]) rasterize(h, g)
  const booth = buildBoothStructureGeometry()
  for (const p of [...computeBoothLayout(BOOTH_COUNTS), CAMERA_BOOTH]) {
    rasterize(h, booth, new Matrix4().makeRotationY(p.rotationY).setPosition(...p.position))
  }
  // 広場のブースの QR の案内板（置き場所まで動かした形で作ってある）
  rasterize(h, buildQrStandGeometry())
  for (let k = 0; k < h.length; k++) if (h[k] < VENUE.seaLevel) h[k] = VENUE.seaLevel
  return h
}

const sunShadow = (h: Float32Array): Float32Array => {
  const out = new Float32Array(N * N).fill(1)
  const [sx, sy, sz] = SUN_POSITION
  const flat = Math.hypot(sx, sz)
  const dx = sx / flat
  const dz = sz / flat
  const rise = (sy / flat) * CELL * 1.5
  const maxSteps = Math.ceil(30 / (CELL * 1.5))
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const h0 = h[j * N + i]
      if (h0 <= VENUE.seaLevel + 0.01) continue
      for (let s = 1; s <= maxSteps; s++) {
        const x = Math.round(i + dx * 1.5 * s)
        const z = Math.round(j + dz * 1.5 * s)
        if (x < 0 || z < 0 || x >= N || z >= N) break
        if (h[z * N + x] > h0 + 0.06 + rise * s) {
          out[j * N + i] = 0
          break
        }
      }
    }
  }
  return out
}

const ambientOcclusion = (h: Float32Array): Float32Array => {
  const out = new Float32Array(N * N).fill(1)
  // 暗がりは壁際と物の足元だけに絞る（広い面まで暗くしない）
  const radii = [0.25, 0.6].map((m) => Math.max(1, Math.round(m / CELL)))
  const dirs = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)])
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const h0 = h[j * N + i]
      let occ = 0
      for (const [ux, uz] of dirs) {
        let best = 0
        for (const r of radii) {
          const x = Math.min(N - 1, Math.max(0, Math.round(i + ux * r)))
          const z = Math.min(N - 1, Math.max(0, Math.round(j + uz * r)))
          best = Math.max(best, Math.atan((h[z * N + x] - h0) / (r * CELL)) / (Math.PI / 2))
        }
        occ += best
      }
      out[j * N + i] = 1 - Math.min(1, Math.max(0, occ / dirs.length - 0.08) * 1.4)
    }
  }
  return out
}

/** 岸（陸と海の境）からの距離（m）。2 回の走査の近似 */
const shoreDistance = (h: Float32Array): Float32Array => {
  const d = new Float32Array(N * N)
  for (let k = 0; k < d.length; k++) d[k] = h[k] > VENUE.seaLevel + 0.05 ? 0 : 1e9
  const diag = Math.SQRT2
  const relax = (i: number, j: number, di: number, dj: number, w: number) => {
    const x = i + di
    const z = j + dj
    if (x < 0 || z < 0 || x >= N || z >= N) return
    const v = d[z * N + x] + w
    if (v < d[j * N + i]) d[j * N + i] = v
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { relax(i, j, -1, 0, 1); relax(i, j, 0, -1, 1); relax(i, j, -1, -1, diag); relax(i, j, 1, -1, diag) }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { relax(i, j, 1, 0, 1); relax(i, j, 0, 1, 1); relax(i, j, 1, 1, diag); relax(i, j, -1, 1, diag) }
  for (let k = 0; k < d.length; k++) d[k] = Math.min(1, (d[k] * CELL) / LIGHTMAP.shoreRange)
  return d
}

const blur = (src: Float32Array, radius: number): Float32Array => {
  const tmp = new Float32Array(N * N)
  const out = new Float32Array(N * N)
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      let s = 0
      let n = 0
      for (let k = -radius; k <= radius; k++) {
        const x = i + k
        if (x >= 0 && x < N) { s += src[j * N + x]; n++ }
      }
      tmp[j * N + i] = s / n
    }
  }
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      let s = 0
      let n = 0
      for (let k = -radius; k <= radius; k++) {
        const z = j + k
        if (z >= 0 && z < N) { s += tmp[z * N + i]; n++ }
      }
      out[j * N + i] = s / n
    }
  }
  return out
}

export const bakeLightmap = (): Raster => {
  const h = buildHeights()
  const sun = blur(sunShadow(h), 2)
  const ao = blur(ambientOcclusion(h), 1)
  const shore = shoreDistance(h)
  const r = new Raster(N, N)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) r.set(i, j, [sun[j * N + i], ao[j * N + i], shore[j * N + i]])
  return r
}
