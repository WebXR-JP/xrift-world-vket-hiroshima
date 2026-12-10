import { describe, expect, it } from 'vitest'
import { transformY } from '../colliderBox'

describe('transformY', () => {
  it('回転 0 は平行移動だけ', () => {
    expect(transformY([1, 2, 3], [10, 0, 0], 0)).toEqual([11, 2, 3])
  })
  it('three の Y 回転と同じ向き（+90° で +Z が +X へ）', () => {
    const [x, , z] = transformY([0, 0, 1], [0, 0, 0], Math.PI / 2)
    expect(x).toBeCloseTo(1)
    expect(z).toBeCloseTo(0)
  })
})
