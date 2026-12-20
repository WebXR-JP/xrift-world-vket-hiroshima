import { describe, expect, it } from 'vitest'
import { BOOTH, SCREEN } from '../constants'
import { SCREEN_FLOAT, containSize, screenPlacement } from '../screen'
import { boothWalls, wallFrame } from '../shape'

describe('右の翼の紹介動画の画面', () => {
  it('大きさ・高さ・縁は SCREEN と同じで、向きは右の翼の壁と同じ', () => {
    const p = screenPlacement()
    expect(p.width).toBe(SCREEN.width)
    expect(p.height).toBe(SCREEN.height)
    expect(p.bezel).toBe(SCREEN.bezel)
    expect(p.position[1]).toBe(SCREEN.centerY)
    expect(p.rotationY).toBeCloseTo(wallFrame(boothWalls()[4]).rotationY, 6)
  })

  it('右の翼の中央の壁面より、ブースの内側へ少し浮かせる', () => {
    const wing = boothWalls()[4]
    const frame = wallFrame(wing)
    const p = screenPlacement()
    const dx = wing.b[0] - wing.a[0]
    const dz = wing.b[1] - wing.a[1]
    const len = Math.hypot(dx, dz)
    const along = (p.position[0] - frame.center[0]) * (dx / len) + (p.position[2] - frame.center[1]) * (dz / len)
    const inward = (p.position[0] - frame.center[0]) * (-dz / len) + (p.position[2] - frame.center[1]) * (dx / len)
    expect(along).toBeCloseTo(0, 6)
    expect(inward).toBeCloseTo(BOOTH.thickness / 2 + SCREEN_FLOAT, 6)
    expect(inward).toBeGreaterThan(BOOTH.thickness / 2 + 0.003)
  })

  it('画面の表はブースの内側を向く（ローカル +Z が内向きの法線と同じ）', () => {
    const p = screenPlacement()
    const wing = boothWalls()[4]
    const dx = wing.b[0] - wing.a[0]
    const dz = wing.b[1] - wing.a[1]
    const len = Math.hypot(dx, dz)
    const nx = -dz / len
    const nz = dx / len
    expect(Math.sin(p.rotationY)).toBeCloseTo(nx, 6)
    expect(Math.cos(p.rotationY)).toBeCloseTo(nz, 6)
  })
})

describe('containSize', () => {
  it('16:9 は画面いっぱい、縦長は高さに合わせ、横長は幅に合わせる', () => {
    expect(containSize(1920, 1080, SCREEN.width, SCREEN.height)).toEqual({ width: SCREEN.width, height: SCREEN.height })
    const portrait = containSize(1080, 1920, SCREEN.width, SCREEN.height)
    expect(portrait.height).toBeCloseTo(SCREEN.height, 6)
    expect(portrait.width).toBeCloseTo((1080 / 1920) * SCREEN.height, 6)
    const wide = containSize(2560, 1080, SCREEN.width, SCREEN.height)
    expect(wide.width).toBeCloseTo(SCREEN.width, 6)
    expect(wide.height).toBeCloseTo((1080 / 2560) * SCREEN.width, 6)
  })

  it('大きさが読めていないときは画面いっぱい', () => {
    expect(containSize(0, 0, SCREEN.width, SCREEN.height)).toEqual({ width: SCREEN.width, height: SCREEN.height })
  })
})
