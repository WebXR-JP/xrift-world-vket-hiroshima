import { describe, expect, it } from 'vitest'
import { BOOTH } from '../constants'
import { MODEL_PLACEMENT_BOX, fitModelToPlacement, modelPlacementBase } from '../model'
import { clothFrame, tableArea } from '../table'

describe('3D オブジェクトの置き場所', () => {
  it('机の上は布の上の面の中央、左右の脇は床の上の面', () => {
    const a = tableArea()
    const table = modelPlacementBase('table')
    expect(table.x).toBe(0)
    expect(table.y).toBeCloseTo(clothFrame().top + 0.002, 6)
    expect(table.z).toBeCloseTo((a.z0 + a.z1) / 2, 6)
    expect(modelPlacementBase('left')).toEqual({ x: -1.72, y: BOOTH.floorThickness, z: 0.1 })
    expect(modelPlacementBase('right')).toEqual({ x: 1.72, y: BOOTH.floorThickness, z: 0.1 })
  })

  it('枠の大きさは机の上 0.8 × 0.35 × 0.7、左右の脇 0.9 × 0.8 × 1.2', () => {
    expect(MODEL_PLACEMENT_BOX.table).toEqual({ width: 0.8, depth: 0.35, height: 0.7 })
    expect(MODEL_PLACEMENT_BOX.left).toEqual({ width: 0.9, depth: 0.8, height: 1.2 })
    expect(MODEL_PLACEMENT_BOX.right).toEqual({ width: 0.9, depth: 0.8, height: 1.2 })
  })
})

describe('fitModelToPlacement', () => {
  it('縦横比を保って枠に収め、底面を接地し、横の中心をそろえる', () => {
    const bounds = { min: [-1, 0, -0.5] as [number, number, number], max: [1, 2, 0.5] as [number, number, number] }
    for (const placement of ['table', 'left', 'right'] as const) {
      const box = MODEL_PLACEMENT_BOX[placement]
      const base = modelPlacementBase(placement)
      const fit = fitModelToPlacement(bounds, placement)
      expect(fit).not.toBeNull()
      if (!fit) continue
      expect(fit.scale).toBeCloseTo(Math.min(box.width / 2, box.height / 2, box.depth / 1), 6)
      const sizeX = 2 * fit.scale
      const sizeY = 2 * fit.scale
      const sizeZ = 1 * fit.scale
      expect(sizeX).toBeLessThanOrEqual(box.width + 1e-9)
      expect(sizeY).toBeLessThanOrEqual(box.height + 1e-9)
      expect(sizeZ).toBeLessThanOrEqual(box.depth + 1e-9)
      // 底面（min.y の変換後）が置き場所に接地する
      expect(bounds.min[1] * fit.scale + fit.position[1]).toBeCloseTo(base.y, 6)
      // 幅・奥行きの中心が置き場所の中心にそろう
      const cx = ((bounds.min[0] + bounds.max[0]) / 2) * fit.scale + fit.position[0]
      const cz = ((bounds.min[2] + bounds.max[2]) / 2) * fit.scale + fit.position[2]
      expect(cx).toBeCloseTo(base.x, 6)
      expect(cz).toBeCloseTo(base.z, 6)
    }
  })

  it('小さなモデルは拡大し、細長いモデルは一番厳しい向きの枠に合わせる', () => {
    const small = { min: [-0.1, 0, -0.1] as [number, number, number], max: [0.1, 0.2, 0.1] as [number, number, number] }
    const fit = fitModelToPlacement(small, 'table')
    expect(fit?.scale).toBeCloseTo(Math.min(0.8 / 0.2, 0.35 / 0.2, 0.7 / 0.2), 6)
    const tall = { min: [0, 0, 0] as [number, number, number], max: [0.1, 5, 0.1] as [number, number, number] }
    expect(fitModelToPlacement(tall, 'left')?.scale).toBeCloseTo(1.2 / 5, 6)
  })

  it('0 の寸法は無視し、全部 0 なら置かない（null）', () => {
    const flat = { min: [-1, 0, 0] as [number, number, number], max: [1, 1, 0] as [number, number, number] }
    const fit = fitModelToPlacement(flat, 'table')
    expect(fit?.scale).toBeCloseTo(0.4, 6)
    const zero = { min: [0, 0, 0] as [number, number, number], max: [0, 0, 0] as [number, number, number] }
    expect(fitModelToPlacement(zero, 'table')).toBeNull()
  })
})
