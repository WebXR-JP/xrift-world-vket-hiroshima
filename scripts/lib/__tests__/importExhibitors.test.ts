import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { importExhibitors } from '../importExhibitors'

type Item = Record<string, unknown>

let work = ''
let from = ''
let root = ''
let panel: Buffer
let label: Buffer

const png = (width: number, height: number, color: string) =>
  sharp({ create: { width, height, channels: 3, background: color } }).png().toBuffer()

const put = (path: string, data: string | Buffer) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data)
}

const items = (n: number): Item[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `ex-${i}`,
    name: `出展 ${i}`,
    description: '紹介',
    url: 'https://example.com',
    shortUrl: `https://entry.example.com/go/ex-${i}`,
  }))

const writeExport = (list: Item[]) => {
  put(join(from, 'exhibitors.json'), JSON.stringify(list))
  put(join(from, 'blank/panel.png'), panel)
  for (const { id } of list) {
    if (!/^[\w-]+$/.test(String(id))) continue
    put(join(from, `panels/${id}.png`), panel)
    put(join(from, `labels/${id}.png`), label)
  }
}

/** フォルダの中のすべてのファイルの名前と中身 */
const snapshot = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((f) => join(dir, f))
    .filter((f) => statSync(f).isFile())
    .map((f) => `${relative(dir, f)} ${createHash('sha1').update(readFileSync(f)).digest('hex')}`)
    .sort()

beforeAll(async () => {
  panel = await png(1024, 472, '#336699')
  label = await png(512, 80, '#ffffff')
})

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), 'import-exhibitors-'))
  from = join(work, 'export')
  root = join(work, 'world')
  put(join(root, 'assets-src/exhibitors/panels/old.png'), 'old')
  put(join(root, 'src/exhibitors/exhibitors.json'), '[]')
  put(join(root, 'public/booth-atlas.webp'), 'old atlas')
  put(join(root, 'public/booth-hd/9.webp'), 'old hd')
})

afterEach(() => rmSync(work, { recursive: true, force: true }))

describe('出展データの取り込み', () => {
  it('公開する項目と使う絵だけを置き、前回の絵は残さない', async () => {
    writeExport(items(2))
    put(join(from, 'icons/ex-0.png'), 'icon')
    put(join(from, 'posters/ex-0.png'), 'poster')
    put(join(from, 'panels/not-listed.png'), 'x')
    expect((await importExhibitors(from, root)).count).toBe(2)
    expect(snapshot(root).map((l) => l.split(' ')[0])).toEqual([
      'assets-src/exhibitors/blank/panel.png',
      'assets-src/exhibitors/exhibitors.json',
      'assets-src/exhibitors/labels/ex-0.png',
      'assets-src/exhibitors/labels/ex-1.png',
      'assets-src/exhibitors/panels/ex-0.png',
      'assets-src/exhibitors/panels/ex-1.png',
      'public/board-atlas.webp',
      'public/booth-atlas.webp',
      'public/booth-hd/0.webp',
      'public/booth-hd/1.webp',
      'public/booth-hd/2.webp',
      'src/exhibitors/exhibitors.json',
    ])
    expect(JSON.parse(readFileSync(join(root, 'src/exhibitors/exhibitors.json'), 'utf8'))).toEqual(items(2))
    const meta = (file: string) => sharp(join(root, 'public', file)).metadata()
    expect(await meta('booth-atlas.webp')).toMatchObject({ format: 'webp', width: 1024, height: 1024, hasAlpha: false })
    expect(await meta('booth-hd/2.webp')).toMatchObject({ format: 'webp', width: 1024, height: 512, hasAlpha: false })
    expect(await meta('board-atlas.webp')).toMatchObject({ format: 'webp', width: 2048, hasAlpha: false })
  })

  it('取り込んだもの（assets-src/exhibitors）から組み直せる', async () => {
    writeExport(items(1))
    await importExhibitors(from, root)
    const before = snapshot(root)
    await importExhibitors(join(root, 'assets-src/exhibitors'), root)
    expect(snapshot(root)).toEqual(before)
    // 絵を 2 回ずつ書き出すので、既定の 5 秒では足りないことがある
  }, 20000)

  it.each<[string, () => void, string]>([
    ['余分な項目がある', () => writeExport([{ ...items(1)[0], contactName: '秘密の担当者' }]), 'contactName'],
    ['0 組', () => writeExport([]), '1 組もありません'],
    [
      'shortUrl が無い（古い書き出し）',
      () => writeExport([{ ...items(1)[0], shortUrl: undefined }]),
      '書き出しが古い',
    ],
    ['shortUrl が http://', () => writeExport([{ ...items(1)[0], shortUrl: 'http://localhost:8799/go/ex-0' }]), 'https://'],
    [
      'shortUrl が 81 字',
      () => writeExport([{ ...items(1)[0], shortUrl: `https://example.com/${'a'.repeat(61)}` }]),
      '80 字',
    ],
    ['33 組ある', () => writeExport(items(33)), '33 組'],
    ['区画の絵が無い', () => (writeExport(items(2)), rmSync(join(from, 'panels/ex-1.png'))), 'panels/ex-1.png'],
    ['名前の絵が無い', () => (writeExport(items(2)), rmSync(join(from, 'labels/ex-1.png'))), 'labels/ex-1.png'],
    ['ブランクの絵が無い', () => (writeExport(items(2)), rmSync(join(from, 'blank/panel.png'))), 'blank/panel.png'],
    ['絵の大きさが違う', () => (writeExport(items(2)), put(join(from, 'panels/ex-0.png'), label)), '1024 × 472'],
    ['絵が途中で切れている', () => (writeExport(items(1)), put(join(from, 'panels/ex-0.png'), panel.subarray(0, 200))), '画像として読めません'],
    ['id に ../ が入っている', () => writeExport([{ ...items(1)[0], id: '../../public/x' }]), '英数字とハイフン'],
    ['id が重なっている', () => writeExport([items(1)[0], { ...items(1)[0], id: 'EX-0' }]), '重なっています'],
    ['JSON が無い', () => mkdirSync(from), 'ファイルがありません'],
  ])('%s: 止まって、今のファイルは何も変わらない', async (_, prepare, message) => {
    prepare()
    const before = snapshot(root)
    const error = await importExhibitors(from, root).then(
      () => null,
      (e: Error) => e,
    )
    expect(error?.message).toContain(message)
    // 公開しない項目の値は、画面にも出さない
    expect(error?.message).not.toContain('秘密の担当者')
    expect(snapshot(root)).toEqual(before)
  })
})
