/**
 * ブースの絵の LOD（遠くは小さい絵、近くだけ大きい絵）の決まり。
 * 見比べると、25m より遠くでは小さい絵（1024）と大きい絵（4096 相当）は見分けがつかず、12m 以内では小さい絵だと本文の小さい字がつぶれる
 */
export const BOOTH_LOD = {
  /** 大きい絵にする距離（m）。VR は画素が細かいので遠くまで */
  near: { pc: 20, vr: 28 },
  /** 離れるときは、この分だけ遠くまで大きい絵のまま（境目でちらつかないように） */
  hysteresis: 6,
  /** 同時に大きい絵にする段のブースの数（広場のブースは別に、いつも大きい絵） */
  max: 8,
  /** 近さを調べる間隔（秒） */
  interval: 0.5,
  /** 使わなくなった大きい絵を残す枚数（すぐ戻ってきたときに読み直さないため）。超えたら古いものから dispose する */
  keep: 4,
} as const

/**
 * 大きい絵にする段のブースの番号（小さい順）。near より近いもの、前から大きい絵で near + hysteresis より近いものを、
 * 近い順に max まで選ぶ。前から大きい絵のものは hysteresis だけ近いとみなす（max の境目で入れ替わり続けないように）
 */
export const selectNearBooths = (
  distances: readonly number[],
  previous: readonly number[],
  near: number,
  hysteresis: number = BOOTH_LOD.hysteresis,
  max: number = BOOTH_LOD.max,
): number[] => {
  const kept = new Set(previous)
  return distances
    .map((d, i) => ({ i, d: kept.has(i) ? d - hysteresis : d }))
    .filter(({ d }) => d <= near)
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map(({ i }) => i)
    .sort((a, b) => a - b)
}

/** 番号の並びが同じか（どちらも小さい順） */
export const sameNumbers = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i])

/**
 * 片付ける絵。unused は使わなくなった絵を古い順に並べたもの。新しいほうから keep 枚を残し、残りを返す
 */
export const pickEvictions = <T>(unused: readonly T[], keep: number = BOOTH_LOD.keep): T[] =>
  unused.slice(0, Math.max(0, unused.length - keep))
