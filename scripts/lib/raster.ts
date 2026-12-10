/**
 * テクスチャを作るための小さな描画ライブラリ（依存なし）
 * 形は符号付き距離（SDF）で描き、縁を 1px でなめらかにする
 */
import { deflateSync } from 'node:zlib'

export type RGB = [number, number, number]
export type Sdf = (x: number, y: number) => number

export const hex = (h: string): RGB => {
  const n = Number.parseInt(h.replace('#', ''), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

export const scale = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

export class Raster {
  readonly data: Float32Array
  readonly width: number
  readonly height: number
  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.data = new Float32Array(width * height * 3)
  }

  get(x: number, y: number): RGB {
    const i = (y * this.width + x) * 3
    return [this.data[i], this.data[i + 1], this.data[i + 2]]
  }

  set(x: number, y: number, c: RGB): void {
    const i = (y * this.width + x) * 3
    this.data[i] = c[0]
    this.data[i + 1] = c[1]
    this.data[i + 2] = c[2]
  }

  blend(x: number, y: number, c: RGB, a: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || a <= 0) return
    const i = (y * this.width + x) * 3
    const k = Math.min(1, a)
    this.data[i] += (c[0] - this.data[i]) * k
    this.data[i + 1] += (c[1] - this.data[i + 1]) * k
    this.data[i + 2] += (c[2] - this.data[i + 2]) * k
  }

  /** 範囲 [x0,x1)×[y0,y1) を関数で塗る */
  paint(x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number) => RGB): void {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.height, Math.ceil(y1)); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(this.width, Math.ceil(x1)); x++) {
        this.set(x, y, fn(x + 0.5, y + 0.5))
      }
    }
  }

  /** SDF の形を塗る。bounds は描く範囲（px） */
  shape(bounds: [number, number, number, number], sdf: Sdf, color: RGB | ((x: number, y: number) => RGB), alpha = 1): void {
    const [x0, y0, x1, y1] = bounds
    for (let y = Math.max(0, Math.floor(y0) - 1); y < Math.min(this.height, Math.ceil(y1) + 1); y++) {
      for (let x = Math.max(0, Math.floor(x0) - 1); x < Math.min(this.width, Math.ceil(x1) + 1); x++) {
        const px = x + 0.5
        const py = y + 0.5
        const a = Math.min(1, Math.max(0, 0.5 - sdf(px, py)))
        if (a <= 0) continue
        this.blend(x, y, typeof color === 'function' ? color(px, py) : color, a * alpha)
      }
    }
  }

  toPng(): Buffer {
    const raw = Buffer.alloc((this.width * 3 + 1) * this.height)
    for (let y = 0; y < this.height; y++) {
      const row = y * (this.width * 3 + 1)
      raw[row] = 0
      for (let x = 0; x < this.width * 3; x++) {
        raw[row + 1 + x] = Math.round(Math.min(1, Math.max(0, this.data[y * this.width * 3 + x])) * 255)
      }
    }
    const header = Buffer.alloc(13)
    header.writeUInt32BE(this.width, 0)
    header.writeUInt32BE(this.height, 4)
    header[8] = 8
    header[9] = 2
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ])
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

const crc32 = (buf: Buffer): number => {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

const chunk = (type: string, data: Buffer): Buffer => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

// ---- SDF ----

export const sdRect =
  (cx: number, cy: number, hw: number, hh: number, r = 0): Sdf =>
  (x, y) => {
    const qx = Math.abs(x - cx) - hw + r
    const qy = Math.abs(y - cy) - hh + r
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
  }

export const sdCircle =
  (cx: number, cy: number, r: number): Sdf =>
  (x, y) =>
    Math.hypot(x - cx, y - cy) - r

export const sdRing =
  (cx: number, cy: number, r: number, w: number): Sdf =>
  (x, y) =>
    Math.abs(Math.hypot(x - cx, y - cy) - r) - w / 2

export const sdSegment =
  (ax: number, ay: number, bx: number, by: number, w: number): Sdf =>
  (x, y) => {
    const px = x - ax
    const py = y - ay
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)))
    return Math.hypot(px - dx * t, py - dy * t) - w / 2
  }

/** 凸多角形（頂点の向きは問わない） */
export const sdConvex = (pts: [number, number][]): Sdf => {
  const n = pts.length
  const area = pts.reduce((s, [x, y], i) => s + x * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * y, 0)
  const sign = area > 0 ? 1 : -1
  const edges = pts.map(([x0, y0], i) => {
    const [x1, y1] = pts[(i + 1) % n]
    const len = Math.hypot(x1 - x0, y1 - y0)
    return { x0, y0, nx: ((y1 - y0) / len) * sign, ny: (-(x1 - x0) / len) * sign }
  })
  return (x, y) => Math.max(...edges.map((e) => (x - e.x0) * e.nx + (y - e.y0) * e.ny))
}

export const union =
  (...fs: Sdf[]): Sdf =>
  (x, y) =>
    Math.min(...fs.map((f) => f(x, y)))

export const createRandom = (seed: number): (() => number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
