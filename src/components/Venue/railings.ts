import { VENUE, polar, tierStairsHalfAngle } from '../../constants'
import { placeY } from '../../utils/meshBuilder'
import type { SceneryBuilders } from './builders'
import { SCENERY_COLORS as C } from './constants'

/** 段の前の縁の木の手すり。下の段のブースの上に線として見え、段の切れ目が分かる（見本 02） */
export const RAILING = { inset: 0.2, height: 0.9, spacing: 2.4 }

/** 手すりを張る角度の範囲（中央の階段の口を空ける） */
export const railingRanges = (tierIndex: number): [number, number][] => {
  const t = VENUE.tiers[tierIndex]
  const gap = tierStairsHalfAngle(t) + 0.25 / t.rIn
  return [
    [-VENUE.halfSpan, -gap],
    [gap, VENUE.halfSpan],
  ]
}

export const buildTierRailings = (k: SceneryBuilders): void => {
  const b = k.wood
  VENUE.tiers.forEach((t, i) => {
    const r = t.rIn + RAILING.inset
    for (const [a0, a1] of railingRanges(i)) {
      const count = Math.max(1, Math.round(((a1 - a0) * r) / RAILING.spacing))
      for (let k = 0; k <= count; k++) {
        const a = a0 + ((a1 - a0) * k) / count
        const [x, , z] = polar(r, a, 0)
        b.addBox(placeY(x, t.y + RAILING.height / 2, z, -a), [0.07, RAILING.height, 0.07], C.railPost)
        if (k === count) continue
        const am = a0 + ((a1 - a0) * (k + 0.5)) / count
        const chord = 2 * r * Math.sin((a1 - a0) / count / 2) + 0.04
        const [mx, , mz] = polar(r, am, 0)
        for (const [y, size] of [
          [RAILING.height - 0.03, 0.055],
          [RAILING.height * 0.5, 0.035],
        ]) {
          b.addBox(placeY(mx, t.y + y, mz, -am), [chord, size, size], C.rail)
        }
      }
    }
  })
}
