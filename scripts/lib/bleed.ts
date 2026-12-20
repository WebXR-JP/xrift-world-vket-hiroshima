import type { AtlasRegion } from '../../src/components/Booths/constants.ts'

/**
 * 区画のまわりの隙間を、いちばん近い区画の端の色で埋める（区画から reach px まで。生の RGB などのバイト列）。
 * 縮めたりミップマップにしたりすると、区画の端の色に隙間の色が混ざって縁取りのように見えるため。
 * 区画の中と、どの区画からも reach より遠いところは変えない
 */
export const bleedRegions = (
  data: Buffer,
  width: number,
  height: number,
  channels: number,
  regions: readonly AtlasRegion[],
  reach: number,
): Buffer => {
  const out = Buffer.from(data)
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let best = -1
      let bestD = reach + 1
      for (const r of regions) {
        const cx = clamp(x, r.x, r.x + r.w - 1)
        const cy = clamp(y, r.y, r.y + r.h - 1)
        // 区画からの距離（縦横の大きいほう）。0 なら区画の中
        const d = Math.max(Math.abs(x - cx), Math.abs(y - cy))
        if (d < bestD) {
          bestD = d
          best = (cy * width + cx) * channels
        }
      }
      if (best < 0 || bestD === 0) continue
      data.copy(out, (y * width + x) * channels, best, best + channels)
    }
  }
  return out
}
