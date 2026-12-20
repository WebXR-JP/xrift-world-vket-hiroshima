/**
 * 紹介動画の音の大きさの決まり。
 * 再生中のブースのうち、いまのプレイヤー（カメラの目）にいちばん近い 1 つだけ音を出す。
 * ブースの床の中心からの距離で、3.0m 以内は 1、5.0m で 0 になるよう線形に下げる（隣のブースは約 6.7m 離れている）
 */
export const VIDEO_AUDIO = {
  /** この距離以内は音量 1 */
  fullDistance: 3.0,
  /** この距離で音量 0（それより遠くも 0） */
  silentDistance: 5.0,
} as const

/** 距離（m）から音量（0〜1）へ */
export const videoVolumeAt = (distance: number): number => {
  const { fullDistance, silentDistance } = VIDEO_AUDIO
  if (!Number.isFinite(distance)) return 0
  if (distance <= fullDistance) return 1
  if (distance >= silentDistance) return 0
  return (silentDistance - distance) / (silentDistance - fullDistance)
}

export type AudibleBooth = {
  /** いちばん近いブースの番号（配列の添字） */
  index: number
  volume: number
}

/** 再生中のブースの距離（同じ並び）から、音を出す 1 つと音量を選ぶ。空なら null */
export const pickAudibleBooth = (distances: readonly number[]): AudibleBooth | null => {
  if (distances.length === 0) return null
  let index = 0
  for (let i = 1; i < distances.length; i++) {
    if (distances[i] < distances[index]) index = i
  }
  return { index, volume: videoVolumeAt(distances[index]) }
}
