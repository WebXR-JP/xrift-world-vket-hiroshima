import { ATLAS_VARIANTS } from '../../src/components/Booths/constants.ts'
import type { Exhibitor, ModelPlacement } from '../../src/exhibitors/index.ts'

/** 必ず入れる公開項目。ワールドは公開リポジトリなので、これと任意項目以外が混ざっていたら取り込まない */
const PUBLIC_KEYS = ['id', 'name', 'description', 'url', 'shortUrl'] as const satisfies readonly (keyof Exhibitor)[]
/** 入っていてもよい任意の公開項目（動画・3D オブジェクト） */
const OPTIONAL_KEYS = ['videoUrl', 'modelUrl', 'modelPlacement'] as const satisfies readonly (keyof Exhibitor)[]
const MODEL_PLACEMENTS: readonly ModelPlacement[] = ['table', 'left', 'right']

/** 現地の QR に入れる転送 URL の上限。これより長いと QR の点が細かくなり、スクリーン越しに読みにくくなる */
export const SHORT_URL_MAX = 80

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const checkOne = (item: unknown, at: string): string[] => {
  if (!isRecord(item)) return [`${at}: 項目の集まりではありません`]
  const errors: string[] = []
  // 値には担当者名などが入っているかもしれないので、項目の名前だけを出す
  const allowed: readonly string[] = [...PUBLIC_KEYS, ...OPTIONAL_KEYS]
  const extra = Object.keys(item).filter((k) => !allowed.includes(k))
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
  for (const key of ['videoUrl', 'modelUrl'] as const) {
    if (!(key in item)) continue
    const v = item[key]
    if (typeof v !== 'string') errors.push(`${at}: ${key} が文字列ではありません`)
    else if (!v.startsWith('https://')) errors.push(`${at}: ${key} が https:// で始まっていません`)
  }
  if ('modelPlacement' in item) {
    const v = item.modelPlacement
    if (typeof v !== 'string' || !(MODEL_PLACEMENTS as readonly string[]).includes(v)) {
      errors.push(`${at}: modelPlacement が ${MODEL_PLACEMENTS.join('・')} のどれでもありません`)
    }
  }
  if (('modelUrl' in item) !== ('modelPlacement' in item)) {
    errors.push(`${at}: modelUrl と modelPlacement は両方あるか両方無いかのどちらかです`)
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
    exhibitors: (data as Exhibitor[]).map(({ id, name, description, url, shortUrl, videoUrl, modelUrl, modelPlacement }) => ({
      id,
      name,
      description,
      url,
      shortUrl,
      ...(videoUrl !== undefined ? { videoUrl } : {}),
      ...(modelUrl !== undefined ? { modelUrl } : {}),
      ...(modelPlacement !== undefined ? { modelPlacement } : {}),
    })),
    errors: [],
  }
}
