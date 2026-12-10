import { describe, expect, it } from 'vitest'
import { BOOTH } from '../constants'
import { boothCorners, boothFloor, boothWalls, roundedSquare, wallFrame } from '../shape'

describe('ブースの形（VDP のプレビューの 0.8 倍）', () => {
  it('壁の高さ 2.64m・全幅 約 5.5m・奥行き 約 4.1m', () => {
    const { halfWidth, depth } = boothCorners()
    expect(BOOTH.height).toBeCloseTo(2.64)
    expect(halfWidth * 2).toBeCloseTo(5.5, 0)
    expect(depth).toBeCloseTo(4.1, 0)
  })

  it('壁は 5 面で、翼が広く中央が狭い', () => {
    const walls = boothWalls().map((w) => ({ region: w.region, length: wallFrame(w).length }))
    expect(walls.map((w) => w.region)).toEqual(['left', 'joint', 'center', 'joint', 'right'])
    expect(walls[0].length).toBeGreaterThan(walls[2].length * 2)
    expect(walls[0].length).toBeCloseTo(walls[4].length)
  })

  it('壁の表は内側（床の中心の側）を向く', () => {
    for (const w of boothWalls()) {
      const { center, rotationY } = wallFrame(w)
      const nx = Math.sin(rotationY)
      const nz = Math.cos(rotationY)
      expect(-center[0] * nx + -center[1] * nz).toBeGreaterThan(0)
    }
  })

  it('床は前後・左右に対称', () => {
    const floor = boothFloor()
    for (const [x, z] of floor) {
      expect(floor.some(([x2, z2]) => Math.abs(x2 + x) < 1e-9 && Math.abs(z2 - z) < 1e-9)).toBe(true)
      expect(floor.some(([x2, z2]) => Math.abs(x2 - x) < 1e-9 && Math.abs(z2 + z) < 1e-9)).toBe(true)
    }
  })

  it('角の丸い正方形は大きさの内側に収まる', () => {
    for (const [x, z] of roundedSquare(2, 0.3)) {
      expect(Math.abs(x)).toBeLessThanOrEqual(1 + 1e-9)
      expect(Math.abs(z)).toBeLessThanOrEqual(1 + 1e-9)
    }
  })
})
