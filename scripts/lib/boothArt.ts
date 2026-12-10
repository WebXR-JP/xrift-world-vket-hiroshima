/**
 * ブースの仮の絵のアトラス。セル 1 つが出展者 1 人分（左右の翼・つなぎ目・中央・看板）
 * 区画の位置はゲーム側と同じ定数（src/components/Booths/constants.ts）を使う
 */
import { ATLAS, ATLAS_ICON, ATLAS_REGIONS, ATLAS_VARIANTS, type AtlasRegion } from '../../src/components/Booths/constants.ts'
import { EXHIBITORS } from '../../src/exhibitors/data.ts'
import { type Image, blitCircle, blitContain, ensurePlaceholderExhibitors, readImage } from './exhibitors.ts'
import { Frame, NAVY, PALETTES, type Palette, TEXT_GREY, WHITE } from './motifs.ts'
import { type RGB, Raster, createRandom, hex, mix, sdCircle, sdRect } from './raster.ts'

/**
 * 絵を描くときの区画の大きさ（px）。描く関数の座標はこの大きさで書いてあるので、
 * いったんこの大きさで描いてから、アトラスの区画（ATLAS_REGIONS）へ縮めて写す
 */
const DRAW_SIZE = {
  left: [396, 380],
  joint: [45, 380],
  center: [152, 380],
  right: [396, 380],
  sign: [236, 100],
} as const satisfies Record<keyof typeof ATLAS_REGIONS, readonly [number, number]>

const PURPLE = hex('#3A3082')
const DOT = hex('#4A3F9C')
/** 壁の高さ（px）に対する上下の明るさ。上がやや明るく、床の近くが暗い。床との境目は細く暗く */
const verticalShade = (y: number, h: number) => (1.06 - 0.28 * (y / h)) * (y > h - 10 ? 0.62 + 0.38 * ((h - y) / 10) : 1)

/** 紫の地にドットのハーフトーン。ドットの大きさは斜めのむらで変える（VDP の壁の柄にならう） */
const halftone = (f: Frame, seed: number) =>
  f.fill((x, y) => {
    const gx = (f.ox + x) * 0.7071 + (f.oy + y) * 0.7071
    const gy = -(f.ox + x) * 0.7071 + (f.oy + y) * 0.7071
    const cell = 7
    const lx = ((gx % cell) + cell) % cell - cell / 2
    const ly = ((gy % cell) + cell) % cell - cell / 2
    const wave = 0.5 + 0.5 * Math.sin((x + seed * 37) * 0.012 + y * 0.008) * Math.cos(y * 0.011 - seed)
    const r = 0.6 + 2.2 * wave
    const a = Math.min(1, Math.max(0, r - Math.hypot(lx, ly) + 0.5))
    const c = mix(mix(PURPLE, hex('#2E2670'), 0.4 * (1 - wave)), DOT, a * 0.8)
    const k = verticalShade(y, f.h)
    return [c[0] * k, c[1] * k, c[2] * k] as RGB
  })

/** 壁の灯体が落とす光の円（上から下へ広がる、柔らかい楕円） */
const lightPool = (f: Frame, cx: number, cy: number, rx: number, ry: number, k = 0.38) => {
  for (let y = 0; y < f.h; y++) {
    for (let x = 0; x < f.w; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
      const a = Math.max(0, 1 - d) ** 1.6 * k
      if (a > 0) f.r.blend(f.ox + x, f.oy + y, hex('#9C8CE8'), a)
    }
  }
}

/** 灯体（壁の上端から 0.44m 下）の下に落ちる淡い光の溜まり */
const wingPools = (f: Frame) => {
  for (const k of [1, 3, 5]) lightPool(f, (f.w * k) / 6, f.h * 0.34, f.w * 0.14, f.h * 0.3, 0.22)
}

/** 左の翼: 出展者のポスター 1 枚。幅 2.2m × 高さ 1.7m の枠に収め（縦長は高さ、横長は幅いっぱい）、余白は壁の柄のまま */
const drawLeft = (f: Frame, v: number, poster: Image) => {
  halftone(f, v)
  wingPools(f)
  const pxPerM = f.w / 2.75
  const boxW = 2.2 * pxPerM
  const boxH = 1.7 * pxPerM
  const boxY = (f.h - boxH) * 0.36
  const [x, y, w, h] = blitContain(f.r, poster, f.ox + (f.w - boxW) / 2, f.oy + boxY, boxW, boxH)
  // 下に落ちる薄い影（先に描いた絵の外側だけ）と、細い白い縁
  for (let dy = 0; dy < 12; dy++) {
    const a = 0.32 * (1 - dy / 12)
    for (let dx = Math.floor(x - 2); dx < x + w + 4; dx++) f.r.blend(dx, Math.floor(y + h + 3 + dy), hex('#120E33'), a)
  }
  const border = (dx: number, dy: number, dw: number, dh: number) => f.r.paint(dx, dy, dx + dw, dy + dh, () => WHITE)
  border(x - 3, y - 3, w + 6, 3)
  border(x - 3, y + h, w + 6, 3)
  border(x - 3, y, 3, h)
  border(x + w, y, 3, h)
}

/** 右の翼: アイコン・出展名・紹介文 */
const drawRight = (f: Frame, p: Palette, v: number, rand: () => number, icon: Image) => {
  halftone(f, v + 3)
  wingPools(f)
  const cx = ATLAS_ICON.cx * f.w
  const cy = ATLAS_ICON.cy * f.h
  const r = ATLAS_ICON.r * f.w
  f.shape(sdCircle(cx, cy, r), WHITE)
  blitCircle(f.r, icon, f.ox + cx, f.oy + cy, r * 0.9)
  f.bar(156, 104, 200, 26, WHITE)
  f.bar(156, 142, 140, 11, p.a)
  for (let i = 0; i < 6; i++) f.bar(40, 208 + i * 18, 200 + rand() * 120, 8, TEXT_GREY)
}

/** 中央: 光の円の中に QR と URL */
const drawCenter = (f: Frame, p: Palette, v: number, rand: () => number) => {
  halftone(f, v + 7)
  lightPool(f, f.w / 2, f.h * 0.4, f.w * 0.6, f.h * 0.38, 0.5)
  const q = 96
  const x0 = (f.w - q) / 2
  const y0 = 110
  f.shape(sdRect(f.w / 2, y0 + q / 2, q / 2 + 6, q / 2 + 6, 8), WHITE)
  const n = 21
  const m = q / n
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const fi = i < 7 ? 3 : i >= n - 7 ? n - 4 : -99
      const fj = j < 7 ? 3 : j >= n - 7 ? n - 4 : -99
      const finder = fi > -99 && fj > -99 && !(i >= n - 7 && j >= n - 7)
      const d = Math.max(Math.abs(i - fi), Math.abs(j - fj))
      const on = finder ? d === 3 || d <= 1 : rand() < 0.48
      if (on) f.shape(sdRect(x0 + i * m + m / 2, y0 + j * m + m / 2, m / 2, m / 2), NAVY)
    }
  }
  f.shape(sdRect(f.w / 2, 240, 62, 11, 11), p.a)
  f.bar(f.w / 2 - 40, 236, 80, 7, WHITE)
  f.bar(f.w / 2 - 50, 268, 100, 7, TEXT_GREY)
}

/** 看板の側面: 白地に出展者のアイコンと名前 */
const drawSign = (f: Frame, p: Palette, icon: Image) => {
  f.fill(() => WHITE)
  blitCircle(f.r, icon, f.ox + 52, f.oy + f.h / 2, 36)
  f.bar(96, 32, 116, 20, NAVY)
  f.bar(96, 62, 80, 8, p.a)
}

/** src の全体を dst の区画へ、面積の平均で縮めて写す */
const shrinkInto = (src: Raster, dst: Raster, to: AtlasRegion, ox: number, oy: number) => {
  const sx = src.width / to.w
  const sy = src.height / to.h
  for (let y = 0; y < to.h; y++) {
    for (let x = 0; x < to.w; x++) {
      const x0 = Math.floor(x * sx)
      const y0 = Math.floor(y * sy)
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx))
      const y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy))
      const sum: RGB = [0, 0, 0]
      for (let j = y0; j < y1; j++) {
        for (let i = x0; i < x1; i++) {
          const c = src.get(i, j)
          sum[0] += c[0]
          sum[1] += c[1]
          sum[2] += c[2]
        }
      }
      const n = (x1 - x0) * (y1 - y0)
      dst.set(ox + to.x + x, oy + to.y + y, [sum[0] / n, sum[1] / n, sum[2] / n])
    }
  }
}

/** 区画 1 つ分を描く大きさで描き、アトラスのセルへ写す */
const drawRegion = (dst: Raster, cell: number, key: keyof typeof ATLAS_REGIONS, draw: (f: Frame) => void) => {
  const [w, h] = DRAW_SIZE[key]
  const tmp = new Raster(w, h)
  draw(new Frame(tmp, 0, 0, w, h))
  shrinkInto(tmp, dst, ATLAS_REGIONS[key], (cell % ATLAS.cols) * ATLAS.cellW, Math.floor(cell / ATLAS.cols) * ATLAS.cellH)
}

/** 出展者の画像（dir/posters・dir/icons）を読んで組む。1 セルが 1 出展者（src/exhibitors/data.ts の並び） */
export const drawBoothAtlas = (dir: string): Raster => {
  if (EXHIBITORS.length > ATLAS_VARIANTS) throw new Error(`アトラスのセル（${ATLAS_VARIANTS}）より出展者が多い`)
  ensurePlaceholderExhibitors(dir)
  const r = new Raster(ATLAS.size, ATLAS.size)
  r.paint(0, 0, ATLAS.size, ATLAS.size, () => PURPLE as RGB)
  EXHIBITORS.forEach((exhibitor, v) => {
    const p = PALETTES[(v * 3) % PALETTES.length]
    const rand = createRandom(1000 + v)
    const poster = readImage(`${dir}/${exhibitor.poster}`)
    const icon = readImage(`${dir}/${exhibitor.icon}`)
    drawRegion(r, v, 'left', (f) => drawLeft(f, v, poster))
    drawRegion(r, v, 'joint', (f) => halftone(f, v))
    drawRegion(r, v, 'center', (f) => drawCenter(f, p, v, rand))
    drawRegion(r, v, 'right', (f) => drawRight(f, p, v, rand, icon))
    drawRegion(r, v, 'sign', (f) => drawSign(f, p, icon))
  })
  return r
}
