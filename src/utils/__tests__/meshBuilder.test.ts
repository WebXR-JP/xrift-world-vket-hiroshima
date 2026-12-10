import { Color } from 'three'
import { describe, expect, it } from 'vitest'
import { MeshBuilder, faceNormal, placeY } from '../meshBuilder'

const white = new Color(1, 1, 1)

describe('MeshBuilder', () => {
  it('addQuad は 4 頂点・2 三角形で、反時計回りの面の法線を持つ', () => {
    const b = new MeshBuilder()
    b.addQuad([0, 0, 0], [1, 0, 0], [1, 0, -1], [0, 0, -1], white)
    expect(b.vertexCount).toBe(4)
    expect(b.triangleCount).toBe(2)
    expect(b.normals[1]).toBeCloseTo(1)
  })

  it('addGrid は (nu+1)(nv+1) 頂点と 2·nu·nv 三角形を作る', () => {
    const b = new MeshBuilder()
    b.addGrid(4, 2, (u, v) => ({ p: [u, 0, -v], uv: [u, v] }), white)
    expect(b.vertexCount).toBe(15)
    expect(b.triangleCount).toBe(16)
    // u が x、v が -z の向きなら法線は上
    expect(b.normals[1]).toBeCloseTo(1)
  })

  it('addGrid の flip で法線が反転する', () => {
    const b = new MeshBuilder()
    b.addGrid(1, 1, (u, v) => ({ p: [u, 0, -v], uv: [u, v] }), white, true)
    expect(b.normals[1]).toBeCloseTo(-1)
  })

  it('addBox は 6 面・12 三角形で、外向きの法線を持つ', () => {
    const b = new MeshBuilder()
    b.addBox(placeY(0, 0, 0), [2, 2, 2], white)
    expect(b.triangleCount).toBe(12)
    for (let i = 0; i < b.vertexCount; i++) {
      const p = b.positions.slice(i * 3, i * 3 + 3)
      const n = b.normals.slice(i * 3, i * 3 + 3)
      expect(p[0] * n[0] + p[1] * n[1] + p[2] * n[2]).toBeGreaterThan(0)
    }
  })

  it('toGeometry は位置・法線・UV・色・index を持つ', () => {
    const b = new MeshBuilder()
    b.addTriangle([0, 0, 0], [1, 0, 0], [0, 1, 0], white)
    const g = b.toGeometry()
    for (const name of ['position', 'normal', 'uv', 'color']) expect(g.getAttribute(name)).toBeDefined()
    expect(g.getIndex()?.count).toBe(3)
  })
})

describe('faceNormal', () => {
  it('潰れた三角形は上向きを返す', () => {
    expect(faceNormal([0, 0, 0], [1, 0, 0], [2, 0, 0])).toEqual([0, 1, 0])
  })
})
