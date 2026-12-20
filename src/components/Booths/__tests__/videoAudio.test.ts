import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { EXHIBIT_BOOTHS } from '../layout'
import { VIDEO_AUDIO, pickAudibleBooth, videoVolumeAt } from '../videoAudio'

describe('紹介動画の音量', () => {
  it('3.0m 以内は 1、5.0m で 0、その間は線形に下げる', () => {
    expect(VIDEO_AUDIO).toEqual({ fullDistance: 3.0, silentDistance: 5.0 })
    expect(videoVolumeAt(0)).toBe(1)
    expect(videoVolumeAt(2.5)).toBe(1)
    expect(videoVolumeAt(3.0)).toBe(1)
    expect(videoVolumeAt(3.5)).toBeCloseTo(0.75, 6)
    expect(videoVolumeAt(4.0)).toBeCloseTo(0.5, 6)
    expect(videoVolumeAt(4.5)).toBeCloseTo(0.25, 6)
    expect(videoVolumeAt(5.0)).toBe(0)
    expect(videoVolumeAt(6.7)).toBe(0)
    expect(videoVolumeAt(Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('再生中のブースのうち、いちばん近い 1 つだけを選ぶ', () => {
    expect(pickAudibleBooth([])).toBeNull()
    expect(pickAudibleBooth([6.7, 1.5, 4.0])).toEqual({ index: 1, volume: 1 })
    expect(pickAudibleBooth([2.0, 6.7])).toEqual({ index: 0, volume: 1 })
    // 隣のブースにいるときは、前のブースは 6.7m 離れていて 0
    expect(pickAudibleBooth([6.7, 2.0])).toEqual({ index: 1, volume: 1 })
  })

  it('動画のあるブースが 5.0m より遠ければ無音', () => {
    expect(pickAudibleBooth([6.7, 8.0])?.volume).toBe(0)
  })

  it('隣どうしの段のブースの中心は 5.0m より遠い', () => {
    let min = Number.POSITIVE_INFINITY
    for (let i = 0; i < EXHIBIT_BOOTHS.length; i++) {
      for (let j = i + 1; j < EXHIBIT_BOOTHS.length; j++) {
        const a = new Vector3(...EXHIBIT_BOOTHS[i].position)
        const b = new Vector3(...EXHIBIT_BOOTHS[j].position)
        if (EXHIBIT_BOOTHS[i].tier !== EXHIBIT_BOOTHS[j].tier) continue
        min = Math.min(min, a.distanceTo(b))
      }
    }
    expect(min).toBeGreaterThan(5.0)
  })
})
