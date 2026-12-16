/**
 * 入稿システム（xrift-vket-hiroshima-entry）の書き出しを取り込む
 *   npm run import:exhibitors -- --from <書き出し先>
 *
 * 検査に通ったときだけ、次の 3 つを置き換える。1 つでも誤りがあれば何も変えない
 *   assets-src/exhibitors/         — 元の絵と JSON（公開しない。アトラスを組み直すときの --from にも使える）
 *   src/exhibitors/exhibitors.json — ワールドが読む出展者のデータ
 *   public/booth-atlas.webp        — ブースの絵と出展名の絵を並べた 1 枚
 */
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { ATLAS_VARIANTS } from '../src/components/Booths/constants.ts'
import { importExhibitors } from './lib/importExhibitors.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const main = async () => {
  const { values } = parseArgs({ options: { from: { type: 'string' } } })
  if (!values.from) throw new Error('書き出し先を --from で指定してください（例: npm run import:exhibitors -- --from ../export）')
  const { count, atlasBytes } = await importExhibitors(resolve(values.from), root)
  console.log(`${count} 組を取り込みました（ブランクブース用の絵: ${count < ATLAS_VARIANTS ? 'あり' : 'なし'}）`)
  console.log(`booth-atlas.webp: ${(atlasBytes / 1024).toFixed(0)} KB`)
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
