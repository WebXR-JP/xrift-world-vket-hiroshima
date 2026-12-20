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

export const placementMatrix = (p: BoothPlacement): Matrix4 =>
  new Matrix4().makeRotationY(p.rotationY).setPosition(...p.position)

export type InstanceSet = {
  matrices: Matrix4[]
  cells: number[]
  /** インスタンスがどのブース（並びの番号）のものか。大きい絵にしたブースの部品を隠すため */
  owners: number[]
}

/** 1 ブースあたりの部品の行列を、置き場所へ移して並べる */
const spread = (
  placements: readonly BoothPlacement[],
  dresses: readonly BoothDress[],
  local: (d: BoothDress) => Matrix4[],
): InstanceSet => {
  const set: InstanceSet = { matrices: [], cells: [], owners: [] }
  placements.forEach((p, i) => {
    const m = placementMatrix(p)
    for (const l of local(dresses[i])) {
      set.matrices.push(m.clone().multiply(l))
      set.cells.push(dresses[i].cell)
      set.owners.push(i)
    }
  })
  return set
}

/** 絵を貼る部品ごとの、1 ブースの中の行列（ブースのローカル）。背景画像はブースの原点のまま */
export const ART_PARTS = {
  backdrop: (_: BoothDress) => [new Matrix4()],
  cloth: (d: BoothDress) => [clothMatrix(d.blank)],
  books: (d: BoothDress) => bookMatrices(d.pattern, d.blank),
  goods: (d: BoothDress) => goodsMatrices(d.pattern, d.blank),
  pop: (d: BoothDress) => [popMatrix(d.pattern, d.blank)],
} as const satisfies Record<string, (d: BoothDress) => Matrix4[]>

/** ブースの構造と絵・布（札）・本・小物・ポップのインスタンス。構造と背景画像は同じ行列（base）を使う */
export const boothInstanceSets = (placements: readonly BoothPlacement[], dresses: readonly BoothDress[]) => ({
  base: spread(placements, dresses, ART_PARTS.backdrop),
  cloth: spread(placements, dresses, ART_PARTS.cloth),
  books: spread(placements, dresses, ART_PARTS.books),
  goods: spread(placements, dresses, ART_PARTS.goods),
  pop: spread(placements, dresses, ART_PARTS.pop),
})
