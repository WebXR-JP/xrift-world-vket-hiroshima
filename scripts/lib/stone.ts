/**
 * 石のテクスチャ（1024px・継ぎ目なしで繰り返す）。方向のある光や影は描かず、石ごとの色と浅い目地の陰だけ
 *   paving  — 上を向いた面の敷石。実寸 3m 角。長方形の切り石の馬目地
 *   masonry — 壁の石積み。実寸 3m 角。高さの違う段に長さの違う石を積む
 */
import { fbm } from './noise.ts'
import { type RGB, Raster, createRandom, hex, mix } from './raster.ts'

export const TILE_PX = 1024

type Stone = { x: number; y: number; w: number; h: number; tone: RGB }
type Style = { gap: number; radius: number; edge: number; edgeShade: number; joint: RGB }

/** 段ごとに、長さのばらついた石を横に並べる（右端で左端へつながる） */
const layStones = (rows: number[], minLen: number, maxLen: number, seed: number, palette: RGB[], spread: number): Stone[] => {
  const rand = createRandom(seed)
  const stones: Stone[] = []
  let y = 0
  for (const h of rows) {
    const offset = Math.floor(rand() * maxLen)
    let x = 0
    while (x < TILE_PX) {
      let w = Math.round(minLen + rand() * (maxLen - minLen))
      if (TILE_PX - x - w < minLen * 0.7) w = TILE_PX - x
      const base = palette[Math.floor(rand() * palette.length)]
      const v = 1 - spread / 2 + rand() * spread
      stones.push({ x: (x + offset) % TILE_PX, y, w, h, tone: base.map((c) => c * v) as RGB })
      x += w
    }
    y += h
  }
  return stones
}

const draw = (stones: Stone[], style: Style, seed: number): Raster => {
  const r = new Raster(TILE_PX, TILE_PX)
  const mottle = fbm(seed, TILE_PX, [6, 24, 96])
  const grain = createRandom(seed + 2)
  const owner = new Int32Array(TILE_PX * TILE_PX)
  stones.forEach((s, i) => {
    for (let y = s.y; y < s.y + s.h; y++) for (let x = 0; x < s.w; x++) owner[y * TILE_PX + ((s.x + x) % TILE_PX)] = i
  })
  r.paint(0, 0, TILE_PX, TILE_PX, (px, py) => {
    const x = Math.floor(px)
    const y = Math.floor(py)
    const s = stones[owner[y * TILE_PX + x]]
    const lx = (x - s.x + TILE_PX) % TILE_PX
    const ly = y - s.y
    const qx = Math.abs(lx + 0.5 - s.w / 2) - (s.w / 2 - style.gap / 2) + style.radius
    const qy = Math.abs(ly + 0.5 - s.h / 2) - (s.h / 2 - style.gap / 2) + style.radius
    const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - style.radius
    const n = 0.97 + mottle(x, y) * 0.05 + (grain() - 0.5) * 0.012
    if (sd > 0) return style.joint.map((c) => c * n) as RGB
    // 目地の際だけ浅く沈める（向きのある影にはしない）
    const k = 1 - style.edgeShade * Math.max(0, 1 - -sd / style.edge) ** 2
    return s.tone.map((c) => Math.min(1, c * n * k)) as RGB
  })
  return r
}

/** 敷石: 日向で白に近いクリーム（#F3EEE3）。石ごとの差と目地は控えめ */
export const drawPaving = (): Raster => {
  const cream = hex('#F3EEE3')
  const palette = [cream, cream, cream, hex('#EFE7D9'), hex('#EDEBE5'), mix(cream, hex('#F3E1DA'), 0.5)]
  return draw(layStones([148, 140, 152, 144, 148, 144, 148], 136, 205, 42, palette, 0.03), { gap: 5, radius: 10, edge: 10, edgeShade: 0.05, joint: hex('#DDD5C6') }, 5)
}

/** 石積み: 明るいクリーム（#E9E0CF）の大きめの切り石（高さ 約 37cm・幅 60〜90cm）。レンガに見えないよう差は控えめ */
export const drawMasonry = (): Raster => {
  const base = hex('#E9E0CF')
  const palette = [base, hex('#ECE4D5'), hex('#E4DAC7'), hex('#EEE7DA'), hex('#E2D8C5')]
  return draw(layStones([124, 132, 126, 130, 128, 124, 132, 128], 205, 307, 77, palette, 0.04), { gap: 7, radius: 14, edge: 14, edgeShade: 0.07, joint: hex('#D3C8B4') }, 9)
}
