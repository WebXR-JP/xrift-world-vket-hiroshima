import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { BOARD_LABEL } from '../../src/components/Booths/boardAtlas.ts'
import { ATLAS, DESCRIPTION_BOARD } from '../../src/components/Booths/constants.ts'
import type { Exhibitor } from '../../src/exhibitors/index.ts'
import { checkExhibitors } from './checkExhibitors.ts'

/** 検査の済んだ書き出し。絵は PNG のまま、出展者と同じ並びで持つ */
export type ExhibitorSource = {
  exhibitors: Exhibitor[]
  panels: Buffer[]
  labels: Buffer[]
  /** 紹介文の浮くパネルの絵（528 × 432。全出展者にある） */
  descriptions: Buffer[]
  /** 余ったブースに出す「出展者募集中」の絵 */
  blank: Buffer
}

type Size = { w: number; h: number }

const PANEL: Size = { w: ATLAS.cellW, h: ATLAS.cellH }
const DESCRIPTION: Size = { w: DESCRIPTION_BOARD.image.w, h: DESCRIPTION_BOARD.image.h }

export const panelFile = (id: string) => `panels/${id}.png`
export const labelFile = (id: string) => `labels/${id}.png`
export const descriptionFile = (id: string) => `descriptions/${id}.png`
export const BLANK_FILE = 'blank/panel.png'
export const JSON_FILE = 'exhibitors.json'

export class ImportError extends Error {
  constructor(errors: readonly string[]) {
    super(`取り込みを止めました。ファイルは変えていません。\n${errors.map((e) => `- ${e}`).join('\n')}`)
  }
}

const readJson = (path: string): unknown => {
  if (!existsSync(path)) throw new ImportError([`${JSON_FILE}: ファイルがありません`])
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    // 元の誤りの文には中身の一部が入るので、そのまま出さない
    throw new ImportError([`${JSON_FILE}: JSON として読めません`])
  }
}

const readPng = async (dir: string, file: string, size: Size, errors: string[]): Promise<Buffer> => {
  const path = join(dir, file)
  if (!existsSync(path)) {
    errors.push(`${file}: ファイルがありません`)
    return Buffer.alloc(0)
  }
  const png = readFileSync(path)
  try {
    const { format, width, height } = await sharp(png).metadata()
    // 途中で切れたファイルを見つけるため、最後まで読む
    await sharp(png).stats()
    if (format !== 'png') errors.push(`${file}: PNG ではありません`)
    if (width !== size.w || height !== size.h) {
      errors.push(`${file}: 大きさが ${width} × ${height} です（${size.w} × ${size.h} にしてください）`)
    }
  } catch {
    errors.push(`${file}: 画像として読めません`)
  }
  return png
}

/** 書き出しを読んで検査する。誤りはまとめて ImportError で投げる。icons/・backdrops/ などは見ない */
export const loadExhibitorSource = async (dir: string): Promise<ExhibitorSource> => {
  const { exhibitors, errors } = checkExhibitors(readJson(join(dir, JSON_FILE)))
  // id はファイル名に使うので、確かめ終わるまで絵を読みに行かない
  if (errors.length > 0) throw new ImportError(errors)
  const panels = await Promise.all(exhibitors.map((e) => readPng(dir, panelFile(e.id), PANEL, errors)))
  const labels = await Promise.all(exhibitors.map((e) => readPng(dir, labelFile(e.id), BOARD_LABEL, errors)))
  const descriptions = await Promise.all(exhibitors.map((e) => readPng(dir, descriptionFile(e.id), DESCRIPTION, errors)))
  const blank = await readPng(dir, BLANK_FILE, PANEL, errors)
  if (errors.length > 0) throw new ImportError(errors)
  return { exhibitors, panels, labels, descriptions, blank }
}
