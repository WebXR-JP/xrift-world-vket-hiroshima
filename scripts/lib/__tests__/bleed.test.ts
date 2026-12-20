import { describe, expect, it } from 'vitest'
import { bleedRegions } from '../bleed'

/** 1 チャンネルの 8 × 4 の絵。区画 A（x 1〜2）と B（x 5〜6）、y 1〜2 */
const W = 8
const H = 4
const image = () => {
  const data = Buffer.alloc(W * H, 0)
  for (const y of [1, 2]) {
    data[y * W + 1] = 10
    data[y * W + 2] = 11
    data[y * W + 5] = 20
    data[y * W + 6] = 21
  }
  return data
}
const A = { x: 1, y: 1, w: 2, h: 2 }
const B = { x: 5, y: 1, w: 2, h: 2 }
const row = (data: Buffer, y: number) => [...data.subarray(y * W, (y + 1) * W)]

describe('区画のまわりを端の色で埋める', () => {
  it('隙間は近いほうの区画の端の色。区画の中は変えない', () => {
    const out = bleedRegions(image(), W, H, 1, [A, B], 2)
    expect(row(out, 1)).toEqual([10, 10, 11, 11, 20, 20, 21, 21])
    // 上の縁の外も、すぐ下の色
    expect(row(out, 0)).toEqual([10, 10, 11, 11, 20, 20, 21, 21])
  })

  it('reach より遠いところは変えない', () => {
    const out = bleedRegions(image(), W, H, 1, [A], 1)
    expect(row(out, 1)).toEqual([10, 10, 11, 11, 0, 20, 21, 0])
  })

  it('元の絵は書き換えない', () => {
    const data = image()
    bleedRegions(data, W, H, 1, [A, B], 2)
    expect(data).toEqual(image())
  })

  it('色の数（チャンネル）ごとにまとめて写す', () => {
    const data = Buffer.from([0, 0, 0, 1, 2, 3])
    expect([...bleedRegions(data, 2, 1, 3, [{ x: 1, y: 0, w: 1, h: 1 }], 1)]).toEqual([1, 2, 3, 1, 2, 3])
  })
})
