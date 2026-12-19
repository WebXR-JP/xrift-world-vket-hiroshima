/**
 * ブースの机（布とポップの札）から、出展者のサイトを開くときの文言。
 * 開く前に必ず確認を挟む（いきなり別のサイトへ飛ばさないため。iOS のポップアップのブロックにも掛からない）
 */
import { exhibitorForBooth } from '../../exhibitors'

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

/** 確認ダイアログの中身。URL は省かずに全部見せる */
export const linkConfirmOptions = (name: string, url: string) => ({
  title: `「${name}」のページを開きます`,
  message: url,
  confirmLabel: '開く',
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
