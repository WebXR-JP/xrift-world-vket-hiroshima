import { MeshBasicMaterial, SRGBColorSpace, TextureLoader, type WebGLRenderer } from 'three'
import { hdCellFile } from './constants'
import { BOOTH_LOD, pickEvictions } from './lod'

type Entry = {
  material: MeshBasicMaterial | null
  /** 最後に使うと言われた回（古いものから片付ける） */
  usedAt: number
}

/**
 * セルの大きい絵（booth-hd/<セル>.webp）の読み込みと片付け。読み込みは待たず（Suspense にしない）、
 * 読み終えたら GPU へ送ってから onLoad で知らせる（差し替えの瞬間に止まらないように）。
 * 読み込みに失敗した絵は小さい絵のまま（片付けられたあとで、また使うときに読み直す）
 */
export class HdTextureCache {
  private readonly entries = new Map<number, Entry>()
  private readonly loader = new TextureLoader()
  private round = 0

  constructor(
    private readonly baseUrl: string,
    private readonly gl: WebGLRenderer,
    private readonly onLoad: () => void,
  ) {}

  /** いま使うセル（描くものと先読み）。まだ無いものは読み始め、使わなくなったものは keep 枚を超えたら片付ける */
  use(cells: readonly number[]): void {
    this.round++
    for (const cell of cells) {
      const entry = this.entries.get(cell) ?? this.load(cell)
      entry.usedAt = this.round
    }
    const unused = [...this.entries]
      .filter(([cell]) => !cells.includes(cell))
      .sort((a, b) => a[1].usedAt - b[1].usedAt)
      .map(([cell]) => cell)
    for (const cell of pickEvictions(unused, BOOTH_LOD.keep)) this.drop(cell)
  }

  /** 読み終えたセルのマテリアル。読み込み中・失敗・片付け済みは null */
  material(cell: number): MeshBasicMaterial | null {
    return this.entries.get(cell)?.material ?? null
  }

  /** すべて片付ける（読み込み中のものは、読み終えたときに捨てる）。また use すれば読み直す */
  dispose(): void {
    for (const cell of [...this.entries.keys()]) this.drop(cell)
  }

  private load(cell: number): Entry {
    const entry: Entry = { material: null, usedAt: this.round }
    this.entries.set(cell, entry)
    this.loader.load(`${this.baseUrl}${hdCellFile(cell)}`, (texture) => {
      // 読み終える前に片付けたものは捨てる
      if (this.entries.get(cell) !== entry) {
        texture.dispose()
        return
      }
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 8
      entry.material = new MeshBasicMaterial({ map: texture, vertexColors: true })
      this.gl.initTexture(texture)
      this.onLoad()
    })
    return entry
  }

  private drop(cell: number): void {
    const material = this.entries.get(cell)?.material
    material?.map?.dispose()
    material?.dispose()
    this.entries.delete(cell)
  }
}
