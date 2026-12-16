import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { composeBoothAtlas } from './boothAtlas.ts'
import { BLANK_FILE, type ExhibitorSource, JSON_FILE, labelFile, loadExhibitorSource, panelFile } from './exhibitorSource.ts'

const OUT = {
  source: 'assets-src/exhibitors',
  json: 'src/exhibitors/exhibitors.json',
  atlas: 'public/booth-atlas.webp',
} as const

const write = (path: string, data: string | Buffer) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data)
}

/**
 * 新しいファイルを作業フォルダにすべて書き終えてから、名前の付け替えで入れ替える
 * （書いている途中で失敗しても、今のファイルを壊さないため）
 */
const replaceAll = (root: string, source: ExhibitorSource, atlas: Buffer) => {
  const work = join(root, 'assets-src', '.exhibitors-import')
  const json = `${JSON.stringify(source.exhibitors, null, 2)}\n`
  rmSync(work, { recursive: true, force: true })
  try {
    const next = join(work, 'next')
    write(join(next, JSON_FILE), json)
    write(join(next, BLANK_FILE), source.blank)
    source.exhibitors.forEach(({ id }, i) => {
      write(join(next, panelFile(id)), source.panels[i])
      write(join(next, labelFile(id)), source.labels[i])
    })
    write(join(work, 'data.json'), json)
    write(join(work, 'atlas.webp'), atlas)

    for (const path of Object.values(OUT)) mkdirSync(dirname(join(root, path)), { recursive: true })
    if (existsSync(join(root, OUT.source))) renameSync(join(root, OUT.source), join(work, 'old'))
    renameSync(next, join(root, OUT.source))
    renameSync(join(work, 'atlas.webp'), join(root, OUT.atlas))
    renameSync(join(work, 'data.json'), join(root, OUT.json))
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

/** 書き出し（from）を検査し、通ったときだけ root（ワールドのリポジトリ）のファイルを置き換える */
export const importExhibitors = async (from: string, root: string): Promise<{ count: number; atlasBytes: number }> => {
  const source = await loadExhibitorSource(from)
  const atlas = await composeBoothAtlas(source)
  replaceAll(root, source, atlas)
  return { count: source.exhibitors.length, atlasBytes: atlas.length }
}
