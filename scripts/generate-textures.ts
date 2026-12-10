/**
 * ワールドで使うテクスチャを作る（外部の画像は使わない）
 *   npm run generate:textures（tsx で動かす。会場の形を作る src の関数を読むため）
 *
 * 元の画像は公開しない assets-src/ に置き、ワールドが読む WebP だけを public/ へ書き出す
 *   assets-src/textures/*.png   — 繰り返しのタイル。無いものだけ自作の仮の絵を作る（画像生成の素材に同じ名前で置き換えられる）
 *   assets-src/exhibitors/      — 出展者のポスターとアイコン。無いものだけ仮の絵を作る
 * --fresh を付けると、自作の仮の絵を作り直す
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { CAUSTICS, SKY, TEXTURES } from '../src/constants.ts'
import { bakeLightmap } from './lib/bake.ts'
import { drawBoothAtlas } from './lib/boothArt.ts'
import { drawMasonry, drawPaving } from './lib/stone.ts'
import { drawCausticsFallback, drawGrass, drawPlaster, drawRoofTiles, drawSkyFallback, drawWoodPlanks } from './lib/tiles.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = resolve(root, 'assets-src')
const publicDir = resolve(root, 'public')
const fresh = process.argv.includes('--fresh')
const WEBP_QUALITY = 82

const drawers: Record<keyof typeof TEXTURES, () => { toPng(): Buffer }> = {
  paving: drawPaving,
  masonry: drawMasonry,
  wood: drawWoodPlanks,
  roof: drawRoofTiles,
  grass: drawGrass,
  plaster: drawPlaster,
}

const toWebp = async (png: Buffer | string, out: string) => {
  mkdirSync(dirname(out), { recursive: true })
  await sharp(png).webp({ quality: WEBP_QUALITY }).toFile(out)
}

const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`

for (const [key, spec] of Object.entries(TEXTURES) as [keyof typeof TEXTURES, (typeof TEXTURES)[keyof typeof TEXTURES]][]) {
  const source = resolve(srcDir, spec.file.replace(/\.webp$/, '.png'))
  if (fresh || !existsSync(source)) {
    mkdirSync(dirname(source), { recursive: true })
    writeFileSync(source, drawers[key]().toPng())
  }
  await toWebp(source, resolve(publicDir, spec.file))
}

// 空と海のゆらぎ（1 枚絵）。素材が無いときだけ仮の絵を作る
for (const [file, draw] of [
  [SKY.file, drawSkyFallback],
  [CAUSTICS.file, drawCausticsFallback],
] as const) {
  const source = resolve(srcDir, file.replace(/\.webp$/, '.png'))
  if (!existsSync(source)) writeFileSync(source, draw().toPng())
  await toWebp(source, resolve(publicDir, file))
}

// ブースの絵は、出展者の画像から毎回組み直す
const atlas = drawBoothAtlas(resolve(srcDir, 'exhibitors')).toPng()
await toWebp(atlas, resolve(publicDir, 'booth-atlas.webp'))

// 影と接地の暗がりは会場の形から焼く。ブースの数や配置、地形を変えたら焼き直す
// 量のテクスチャなので、縞が出ないよう劣化の無い形式で書く
const started = Date.now()
const lightmap = bakeLightmap().toPng()
const lightmapInfo = await sharp(lightmap).webp({ lossless: true }).toFile(resolve(publicDir, 'lightmap.webp'))
console.log(`lightmap.webp: ${kb(lightmapInfo.size)} (${((Date.now() - started) / 1000).toFixed(1)}s)`)
