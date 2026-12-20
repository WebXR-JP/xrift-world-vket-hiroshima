import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { HD_CELL, hdCellFile } from '../../src/components/Booths/constants.ts'
import { composeBoardAtlas } from './boardAtlasImage.ts'
import { atlasCells, composeBoothAtlas, composeHdCell } from './boothAtlas.ts'
import { BLANK_FILE, type ExhibitorSource, JSON_FILE, descriptionFile, labelFile, loadExhibitorSource, panelFile } from './exhibitorSource.ts'

const OUT = {
  source: 'assets-src/exhibitors',
  json: 'src/exhibitors/exhibitors.json',
  atlas: 'public/booth-atlas.webp',
  hd: `public/${HD_CELL.dir}`,
  board: 'public/board-atlas.webp',
} as const

type OutKey = keyof typeof OUT

/** 作った絵（public/ に置くもの） */
type Images = { atlas: Buffer; hd: Buffer[]; board: Buffer }

const write = (path: string, data: string | Buffer) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, data)
}

/**
 * 新しいファイルを作業フォルダにすべて書き終えてから、名前の付け替えで入れ替える
 * （書いている途中で失敗しても、今のファイルを壊さないため）。大きい絵はフォルダごと入れ替え、前回の余りを残さない
 */
const replaceAll = (root: string, source: ExhibitorSource, images: Images) => {
  const work = join(root, 'assets-src', '.exhibitors-import')
  const json = `${JSON.stringify(source.exhibitors, null, 2)}\n`
  rmSync(work, { recursive: true, force: true })
  try {
    const next: Record<OutKey, string> = {
      source: join(work, 'next'),
      json: join(work, 'data.json'),
      atlas: join(work, 'atlas.webp'),
      hd: join(work, HD_CELL.dir),
      board: join(work, 'board.webp'),
    }
    write(join(next.source, JSON_FILE), json)
    write(join(next.source, BLANK_FILE), source.blank)
    source.exhibitors.forEach(({ id }, i) => {
      write(join(next.source, panelFile(id)), source.panels[i])
      write(join(next.source, labelFile(id)), source.labels[i])
      write(join(next.source, descriptionFile(id)), source.descriptions[i])
    })
    write(next.json, json)
    write(next.atlas, images.atlas)
    write(next.board, images.board)
    images.hd.forEach((hd, cell) => write(join(work, hdCellFile(cell)), hd))

    mkdirSync(join(work, 'old'))
    for (const key of Object.keys(OUT) as OutKey[]) {
      const to = join(root, OUT[key])
      mkdirSync(dirname(to), { recursive: true })
      if (existsSync(to)) renameSync(to, join(work, 'old', key))
      renameSync(next[key], to)
    }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

export type ImportResult = { count: number; atlasBytes: number; hdBytes: number[]; boardBytes: number }

/** 書き出し（from）を検査し、通ったときだけ root（ワールドのリポジトリ）のファイルを置き換える */
export const importExhibitors = async (from: string, root: string): Promise<ImportResult> => {
  const source = await loadExhibitorSource(from)
  const cells = atlasCells(source)
  const images: Images = {
    atlas: await composeBoothAtlas(cells),
    // 余ったブース（ブランク）のセルには説明の絵が無いので、地の色のままにする
    hd: await Promise.all(cells.map((cell, i) => composeHdCell(cell, source.descriptions[i] ?? null))),
    board: await composeBoardAtlas({ ...source, cells }),
  }
  replaceAll(root, source, images)
  return {
    count: source.exhibitors.length,
    atlasBytes: images.atlas.length,
    hdBytes: images.hd.map((b) => b.length),
    boardBytes: images.board.length,
  }
}
