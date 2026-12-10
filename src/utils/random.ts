/** 種から決まる乱数（mulberry32）。開くたびに木や岩の位置が変わらないようにする */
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

/** 座標から 0〜1 の値を決める（頂点カラーのむらに使う） */
export const hash3 = (x: number, y: number, z: number): number => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453
  return s - Math.floor(s)
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

export const clamp = (x: number, min: number, max: number): number => Math.min(max, Math.max(min, x))

export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
