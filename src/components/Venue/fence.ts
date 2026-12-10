import { SIDE_PATH, VENUE } from '../../constants'

/** 広場の海側の柵の柱を置く半径 */
export const PLAZA_POST_RADIUS = VENUE.plazaRadius - 0.3

/** 桟橋の口として柵を開けておく角度の半分（真南を中心に） */
export const pierOpeningHalfAngle = (): number => Math.asin((VENUE.pier.halfWidth + 0.3) / VENUE.plazaRadius)

/** 段の端から、外側の道の入口のぶんだけ柵を空ける角度 */
export const sidePathEntryAngle = (): number => Math.asin(SIDE_PATH.width / VENUE.plazaRadius)

/**
 * 広場の海側（段の無い南側）に並べる柵の柱の角度。桟橋の口の左右で 2 列に分かれる
 * 戻り値は [東側の列, 西側の列]。それぞれ段の端から桟橋の口へ向かう順
 */
export const computePlazaPostAngles = (spacing = (9 * Math.PI) / 180): [number[], number[]] => {
  const start = VENUE.halfSpan + sidePathEntryAngle() + (2 * Math.PI) / 180
  const end = Math.PI - pierOpeningHalfAngle()
  const count = Math.max(1, Math.round((end - start) / spacing))
  const east: number[] = []
  for (let i = 0; i <= count; i++) east.push(start + ((end - start) * i) / count)
  const west = east.map((a) => -a)
  return [east, west]
}

/** 桟橋の両側の木の柱の z（付け根から先端まで） */
export const computePierPostZs = (): number[] => {
  const { zStart, zEnd } = VENUE.pier
  const first = zStart + 0.9
  const count = 4
  return Array.from({ length: count }, (_, i) => first + ((zEnd - 0.2 - first) * i) / (count - 1))
}
