/** 繰り返しても継ぎ目が出ない、なめらかなむら（size × size の画像の上で cells × cells の格子） */
import { createRandom } from './raster.ts'

export const tileNoise = (seed: number, cells: number, size: number) => {
  const rand = createRandom(seed)
  const grid = Array.from({ length: cells * cells }, () => rand())
  const at = (i: number, j: number) => grid[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)]
  return (x: number, y: number) => {
    const fx = (x / size) * cells
    const fy = (y / size) * cells
    const i = Math.floor(fx)
    const j = Math.floor(fy)
    const tx = fx - i
    const ty = fy - j
    const sx = tx * tx * (3 - 2 * tx)
    const sy = ty * ty * (3 - 2 * ty)
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * sx
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sx
    return a + (b - a) * sy
  }
}

/** いくつかの細かさのむらを重ねる（0〜1） */
export const fbm = (seed: number, size: number, octaves: number[]) => {
  const layers = octaves.map((cells, i) => tileNoise(seed + i * 17, cells, size))
  return (x: number, y: number) => {
    let sum = 0
    let weight = 0
    layers.forEach((f, i) => {
      const w = 1 / (i + 1)
      sum += f(x, y) * w
      weight += w
    })
    return sum / weight
  }
}
