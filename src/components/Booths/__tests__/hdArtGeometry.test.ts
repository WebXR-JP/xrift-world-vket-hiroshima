import { describe, expect, it } from 'vitest'
import { buildBackdropGeometry } from '../artGeometry'
import { buildClothGeometry } from '../cloth'
import { ATLAS, DESCRIPTION_BOARD, HD_CELL, HD_DESCRIPTION } from '../constants'
import { buildHdArtGeometry, hdArtKey } from '../hdArtGeometry'

const vertices = (g: { getAttribute: (n: string) => { count: number } }) => g.getAttribute('position').count

describe('大きい絵のブースのまとめたジオメトリ', () => {
  it('出展者のブースは、背景画像と布に紹介文のパネルの面（4 頂点）を足す', () => {
    const expected = vertices(buildBackdropGeometry()) + vertices(buildClothGeometry())
    expect(vertices(buildHdArtGeometry({ blank: false }))).toBe(expected + 4)
  })

  it('ブランクブースは背景画像と布だけ（紹介文のパネルは入らない）', () => {
    const expected = vertices(buildBackdropGeometry()) + vertices(buildClothGeometry())
    expect(vertices(buildHdArtGeometry({ blank: true }))).toBe(expected)
  })

  it('セルの UV は大きい絵の左のセル（1024 × 472）の中、パネルの UV は HD_DESCRIPTION の範囲', () => {
    const g = buildHdArtGeometry({ blank: false })
    const uv = g.getAttribute('uv')
    const cellMaxU = ATLAS.cellW / HD_CELL.width
    const cellMinV = 1 - ATLAS.cellH / HD_CELL.height
    const panelU0 = HD_DESCRIPTION.x / HD_CELL.width
    const panelU1 = (HD_DESCRIPTION.x + HD_DESCRIPTION.w) / HD_CELL.width
    const panelV1 = 1 - HD_DESCRIPTION.y / HD_CELL.height
    const panelV0 = 1 - (HD_DESCRIPTION.y + HD_DESCRIPTION.h) / HD_CELL.height
    for (let i = 0; i < uv.count - 4; i++) {
      expect(uv.getX(i)).toBeGreaterThanOrEqual(-1e-6)
      expect(uv.getX(i)).toBeLessThanOrEqual(cellMaxU + 1e-6)
      expect(uv.getY(i)).toBeGreaterThanOrEqual(cellMinV - 1e-6)
      expect(uv.getY(i)).toBeLessThanOrEqual(1 + 1e-6)
    }
    for (let i = uv.count - 4; i < uv.count; i++) {
      expect(uv.getX(i)).toBeGreaterThanOrEqual(panelU0 - 1e-6)
      expect(uv.getX(i)).toBeLessThanOrEqual(panelU1 + 1e-6)
      expect(uv.getY(i)).toBeGreaterThanOrEqual(panelV0 - 1e-6)
      expect(uv.getY(i)).toBeLessThanOrEqual(panelV1 + 1e-6)
    }
  })

  it('紹介文のパネルは、左の脇に浮く平らな面 1 枚（白の頂点カラー・30° 内向き）', () => {
    const g = buildHdArtGeometry({ blank: false })
    const pos = g.getAttribute('position')
    const color = g.getAttribute('color')
    const count = pos.count
    const panel = Array.from({ length: 4 }, (_, k) => ({
      x: pos.getX(count - 4 + k),
      y: pos.getY(count - 4 + k),
      z: pos.getZ(count - 4 + k),
      r: color.getX(count - 4 + k),
      g: color.getY(count - 4 + k),
      b: color.getZ(count - 4 + k),
    }))
    const centerX = panel.reduce((s, p) => s + p.x, 0) / 4
    const centerY = panel.reduce((s, p) => s + p.y, 0) / 4
    const centerZ = panel.reduce((s, p) => s + p.z, 0) / 4
    expect(centerX).toBeCloseTo(DESCRIPTION_BOARD.x, 6)
    expect(centerY).toBeCloseTo(DESCRIPTION_BOARD.centerY, 6)
    expect(centerZ).toBeCloseTo(DESCRIPTION_BOARD.z, 6)
    for (const p of panel) {
      expect(p.y).toBeGreaterThanOrEqual(DESCRIPTION_BOARD.centerY - DESCRIPTION_BOARD.height / 2 - 1e-6)
      expect(p.y).toBeLessThanOrEqual(DESCRIPTION_BOARD.centerY + DESCRIPTION_BOARD.height / 2 + 1e-6)
      expect(p.r).toBeCloseTo(1)
      expect(p.g).toBeCloseTo(1)
      expect(p.b).toBeCloseTo(1)
    }
    // 幅 1.1m の面が、中心を軸に Y 回転 30° 向く
    const dx = panel[1].x - panel[0].x
    const dz = panel[1].z - panel[0].z
    expect(Math.hypot(dx, dz)).toBeCloseTo(DESCRIPTION_BOARD.width, 6)
    expect(Math.atan2(-dz, dx)).toBeCloseTo(DESCRIPTION_BOARD.rotationY, 6)
  })

  it('頂点カラー（面の明暗）を引き継ぐ', () => {
    const g = buildHdArtGeometry({ blank: false })
    expect(g.getAttribute('color').count).toBe(vertices(g))
  })

  it('使い回しの鍵は、ブランクかどうかの 1 ビットで決まる', () => {
    expect(hdArtKey({ blank: false })).toBe('exhibit')
    expect(hdArtKey({ blank: true })).toBe('blank')
    expect(hdArtKey({ blank: false })).not.toBe(hdArtKey({ blank: true }))
  })
})
