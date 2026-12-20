/**
 * 入稿システム（xrift-vket-hiroshima-entry）の書き出しを取り込む
 *   npm run import:exhibitors -- --from <書き出し先>
 *
 * 検査に通ったときだけ、次のものを置き換える。1 つでも誤りがあれば何も変えない
 *   assets-src/exhibitors/         — 元の絵と JSON（panels・labels・descriptions・blank。公開しない。絵を組み直すときの --from にも使える）
 *   src/exhibitors/exhibitors.json — ワールドが読む出展者のデータ（動画・3D オブジェクトの任意項目を含む）
 *   public/booth-atlas.webp        — 全ブースの小さい絵（1024 × 1024）
 *   public/booth-hd/<セル>.webp    — セルごとの大きい絵（1556 × 512。左にブースの絵、右に紹介文のパネルの絵）。近くのブースと広場のブースに使う
 *   public/board-atlas.webp        — 案内板と広場の QR の札が使う絵（出展名・QR・アイコン）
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
  const { count, atlasBytes, hdBytes, boardBytes } = await importExhibitors(resolve(values.from), root)
  const kb = (bytes: number) => `${(bytes / 1024).toFixed(0)} KB`
  console.log(`${count} 組を取り込みました（ブランクブース用の絵: ${count < ATLAS_VARIANTS ? 'あり' : 'なし'}）`)
  console.log(`booth-atlas.webp: ${kb(atlasBytes)}`)
  console.log(`booth-hd/: ${hdBytes.length} 枚、合計 ${kb(hdBytes.reduce((a, b) => a + b, 0))}（最大 ${kb(Math.max(...hdBytes))}）`)
  console.log(`board-atlas.webp: ${kb(boardBytes)}`)
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
