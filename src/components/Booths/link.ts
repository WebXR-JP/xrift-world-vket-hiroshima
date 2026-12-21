/**
 * ブースの机の布と、左の脇の紹介パネルから、出展者のサイトを開くときの文言。
 * 開く前に必ず確認を挟む（いきなり別のサイトへ飛ばさないため。iOS のポップアップのブロックにも掛からない）
 */
import { exhibitorForBooth } from '../../exhibitors'

/** 機の布と左の脇の紹介パネルの Interactable の id の頭。あとにブースの並びの番号が続く */
export const BOOTH_LINK_ID_PREFIX = 'vket-booth-link-'
export const BOOTH_PANEL_LINK_ID_PREFIX = 'vket-booth-panel-link-'
export const BOOTH_VIDEO_LINK_ID_PREFIX = 'vket-booth-video-link-'

/** Interactable の id からブースの並びの番号を読む。読めなければ null */
export const boothLinkIndex = (id: string): number | null => {
  for (const prefix of [BOOTH_LINK_ID_PREFIX, BOOTH_PANEL_LINK_ID_PREFIX]) {
    if (!id.startsWith(prefix)) continue
    const suffix = id.slice(prefix.length)
    return /^\d+$/.test(suffix) ? Number(suffix) : null
  }
  return null
}

/** URL のドメイン名（先頭の www. は外す）。https でない・読めない URL は null（開かない） */
export const linkHost = (url: string): string | null => {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' || u.hostname === '') return null
    return u.hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

/** 照準を合わせたときの文字 */
export const linkInteractionText = (host: string): string => `サイトを見る（${host}）`

/** 右の翼の YouTube の画面の Interactable の id からブースの並びの番号を読む。読めなければ null */
export const boothVideoLinkIndex = (id: string): number | null => {
  if (!id.startsWith(BOOTH_VIDEO_LINK_ID_PREFIX)) return null
  const suffix = id.slice(BOOTH_VIDEO_LINK_ID_PREFIX.length)
  return /^\d+$/.test(suffix) ? Number(suffix) : null
}

/** 確認ダイアログの中身。URL は省かずに全部見せる */
export const linkConfirmOptions = (name: string, url: string) => ({
  title: `「${name}」のページを開きます`,
  message: url,
  confirmLabel: '開く',
  cancelLabel: 'やめる',
})

export const youtubeConfirmOptions = (name: string, url: string) => ({
  title: `「${name}」の紹介動画を開きます`,
  message: url,
  confirmLabel: 'YouTubeで開く',
  cancelLabel: 'やめる',
})

export type LinkTarget = { name: string; url: string; host: string }

/** 段のブースの番号の、開くサイト。ブランクブースや開けない URL は null（札を置かず、押せない） */
export const boothLinkTarget = (boothIndex: number): LinkTarget | null => {
  const exhibitor = exhibitorForBooth(boothIndex)
  if (!exhibitor) return null
  const host = linkHost(exhibitor.url)
  return host === null ? null : { name: exhibitor.name, url: exhibitor.url, host }
}

/** 段のブースの番号の、YouTube の紹介動画。無い・開けない URL は null（画面を押せない） */
export const boothYouTubeTarget = (boothIndex: number): LinkTarget | null => {
  const exhibitor = exhibitorForBooth(boothIndex)
  if (!exhibitor?.youtubeUrl) return null
  const host = linkHost(exhibitor.youtubeUrl)
  return host === null ? null : { name: exhibitor.name, url: exhibitor.youtubeUrl, host }
}
