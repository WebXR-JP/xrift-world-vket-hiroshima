/**
 * 出展者の画像（ポスターとアイコン）。public/exhibitors/ にあればそれを読み、無ければ仮の絵を作って置く
 *   posters/poster-01.png 〜（縦長 1024×1536 と横長 1536×1024 が混ざる）
 *   icons/icon-01.png 〜（512 角）
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { PNG } from 'pngjs'
import { LOGOS, PALETTES, POSTERS, WHITE, frameOf } from './motifs.ts'
import { type RGB, Raster, createRandom, mix } from './raster.ts'
import { EXHIBITORS } from '../../src/exhibitors/data.ts'

export type Image = { width: number; height: number; at: (x: number, y: number) => RGB }

export const EXHIBITOR_COUNT = EXHIBITORS.length

const pad = (i: number) => String(i + 1).padStart(2, '0')
export const posterPath = (dir: string, i: number) => `${dir}/posters/poster-${pad(i)}.png`
export const iconPath = (dir: string, i: number) => `${dir}/icons/icon-${pad(i)}.png`

export const readImage = (path: string): Image => {
  const png = PNG.sync.read(readFileSync(path))
  return {
    width: png.width,
    height: png.height,
    at: (x, y) => {
      const xi = Math.min(png.width - 1, Math.max(0, Math.floor(x)))
      const yi = Math.min(png.height - 1, Math.max(0, Math.floor(y)))
      const i = (yi * png.width + xi) * 4
      const a = png.data[i + 3] / 255
      // 透過は白の上に重ねたものとして読む
      return [0, 1, 2].map((k) => (png.data[i + k] / 255) * a + (1 - a)) as RGB
    },
  }
}

const save = (path: string, r: Raster) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, r.toPng())
}

/** 小さく描いた絵柄を、指定の大きさへ引き伸ばす（仮の絵なので素朴な最近傍でよい） */
const upscale = (src: Raster, w: number, h: number): Raster => {
  const out = new Raster(w, h)
  const s = Math.max(w / src.width, h / src.height)
  const ox = (src.width - w / s) / 2
  const oy = (src.height - h / s) / 2
  out.paint(0, 0, w, h, (x, y) => src.get(Math.min(src.width - 1, Math.floor(ox + x / s)), Math.min(src.height - 1, Math.floor(oy + y / s))))
  return out
}

/** 仮のポスターとアイコンを、無いものだけ作る */
export const ensurePlaceholderExhibitors = (dir: string): void => {
  for (let i = 0; i < EXHIBITOR_COUNT; i++) {
    const p = PALETTES[(i * 3) % PALETTES.length]
    if (!existsSync(posterPath(dir, i))) {
      const portrait = i % 2 === 0
      // 絵柄は横長で描き、縦長のポスターは中央を切り出す
      const small = new Raster(320, 242)
      POSTERS[i % POSTERS.length](frameOf(small, 0, 0, { x: 0, y: 0, w: small.width, h: small.height }), p, createRandom(500 + i))
      save(posterPath(dir, i), upscale(small, portrait ? 1024 : 1536, portrait ? 1536 : 1024))
    }
    if (!existsSync(iconPath(dir, i))) {
      const icon = new Raster(256, 256)
      icon.paint(0, 0, 256, 256, () => mix(p.b, WHITE, 0.25))
      LOGOS[i % LOGOS.length](frameOf(icon, 0, 0, { x: 0, y: 0, w: 256, h: 256 }), 128, 128, 70, mix(p.a, [0, 0, 0], 0.15))
      save(iconPath(dir, i), upscale(icon, 512, 512))
    }
  }
}

/** 画像を枠に収めて描く（はみ出さないよう縮め、余白は描かない） */
export const blitContain = (r: Raster, img: Image, x: number, y: number, w: number, h: number): [number, number, number, number] => {
  const s = Math.min(w / img.width, h / img.height)
  const dw = img.width * s
  const dh = img.height * s
  const dx = x + (w - dw) / 2
  const dy = y + (h - dh) / 2
  for (let py = Math.floor(dy); py < dy + dh; py++) {
    for (let px = Math.floor(dx); px < dx + dw; px++) r.set(px, py, img.at((px - dx + 0.5) / s, (py - dy + 0.5) / s))
  }
  return [dx, dy, dw, dh]
}

/** 画像を丸く切り抜いて描く（アイコン） */
export const blitCircle = (r: Raster, img: Image, cx: number, cy: number, radius: number): void => {
  const s = (radius * 2) / Math.min(img.width, img.height)
  for (let py = Math.floor(cy - radius); py < cy + radius; py++) {
    for (let px = Math.floor(cx - radius); px < cx + radius; px++) {
      const d = Math.hypot(px + 0.5 - cx, py + 0.5 - cy)
      if (d > radius) continue
      const c = img.at(img.width / 2 + (px + 0.5 - cx) / s, img.height / 2 + (py + 0.5 - cy) / s)
      r.blend(px, py, c, Math.min(1, radius - d))
    }
  }
}

