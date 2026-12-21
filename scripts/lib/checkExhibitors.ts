import { ATLAS_VARIANTS } from '../../src/components/Booths/constants.ts'
import { type Exhibitor, MODEL_PLACEMENTS } from '../../src/exhibitors/index.ts'

/** 必ず入れる公開項目。ワールドは公開リポジトリなので、これと任意項目以外が混ざっていたら取り込まない */
const PUBLIC_KEYS = ['id', 'name', 'description', 'url', 'shortUrl'] as const satisfies readonly (keyof Exhibitor)[]
/** 入っていてもよい任意の公開項目（動画・3D オブジェクト） */
const OPTIONAL_KEYS = [
  'videoUrl',
  'youtubeUrl',
  'standingUrl',
  'standingScale',
  'standingOffsetX',
  'models',
] as const satisfies readonly (keyof Exhibitor)[]
/** 3D オブジェクト 1 つ分の項目。これ以外のキーは取り込まない */
const MODEL_KEYS = ['modelUrl', 'modelPlacement', 'modelScale'] as const
const MODEL_MAX = 3
const MODEL_SCALE_MIN = 0.3
const MODEL_SCALE_MAX = 1.5
const STANDING_SCALE_MIN = 0.5
const STANDING_SCALE_MAX = 1.5
const STANDING_OFFSET_MIN = -0.5
const STANDING_OFFSET_MAX = 0.5
const YOUTUBE_URL = /^https:\/\/(?:(?:www|m)\.)?(?:youtube\.com|youtu\.be)\//

/** 現地の QR に入れる転送 URL の上限。これより長いと QR の点が細かくなり、スクリーン越しに読みにくくなる */
export const SHORT_URL_MAX = 80

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const checkModel = (item: unknown, at: string, seen: Set<string>, errors: string[]) => {
  if (!isRecord(item)) {
    errors.push(`${at}: 3D オブジェクトの項目の集まりではありません`)
    return
  }
  // 値には担当者名などが入っているかもしれないので、項目の名前だけを出す
  const extra = Object.keys(item).filter((k) => !(MODEL_KEYS as readonly string[]).includes(k))
  if (extra.length > 0) errors.push(`${at}: 公開しない項目が入っています（${extra.join('、')}）`)
  const url = item.modelUrl
  if (typeof url !== 'string') errors.push(`${at}: modelUrl が文字列ではありません`)
  else if (!url.startsWith('https://')) errors.push(`${at}: modelUrl が https:// で始まっていません`)
  const placement = item.modelPlacement
  if (typeof placement !== 'string' || !(MODEL_PLACEMENTS as readonly string[]).includes(placement)) {
    errors.push(`${at}: modelPlacement が ${MODEL_PLACEMENTS.join('・')} のどれでもありません`)
  } else if (seen.has(placement)) {
    errors.push(`${at}: 同じ置き場所（${placement}）に 3D オブジェクトが重なっています`)
  } else {
    seen.add(placement)
  }
  if ('modelScale' in item) {
    const scale = item.modelScale
    if (typeof scale !== 'number' || !Number.isFinite(scale) || scale < MODEL_SCALE_MIN || scale > MODEL_SCALE_MAX) {
      errors.push(`${at}: modelScale が ${MODEL_SCALE_MIN}〜${MODEL_SCALE_MAX} の数値ではありません`)
    }
  }
}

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
  if ('videoUrl' in item) {
    const v = item.videoUrl
    if (typeof v !== 'string') errors.push(`${at}: videoUrl が文字列ではありません`)
    else if (!v.startsWith('https://')) errors.push(`${at}: videoUrl が https:// で始まっていません`)
  }
  if ('youtubeUrl' in item) {
    const v = item.youtubeUrl
    if (typeof v !== 'string') errors.push(`${at}: youtubeUrl が文字列ではありません`)
    else if (!YOUTUBE_URL.test(v)) errors.push(`${at}: youtubeUrl が YouTube の https の URL ではありません`)
  }
  if ('standingUrl' in item) {
    const v = item.standingUrl
    if (typeof v !== 'string') errors.push(`${at}: standingUrl が文字列ではありません`)
    else if (!v.startsWith('https://')) errors.push(`${at}: standingUrl が https:// で始まっていません`)
  }
  if ('standingScale' in item) {
    const v = item.standingScale
    if (typeof v !== 'number' || !Number.isFinite(v) || v < STANDING_SCALE_MIN || v > STANDING_SCALE_MAX) {
      errors.push(`${at}: standingScale が ${STANDING_SCALE_MIN}〜${STANDING_SCALE_MAX} の数値ではありません`)
    }
  }
  if ('standingOffsetX' in item) {
    const v = item.standingOffsetX
    if (typeof v !== 'number' || !Number.isFinite(v) || v < STANDING_OFFSET_MIN || v > STANDING_OFFSET_MAX) {
      errors.push(`${at}: standingOffsetX が ${STANDING_OFFSET_MIN}〜${STANDING_OFFSET_MAX} の数値ではありません`)
    }
  }
  if (
    ('standingScale' in item || 'standingOffsetX' in item) &&
    !('standingUrl' in item)
  ) {
    errors.push(`${at}: standingUrl が無いのに立ち絵の調整値が入っています`)
  }
  if ('models' in item) {
    const models = item.models
    if (!Array.isArray(models)) {
      errors.push(`${at}: models が配列ではありません`)
    } else {
      if (models.length > MODEL_MAX) {
        errors.push(`${at}: 3D オブジェクトは ${MODEL_MAX} つまでです（${models.length} 個）`)
      }
      const seen = new Set<string>()
      models.forEach((model, j) => checkModel(model, `${at} の 3D オブジェクト ${j + 1} 個目`, seen, errors))
    }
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
    exhibitors: (data as Exhibitor[]).map(
      ({
        id,
        name,
        description,
        url,
        shortUrl,
        videoUrl,
        youtubeUrl,
        standingUrl,
        standingScale,
        standingOffsetX,
        models,
      }) => ({
        id,
        name,
        description,
        url,
        shortUrl,
        ...(videoUrl !== undefined ? { videoUrl } : {}),
        ...(youtubeUrl !== undefined ? { youtubeUrl } : {}),
        ...(standingUrl !== undefined ? { standingUrl } : {}),
        ...(standingScale !== undefined ? { standingScale } : {}),
        ...(standingOffsetX !== undefined ? { standingOffsetX } : {}),
        ...(models !== undefined
          ? {
              models: models.map(({ modelUrl, modelPlacement, modelScale }) => ({
                modelUrl,
                modelPlacement,
                ...(modelScale !== undefined ? { modelScale } : {}),
              })),
            }
          : {}),
      }),
    ),
    errors: [],
  }
}
