import { describe, expect, it } from 'vitest'
import { clamp, createRandom, hash3, lerp, smoothstep } from '../random'

describe('createRandom', () => {
  it('同じ種なら同じ並び、0〜1 に収まる', () => {
    const a = createRandom(1)
    const b = createRandom(1)
    for (let i = 0; i < 100; i++) {
      const x = a()
      expect(x).toBe(b())
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })
})

describe('数値の小物', () => {
  it('hash3 は 0〜1', () => {
    for (let i = 0; i < 50; i++) {
      const h = hash3(i * 1.7, -i, i * 0.3)
      expect(h).toBeGreaterThanOrEqual(0)
      expect(h).toBeLessThan(1)
    }
  })
  it('lerp・clamp・smoothstep', () => {
    expect(lerp(2, 4, 0.5)).toBe(3)
    expect(clamp(5, 0, 1)).toBe(1)
    expect(smoothstep(0, 1, -1)).toBe(0)
    expect(smoothstep(0, 1, 2)).toBe(1)
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5)
  })
})
