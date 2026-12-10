import { EXHIBITORS, type Exhibitor } from './data'

export { EXHIBITORS, type Exhibitor }

/**
 * 段のブース（computeBoothLayout の並びの番号）に割り当てる出展者の番号。
 * 出展者を順に、足りなければ繰り返して割り当てる（本番は出展者とブースの数が一致する前提）
 */
export const exhibitorIndexForBooth = (boothIndex: number, count = EXHIBITORS.length): number =>
  ((boothIndex % count) + count) % count

export const exhibitorForBooth = (boothIndex: number): Exhibitor => EXHIBITORS[exhibitorIndexForBooth(boothIndex)]

/** 出展者の絵が入っているアトラスのセル。セルは出展者のデータと同じ並び */
export const atlasCellForExhibitor = (exhibitorIndex: number): number => exhibitorIndex
