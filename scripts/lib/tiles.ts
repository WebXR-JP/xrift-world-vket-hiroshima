/**
 * 石以外のタイルのテクスチャ（1024px・継ぎ目なしで繰り返す）。方向のある光や影は描かない
 *   wood-planks — 桟橋の板。実寸 2m 角。板は横向きで幅 20cm
 *   roof-tiles  — 屋根瓦。実寸 3m 角。半円筒の瓦が縦の列に並ぶ
 *   grass       — 丘の草地。実寸 8m 角。色のむらと小さな点
 *   plaster     — 漆喰の壁。実寸 4m 角。ごく淡いむら
 */
import { fbm, tileNoise } from './noise.ts'
import { type RGB, Raster, createRandom, hex, mix } from './raster.ts'
import { TILE_PX } from './stone.ts'

const scale = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

export const drawWoodPlanks = (): Raster => {
  const r = new Raster(TILE_PX, TILE_PX)
  const rand = createRandom(31)
  const plank = TILE_PX / 10
  const base = hex('#C99B62')
  const tones = Array.from({ length: 10 }, () => 0.86 + rand() * 0.2)
  const joints = Array.from({ length: 10 }, () => [Math.floor(rand() * TILE_PX), Math.floor(rand() * TILE_PX)])
  const grain = tileNoise(32, 64, TILE_PX)
  r.paint(0, 0, TILE_PX, TILE_PX, (px, py) => {
    const row = Math.min(9, Math.floor(py / plank))
    const ly = py - row * plank
    if (ly < 4) return hex('#5C4128')
    const [j0, j1] = joints[row]
    if (Math.abs(px - j0) < 2 || Math.abs(px - j1) < 2) return hex('#7A5737')
    const streak = 0.5 + 0.5 * Math.sin(py * 0.9 + grain(px * 0.25, py) * 8 + row)
    return scale(base, tones[row] * (0.95 + streak * 0.07))
  })
  return r
}

export const drawRoofTiles = (): Raster => {
  const r = new Raster(TILE_PX, TILE_PX)
  const rand = createRandom(41)
  const cols = 12
  const w = TILE_PX / cols
  const course = 128
  const base = hex('#E8833A')
  const tint = Array.from({ length: cols * 8 }, () => mix(base, rand() < 0.5 ? hex('#D9623A') : hex('#F0A04A'), rand() * 0.5))
  r.paint(0, 0, TILE_PX, TILE_PX, (px, py) => {
    const col = Math.floor(px / w)
    const lx = (px - col * w) / w
    const shift = col % 2 === 0 ? 0 : course / 2
    const yy = (py + shift) % TILE_PX
    const k = Math.floor(yy / course)
    const ly = (yy % course) / course
    // 半円筒の丸み（列の真ん中が明るい）と、重なりの縁のごく浅い陰
    const round = 0.82 + 0.2 * Math.sin(Math.PI * lx)
    const lap = ly > 0.9 ? 0.88 : 1
    return scale(tint[(col * 8 + k) % tint.length], round * lap)
  })
  return r
}

export const drawGrass = (): Raster => {
  const r = new Raster(TILE_PX, TILE_PX)
  const patch = fbm(51, TILE_PX, [4, 12, 40, 160])
  const dots = createRandom(52)
  const mid = hex('#5FA347')
  r.paint(0, 0, TILE_PX, TILE_PX, (px, py) => {
    const n = patch(px, py)
    const c = n < 0.5 ? mix(hex('#3F8A3A'), mid, n * 2) : mix(mid, hex('#8DC25A'), (n - 0.5) * 2)
    return scale(c, 0.96 + dots() * 0.06)
  })
  // まばらな小さな花と葉の点
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(dots() * TILE_PX)
    const y = Math.floor(dots() * TILE_PX)
    const color = dots() < 0.15 ? (dots() < 0.5 ? hex('#FFF6D8') : hex('#FFD95A')) : hex('#A9D46A')
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) r.set((x + dx) % TILE_PX, (y + dy) % TILE_PX, color)
  }
  return r
}

export const drawPlaster = (): Raster => {
  const r = new Raster(TILE_PX, TILE_PX)
  const n = fbm(61, TILE_PX, [5, 20, 80])
  const base = hex('#F6F2E9')
  r.paint(0, 0, TILE_PX, TILE_PX, (px, py) => scale(base, 0.97 + n(px, py) * 0.05))
  return r
}

/** 空の仮の絵（素材が無いとき）。下端が水平線の淡い水色、上端が真上の青 */
export const drawSkyFallback = (): Raster => {
  const r = new Raster(1536, 1024)
  r.paint(0, 0, 1536, 1024, (_, py) => mix(hex('#3F8FE0'), hex('#BFE3F7'), (py / 1024) ** 1.6))
  return r
}

/** 海のゆらぎの仮の絵（素材が無いとき）。黒地に白い細い網目 */
export const drawCausticsFallback = (): Raster => {
  const r = new Raster(TILE_PX, TILE_PX)
  const n = fbm(71, TILE_PX, [6, 12])
  r.paint(0, 0, TILE_PX, TILE_PX, (px, py) => {
    const v = Math.abs(n(px, py) - 0.5) * 2
    const line = Math.max(0, 1 - v * 9)
    return [line, line, line]
  })
  return r
}
