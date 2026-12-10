/**
 * ブースの仮の絵の部品（色の組・描く窓・ポスターの絵柄・ロゴ）
 */
import { ATLAS, type AtlasRegion } from '../../src/components/Booths/constants.ts'
import { type RGB, Raster, type Sdf, hex, mix, scale, sdCircle, sdConvex, sdRect, sdRing, sdSegment, union } from './raster.ts'

export type Palette = { a: RGB; b: RGB; c: RGB }

export const PALETTES: Palette[] = [
  ['#FF7A59', '#FFD166', '#4ECDC4'],
  ['#7B61FF', '#4CC9F0', '#F72585'],
  ['#06D6A0', '#118AB2', '#FFD166'],
  ['#EF476F', '#FFC6D9', '#8338EC'],
  ['#3A86FF', '#8ECAE6', '#FB8500'],
  ['#FFB703', '#FB8500', '#219EBC'],
  ['#80ED99', '#38A3A5', '#22577A'],
  ['#F15BB5', '#FEE440', '#00BBF9'],
].map(([a, b, c]) => ({ a: hex(a), b: hex(b), c: hex(c) }))

export const NAVY = hex('#231D5C')
export const WHITE = hex('#F4F5F8')
export const TEXT_GREY = hex('#C4C6DA')

/** 区画の中の座標で描くための小さな窓 */
export class Frame {
  readonly r: Raster
  readonly ox: number
  readonly oy: number
  readonly w: number
  readonly h: number
  constructor(r: Raster, ox: number, oy: number, w: number, h: number) {
    this.r = r
    this.ox = ox
    this.oy = oy
    this.w = w
    this.h = h
  }
  fill(fn: (x: number, y: number) => RGB): void {
    this.r.paint(this.ox, this.oy, this.ox + this.w, this.oy + this.h, (x, y) => fn(x - this.ox, y - this.oy))
  }
  shape(sdf: Sdf, color: RGB, alpha = 1): void {
    const local: Sdf = (x, y) => sdf(x - this.ox, y - this.oy)
    this.r.shape([this.ox, this.oy, this.ox + this.w, this.oy + this.h], local, color, alpha)
  }
  bar(x: number, y: number, w: number, h: number, color: RGB): void {
    this.shape(sdRect(x + w / 2, y + h / 2, w / 2, h / 2, h / 2), color)
  }
}

export const frameOf = (r: Raster, cellX: number, cellY: number, region: AtlasRegion): Frame =>
  new Frame(r, cellX * ATLAS.cellW + region.x, cellY * ATLAS.cellH + region.y, region.w, region.h)

const mountains = (f: Frame, base: number, peaks: [number, number, number][], color: RGB) => {
  for (const [x, w, h] of peaks) f.shape(sdConvex([[x - w, base], [x, base - h], [x + w, base]]), color)
}

export const POSTERS: ((f: Frame, p: Palette, rand: () => number) => void)[] = [
  (f, p) => {
    f.fill((_, y) => mix(hex('#7CC6FF'), hex('#E8F7FF'), y / (f.h * 0.6)))
    f.shape(sdCircle(f.w * 0.78, 52, 24), mix(p.b, WHITE, 0.4))
    for (const [x, y, s] of [[70, 50, 18], [94, 44, 22], [116, 52, 16]]) f.shape(sdCircle(x, y, s), WHITE)
    mountains(f, 170, [[80, 90, 90], [190, 110, 70], [270, 80, 95]], mix(hex('#3FA34D'), p.c, 0.3))
    f.shape(sdRect(f.w / 2, 205, f.w / 2, 40), hex('#2C8ED8'))
    for (let i = 0; i < 4; i++) {
      const x = 110 + i * 28
      f.shape(sdRect(x, 160, 11, 12), WHITE)
      f.shape(sdConvex([[x - 14, 149], [x, 138], [x + 14, 149]]), hex('#E3773E'))
    }
  },
  (f, p) => {
    f.fill((_, y) => mix(p.a, p.b, y / f.h))
    f.shape(sdCircle(f.w / 2, f.h * 0.55, 62), mix(p.b, WHITE, 0.55))
    f.shape(sdRect(f.w / 2, f.h - 40, f.w / 2, 40), scale(p.c, 0.75))
    for (let i = 0; i < 5; i++) f.bar(40 + i * 18, f.h - 66 + i * 12, f.w - 80 - i * 36, 4, mix(p.b, WHITE, 0.5))
  },
  (f, p) => {
    f.fill(() => mix(p.c, WHITE, 0.75))
    f.shape(sdCircle(110, 120, 78), p.a)
    f.shape(sdRect(220, 110, 58, 58, 6), p.b)
    f.shape(sdConvex([[0, 230], [f.w, 120], [f.w, 160], [0, f.h]]), p.c)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) f.shape(sdCircle(30 + i * 16, 28 + j * 16, 4), NAVY)
  },
  (f, p) => {
    f.fill((x, y) => mix(mix(p.b, hex('#FFC1E3'), x / f.w), hex('#A7D8FF'), y / f.h))
    mountains(f, f.h, [[90, 120, 120], [230, 130, 150]], mix(WHITE, p.c, 0.25))
    for (const [x, y] of [[60, 40], [250, 56], [160, 30]]) {
      f.shape(union(sdSegment(x - 10, y, x + 10, y, 3), sdSegment(x, y - 10, x, y + 10, 3)), WHITE)
    }
  },
  (f, p, rand) => {
    f.fill((_, y) => mix(scale(p.a, 0.9), mix(p.b, WHITE, 0.5), y / f.h))
    let x = 6
    while (x < f.w - 10) {
      const w = 26 + rand() * 30
      const h = 70 + rand() * 120
      f.shape(sdRect(x + w / 2, f.h - h / 2, w / 2 - 2, h / 2), mix(NAVY, p.c, 0.25))
      for (let wy = f.h - h + 10; wy < f.h - 10; wy += 16) f.shape(sdRect(x + w / 2, wy, w / 2 - 9, 3), hex('#FFE08A'))
      x += w
    }
  },
  (f, p) => {
    f.fill(() => mix(p.b, WHITE, 0.35))
    f.shape(sdRect(f.w / 2, f.h - 22, f.w / 2, 22), p.c)
    f.shape(sdRect(f.w / 2, 172, 52, 48, 30), p.a)
    f.shape(sdCircle(f.w / 2, 96, 46), WHITE)
    for (const dx of [-16, 16]) f.shape(sdCircle(f.w / 2 + dx, 92, 6), NAVY)
    for (const dx of [-28, 28]) f.shape(sdCircle(f.w / 2 + dx, 110, 7), hex('#FF9EB5'), 0.8)
    for (const [x, y] of [[50, 50], [270, 70], [250, 30]]) f.shape(sdCircle(x, y, 7), p.a)
  },
]

export const LOGOS: ((f: Frame, cx: number, cy: number, s: number, color: RGB) => void)[] = [
  (f, cx, cy, s, color) => {
    const pts: [number, number][] = Array.from({ length: 6 }, (_, i) => {
      const a = Math.PI / 6 + (i * Math.PI) / 3
      return [cx + Math.cos(a) * s, cy + Math.sin(a) * s]
    })
    const w = s * 0.14
    const lines = pts.map(([x, y], i) => sdSegment(x, y, pts[(i + 1) % 6][0], pts[(i + 1) % 6][1], w))
    lines.push(sdSegment(cx, cy, pts[1][0], pts[1][1], w), sdSegment(cx, cy, pts[3][0], pts[3][1], w), sdSegment(cx, cy, pts[5][0], pts[5][1], w))
    f.shape(union(...lines), color)
  },
  (f, cx, cy, s, color) => {
    f.shape(sdConvex([[cx - s, cy + s * 0.6], [cx - s * 0.25, cy - s * 0.6], [cx + s * 0.5, cy + s * 0.6]]), color)
    f.shape(sdConvex([[cx - s * 0.1, cy + s * 0.6], [cx + s * 0.45, cy - s * 0.25], [cx + s, cy + s * 0.6]]), mix(color, WHITE, 0.45))
  },
  (f, cx, cy, s, color) => {
    f.shape(sdRing(cx, cy, s * 0.78, s * 0.22), color)
    f.shape(sdCircle(cx, cy, s * 0.3), color)
  },
  (f, cx, cy, s, color) => {
    f.shape(sdRect(cx, cy, s * 0.8, s * 0.8, s * 0.25), color)
    for (const dy of [-0.3, 0, 0.3]) f.shape(sdRect(cx, cy + dy * s, s * 0.45, s * 0.07, s * 0.07), WHITE)
  },
  (f, cx, cy, s, color) => {
    f.shape(sdConvex([[cx, cy - s], [cx + s, cy], [cx, cy + s], [cx - s, cy]]), color)
    f.shape(sdCircle(cx, cy, s * 0.32), WHITE)
  },
]
