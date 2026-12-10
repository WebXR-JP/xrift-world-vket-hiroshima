import { Color } from 'three'
import { VENUE, polar } from '../../constants'
import type { SceneryBuilders } from './builders'
import { hash3, lerp, smoothstep } from '../../utils/random'
import { SCENERY_COLORS as C } from './constants'

const DEG = Math.PI / 180

/** 丘の始まり（最上段の擁壁の天端の奥） */
export const HILL_START_RADIUS = VENUE.tiers[VENUE.tiers.length - 1].rOut + VENUE.backWallDepth
export const HILL_END_RADIUS = 170
export const HILL_HALF_SPAN = 150 * DEG

/**
 * 丘の高さ。擁壁の天端から始まり、手前は村の建つゆるい段、奥で急に高くなる
 * 横（段の両端より外）は海へ下がっていく
 */
export const hillHeight = (r: number, theta: number): number => {
  const t = Math.max(0, r - HILL_START_RADIUS)
  const a = Math.abs(theta)
  const village = VENUE.backWallTop + t * 0.1
  const ridge = 14 * smoothstep(20, 80, t) + 6 * smoothstep(70, 130, t)
  const bumps =
    (3.2 * Math.sin(theta * 5 + r * 0.07) + 2.2 * Math.sin(theta * 11 + 1.3) * Math.sin(r * 0.19)) * smoothstep(8, 40, t)
  // 見本と同じく、東（右）は村の段の先で海へ下り、遠くの島が見えるようにする
  const east = smoothstep(-25 * DEG, 30 * DEG, theta)
  // 左奥（西）の丘を高くし、村をその斜面に載せる
  const height = village + ridge * (1 - east) * 1.25 + bumps
  const shore = 1 - east * smoothstep(40, 64, r)
  // 段の端のすぐ外は海へ下げ、灰色の崖が見えないようにする。遠くほど丘を横へ広げる
  const edge = Math.min(140 * DEG, VENUE.halfSpan + 6 * DEG + (r - HILL_START_RADIUS) * 0.45 * DEG)
  const side = 1 - smoothstep(edge, edge + 18 * DEG, a)
  return lerp(VENUE.seaLevel - 4, height, side * shore)
}

/**
 * 草地のテクスチャに掛ける色。大きなまだら（木立の陰・日なた）と高さで濃淡を付け、一枚板に見えないようにする
 * 海辺は砂の色へ寄せる
 */
const grassTint = (p: [number, number, number]): Color => {
  const y = p[1]
  const fine = hash3(Math.round(p[0] / 3), 0, Math.round(p[2] / 3))
  const shore = 1 - smoothstep(VENUE.seaLevel + 0.6, VENUE.seaLevel + 2.2, y)
  const patch = 0.5 + 0.5 * Math.sin(p[0] * 0.11 + Math.sin(p[2] * 0.07) * 2) * Math.sin(p[2] * 0.13 + 1.7)
  const tint = C.grassShade.clone().lerp(C.grassSun, patch).multiplyScalar(0.92 + fine * 0.12)
  return tint.lerp(C.sand, shore)
}

/** 丘の地面（会場の北側を囲む） */
export const buildHill = (k: SceneryBuilders): void => {
  const radial = (v: number) => HILL_START_RADIUS + (HILL_END_RADIUS - HILL_START_RADIUS) * v * v
  k.grass.addGrid(
    84,
    36,
    (u, v) => {
      const theta = lerp(-HILL_HALF_SPAN, HILL_HALF_SPAN, u)
      const r = radial(v)
      const p = polar(r, theta, hillHeight(r, theta))
      return { p, uv: [p[0], -p[2]] }
    },
    grassTint,
  )
  // 段の端のすぐ外で丘の縁が宙に浮くところだけ、擁壁の続きの石積みを海まで下ろす
  const skirt = VENUE.halfSpan + 26 * DEG
  for (const [a0, a1] of [
    [VENUE.halfSpan, skirt],
    [-skirt, -VENUE.halfSpan],
  ]) {
    k.masonry.addGrid(
      24,
      1,
      (u, v) => {
        const theta = lerp(a0, a1, u)
        const y = lerp(VENUE.foundationY, hillHeight(HILL_START_RADIUS, theta), v)
        return { p: polar(HILL_START_RADIUS, theta, y), uv: [theta * HILL_START_RADIUS, y] }
      },
      (p) => C.arcadeWall.clone().multiplyScalar(0.7 + 0.3 * smoothstep(VENUE.seaLevel, VENUE.seaLevel + 3, p[1])),
    )
  }
}
