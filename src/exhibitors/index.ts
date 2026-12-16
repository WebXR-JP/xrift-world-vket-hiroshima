import exhibitors from './exhibitors.json'

/** 出展者の公開する項目。exhibitors.json は取り込みのコマンドが書くので、手で直さない */
export type Exhibitor = {
  id: string
  name: string
  description: string
  url: string
}

export const EXHIBITORS: readonly Exhibitor[] = exhibitors

/** ブランクブースに照準を合わせたときの文字。入稿システムの blankBooth.heading と同じにする */
export const BLANK_BOOTH_LABEL = '出展者募集中'

/**
 * 段のブース（computeBoothLayout の並びの番号）に入る出展者の番号。
 * 出展者を番号の小さいブースから 1 組ずつ入れ、繰り返さない。余ったブースは null（ブランクブース）
 */
export const exhibitorIndexForBooth = (boothIndex: number, count = EXHIBITORS.length): number | null =>
  boothIndex >= 0 && boothIndex < count ? boothIndex : null

export const exhibitorForBooth = (boothIndex: number): Exhibitor | null => {
  const index = exhibitorIndexForBooth(boothIndex)
  return index === null ? null : EXHIBITORS[index]
}

/** ブースの絵が入っているアトラスのセル。出展者は並びの順で、その次の 1 つをブランクブースが共用する */
export const atlasCellForBooth = (boothIndex: number, count = EXHIBITORS.length): number =>
  exhibitorIndexForBooth(boothIndex, count) ?? count
