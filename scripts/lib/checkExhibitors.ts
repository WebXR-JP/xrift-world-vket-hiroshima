import { ATLAS_VARIANTS } from '../../src/components/Booths/constants.ts'
import type { Exhibitor } from '../../src/exhibitors/index.ts'

/** 公開してよい項目。ワールドは公開リポジトリなので、これ以外が混ざっていたら取り込まない */
const PUBLIC_KEYS = ['id', 'name', 'description', 'url', 'shortUrl'] as const satisfies readonly (keyof Exhibitor)[]

/** 現地の QR に入れる転送 URL の上限。これより長いと QR の点が細かくなり、スクリーン越しに読みにくくなる */
export const SHORT_URL_MAX = 80

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const checkOne = (item: unknown, at: string): string[] => {
  if (!isRecord(item)) return [`${at}: 項目の集まりではありません`]
  const errors: string[] = []
  // 値には担当者名などが入っているかもしれないので、項目の名前だけを出す
  const extra = Object.keys(item).filter((k) => !(PUBLIC_KEYS as readonly string[]).includes(k))
  if (extra.length > 0) errors.push(`${at}: 公開しない項目が入っています（${extra.join('、')}）`)
  for (const key of PUBLIC_KEYS) {
    const v = item[key]
    if (typeof v !== 'string' || v.trim() === '') errors.push(`${at}: ${key} がありません`)
  }
  if (!('shortUrl' in item)) errors.push(`${at}: 入稿システムの書き出しが古いので、書き出し直してください`)
  if (typeof item.id === 'string' && item.id !== '' && !/^[A-Za-z0-9-]+$/.test(item.id)) {
    errors.push(`${at}: id に使えるのは英数字とハイフンだけです`)
  }
  if (typeof item.url === 'string' && item.url !== '' && !item.url.startsWith('https://')) {
    errors.push(`${at}: url が https:// で始まっていません`)
  }
  if (typeof item.shortUrl === 'string' && item.shortUrl !== '') {
    if (!item.shortUrl.startsWith('https://')) errors.push(`${at}: shortUrl が https:// で始まっていません`)
    if (item.shortUrl.length > SHORT_URL_MAX) errors.push(`${at}: shortUrl が ${SHORT_URL_MAX} 字を超えています`)
  }
  return errors
}

/** exhibitors.json の中身を調べる。errors が空のときだけ exhibitors を使ってよい */
export const checkExhibitors = (data: unknown): { exhibitors: Exhibitor[]; errors: string[] } => {
  if (!Array.isArray(data)) return { exhibitors: [], errors: ['exhibitors.json: 配列ではありません'] }
  const errors = data.flatMap((item, i) => checkOne(item, `exhibitors.json の ${i + 1} 組目`))
  if (data.length < 1) errors.push('exhibitors.json: 出展者が 1 組もありません')
  if (data.length > ATLAS_VARIANTS) errors.push(`exhibitors.json: ${data.length} 組あります（${ATLAS_VARIANTS} 組まで）`)
  // 大文字と小文字だけの違いは、ファイル名にしたとき同じになる環境がある
  const ids = data.map((item) => (isRecord(item) ? String(item.id).toLowerCase() : ''))
  if (new Set(ids).size !== ids.length) errors.push('exhibitors.json: id が重なっています')
  if (errors.length > 0) return { exhibitors: [], errors }
  return {
    exhibitors: (data as Exhibitor[]).map(({ id, name, description, url, shortUrl }) => ({
      id,
      name,
      description,
      url,
      shortUrl,
    })),
    errors: [],
  }
}
