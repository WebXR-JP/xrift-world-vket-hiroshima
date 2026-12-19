/**
 * ブースごとの飾り付け（どの絵か・ブランクか・頒布物の並べ方）と、インスタンスの行列
 * 広場のブースは映す段のブースと同じ飾り付けにする
 */
import { Matrix4 } from 'three'
import { EXHIBITORS, atlasCellForBooth, exhibitorIndexForBooth } from '../../exhibitors'
import { clothMatrix } from './cloth'
import { bookMatrices, goodsMatrices, itemPatternFor, popMatrix } from './items'
import type { BoothPlacement } from './layout'

export type BoothDress = {
  /** アトラスのセル */
  cell: number
  /** 出展者のいないブース（出展者募集中） */
  blank: boolean
  /** 頒布物の並べ方の番号 */
  pattern: number
}

/** 段のブースの番号の飾り付け */
export const boothDress = (boothIndex: number): BoothDress => {
  const exhibitor = exhibitorIndexForBooth(boothIndex)
  return {
    cell: atlasCellForBooth(boothIndex),
    blank: exhibitor === null,
    pattern: exhibitor === null ? 0 : itemPatternFor(EXHIBITORS[exhibitor].id),
  }
}

/** 並びの順の飾り付け。広場のブース（tier < 0）は shownBooth 番の段のブースと同じ */
export const boothDresses = (placements: readonly BoothPlacement[], shownBooth = 0): BoothDress[] => {
  let exhibit = 0
  return placements.map((p) => boothDress(p.tier < 0 ? shownBooth : exhibit++))
}

const placementMatrix = (p: BoothPlacement): Matrix4 =>
  new Matrix4().makeRotationY(p.rotationY).setPosition(...p.position)

export type InstanceSet = { matrices: Matrix4[]; cells: number[] }

/** 1 ブースあたりの部品の行列を、置き場所へ移して並べる */
const spread = (
  placements: readonly BoothPlacement[],
  dresses: readonly BoothDress[],
  local: (d: BoothDress) => Matrix4[],
): InstanceSet => {
  const set: InstanceSet = { matrices: [], cells: [] }
  placements.forEach((p, i) => {
    const m = placementMatrix(p)
    for (const l of local(dresses[i])) {
      set.matrices.push(m.clone().multiply(l))
      set.cells.push(dresses[i].cell)
    }
  })
  return set
}

/** ブースの構造と絵・布（札）・本・小物・ポップのインスタンス */
export const boothInstanceSets = (placements: readonly BoothPlacement[], dresses: readonly BoothDress[]) => ({
  base: spread(placements, dresses, () => [new Matrix4()]),
  cloth: spread(placements, dresses, (d) => [clothMatrix(d.blank)]),
  books: spread(placements, dresses, (d) => bookMatrices(d.pattern, d.blank)),
  goods: spread(placements, dresses, (d) => goodsMatrices(d.pattern, d.blank)),
  pop: spread(placements, dresses, (d) => [popMatrix(d.pattern, d.blank)]),
})
