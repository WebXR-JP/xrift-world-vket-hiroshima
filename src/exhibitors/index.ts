import exhibitors from './exhibitors.json'

/** 3D オブジェクトの置き場所（入稿システムの ModelPlacement と同じ 3 値） */
export type ModelPlacement = 'table' | 'left' | 'right'

/** 出展者の公開する項目。exhibitors.json は取り込みのコマンドが書くので、手で直さない */
export type Exhibitor = {
  id: string
  name: string
  description: string
  /** 机の「サイトを見る」が開く出展者の URL */
  url: string
  /** 広場のブースの QR に入れる、入稿システムの短い転送 URL（長い URL でも QR を細かくしないため） */
  shortUrl: string
  /** 紹介動画がある出展者だけ */
  videoUrl?: string
  /** 3D オブジェクトがある出展者だけ */
  modelUrl?: string
  /** 3D オブジェクトの置き場所（modelUrl と対で入る） */
  modelPlacement?: ModelPlacement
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
