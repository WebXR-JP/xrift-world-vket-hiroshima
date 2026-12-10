import { describe, expect, it } from 'vitest'
import { buildCloudGeometry } from '../clouds'

describe('buildCloudGeometry', () => {
  it('雲は空の球（半径 800）の内側で、地平線より上', () => {
    const g = buildCloudGeometry()
    g.computeBoundingBox()
    const pos = g.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      expect(Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i))).toBeLessThan(800)
      expect(pos.getY(i)).toBeGreaterThan(0)
    }
  })
})
