import { describe, expect, it } from 'vitest'
import { BOOTH } from '../constants'
import { boothCorners, boothFloor, boothWalls, foldDistances, insetWallLine, unfoldedLength, wallFrame } from '../shape'

describe('ブースの形（VDP のプレビューの 0.8 倍の屏風）', () => {
  it('壁の高さ 2.64m・全幅 約 5.5m・奥行き 約 4.1m', () => {
    const { halfWidth, depth } = boothCorners()
    expect(BOOTH.height).toBeCloseTo(2.64)
    expect(halfWidth * 2).toBeCloseTo(5.5, 0)
    expect(depth).toBeCloseTo(4.1, 0)
  })

  it('壁は 5 面で、翼が広く中央が狭い', () => {
    const lengths = boothWalls().map((w) => wallFrame(w).length)
    expect(lengths).toHaveLength(5)
    expect(lengths[0]).toBeGreaterThan(lengths[2] * 2)
    expect(lengths[0]).toBeCloseTo(lengths[4])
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

  it('広げた壁の長さは 約 7.19m で、折れ目までの距離は面の長さの和', () => {
    expect(unfoldedLength()).toBeCloseTo(7.19, 2)
    const s = foldDistances()
    expect(s).toHaveLength(6)
    expect(s[5]).toBeCloseTo(unfoldedLength())
  })

  it('内側へずらした折れ線は、どの面からも同じ距離だけ離れる（折れ目で継ぎ目が出ない）', () => {
    const d = 0.05
    const line = insetWallLine(d)
    boothWalls().forEach((w, i) => {
      const dx = w.b[0] - w.a[0]
      const dz = w.b[1] - w.a[1]
      const len = Math.hypot(dx, dz)
      for (const p of [line[i], line[i + 1]]) {
        // 面の直線からの符号付きの距離（内側が正）
        const dist = (-(p[0] - w.a[0]) * dz + (p[1] - w.a[1]) * dx) / len
        expect(dist).toBeCloseTo(d)
      }
    })
  })
})
