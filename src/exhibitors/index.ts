import exhibitors from './exhibitors.json'

/** 3D オブジェクトの置き場所（入稿システムの ModelPlacement と同じ 5 値） */
export const MODEL_PLACEMENTS = ['tableLeft', 'tableCenter', 'tableRight', 'sideLeft', 'sideRight'] as const
export type ModelPlacement = (typeof MODEL_PLACEMENTS)[number]

/** 出展者の 3D オブジェクト 1 つ分。modelScale は自動フィットの倍率（無ければ 1） */
export type ExhibitorModel = {
  modelUrl: string
  modelPlacement: ModelPlacement
  modelScale?: number
}

/** 出展者の公開する項目。exhibitors.json は取り込みのコマンドが書くので、手で直さない */
export type Exhibitor = {
  id: string
  name: string
  description: string
  /** 机の「サイトを見る」が開く出展者の URL */
  url: string
  /** 広場のブースの QR に入れる、入稿システムの短い転送 URL（長い URL でも QR を細かくしないため） */
  shortUrl: string
  /** 紹介動画（旧 MP4）がある出展者だけ */
  videoUrl?: string
  /** 紹介動画（YouTube）がある出展者だけ */
  youtubeUrl?: string
  /** 透過の立ち絵画像がある出展者だけ */
  standingUrl?: string
  /** 立ち絵の大きさ（50〜150%。無ければ 100%） */
  standingScale?: number
  /** 立ち絵の横のずらし（-0.5〜+0.5m。無ければ 0） */
  standingOffsetX?: number
  /** 3D オブジェクトがある出展者だけ（最大 3 つ・置き場所は重複しない） */
  models?: readonly ExhibitorModel[]
}

/** exhibitors.json は取り込みのコマンドが検査して書く。JSON の文字列はリテラル型にならないので Exhibitor として読む */
export const EXHIBITORS = exhibitors as unknown as readonly Exhibitor[]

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
