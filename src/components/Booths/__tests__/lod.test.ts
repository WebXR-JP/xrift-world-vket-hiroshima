import { describe, expect, it } from 'vitest'
import { BOOTH_LOD, pickEvictions, sameNumbers, selectNearBooths } from '../lod'

describe('大きい絵にするブースを選ぶ', () => {
  it('仕様の数値', () => {
    expect(BOOTH_LOD).toMatchObject({ near: { pc: 20, vr: 28 }, hysteresis: 6, max: 8, interval: 0.5 })
  })

  it('near より近いものだけ、番号の小さい順に', () => {
    expect(selectNearBooths([30, 5, 20, 20.1, 12], [], 20)).toEqual([1, 2, 4])
  })

  it('前から大きい絵のものは、near + hysteresis まで大きい絵のまま', () => {
    expect(selectNearBooths([25, 25], [0], 20)).toEqual([0])
    expect(selectNearBooths([26, 26.1], [0, 1], 20)).toEqual([0])
  })

  it('近い順に max まで。前から大きい絵のものは、少し遠くても入れ替わりにくい', () => {
    const distances = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    expect(selectNearBooths(distances, [], 20, 6, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(selectNearBooths([10, 9.5], [0], 20, 6, 1)).toEqual([0])
    expect(selectNearBooths([10, 3], [0], 20, 6, 1)).toEqual([1])
  })

  it('並びの比べ方', () => {
    expect(sameNumbers([1, 2], [1, 2])).toBe(true)
    expect(sameNumbers([1, 2], [1, 3])).toBe(false)
    expect(sameNumbers([1], [1, 2])).toBe(false)
  })
})

describe('使わなくなった絵の片付け', () => {
  it('新しいほうから keep 枚を残し、古いものを返す', () => {
    expect(pickEvictions([1, 2, 3, 4, 5, 6], 4)).toEqual([1, 2])
    expect(pickEvictions([1, 2], 4)).toEqual([])
    expect(pickEvictions([1, 2], 0)).toEqual([1, 2])
  })
})
