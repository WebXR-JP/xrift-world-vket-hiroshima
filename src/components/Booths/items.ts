/**
 * 机の上の頒布物（本と小物）とポップの札の並べ方。3 通りを用意し、出展者の ID から決める
 * （入稿システムのプレビューも同じ並びにするため。向こうの Booth3D/world/items.ts はここから写す）
 */
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { clothFrame, tableArea } from './table'

/** B5 の本 1 冊（m） */
export const BOOK = { w: 0.182, d: 0.257, t: 0.007 } as const

/** ポップの札（A5 より一回り大きい横長、m）と、後ろへの傾き。遠目でも「サイトを見る」が読めるように */
export const POP = { w: 0.25, h: 0.177, t: 0.01, lean: 0.28 } as const

type Book = { kind: 'stack'; x: number; z: number; count: number; yaw?: number } | { kind: 'stand'; x: number; z: number; lean?: number }
type Goods = { kind: 'acrylic' | 'board'; x: number; z: number; yaw?: number }
type Pop = { x: number; z: number; yaw: number }
type Pattern = { books: Book[]; goods: Goods[]; pop: Pop }

/**
 * 並べ方。x は机の左端から、z は机の前の縁から奥への距離（m）。本は 8、小物は 4 にそろえる
 * （広場のブースは映すブースに合わせて並べ替えるので、数が同じだと行列を書き換えるだけで済む）
 */
export const ITEM_PATTERNS: readonly Pattern[] = [
  {
    books: [
      { kind: 'stack', x: 0.95, z: 0.16, count: 9 },
      { kind: 'stack', x: 1.17, z: 0.16, count: 12, yaw: 0.04 },
      { kind: 'stack', x: 1.39, z: 0.16, count: 7, yaw: -0.05 },
      { kind: 'stand', x: 1.06, z: 0.36 },
      { kind: 'stand', x: 1.3, z: 0.36, lean: 0.3 },
      { kind: 'stack', x: 1.85, z: 0.17, count: 5, yaw: 0.1 },
      { kind: 'stack', x: 2.07, z: 0.17, count: 4 },
      { kind: 'stand', x: 1.96, z: 0.37 },
    ],
    goods: [
      { kind: 'acrylic', x: 0.25, z: 0.14 },
      { kind: 'acrylic', x: 0.4, z: 0.16, yaw: -0.15 },
      { kind: 'board', x: 0.33, z: 0.33 },
      { kind: 'acrylic', x: 2.27, z: 0.15, yaw: 0.2 },
    ],
    pop: { x: 0.64, z: 0.12, yaw: 0.1 },
  },
  {
    books: [
      { kind: 'stack', x: 0.42, z: 0.16, count: 6 },
      { kind: 'stack', x: 0.64, z: 0.16, count: 8, yaw: -0.04 },
      { kind: 'stand', x: 0.53, z: 0.37 },
      { kind: 'stack', x: 1.2, z: 0.16, count: 11 },
      { kind: 'stack', x: 1.42, z: 0.16, count: 10, yaw: 0.06 },
      { kind: 'stand', x: 1.31, z: 0.37, lean: 0.32 },
      { kind: 'stack', x: 1.86, z: 0.18, count: 3, yaw: -0.12 },
      { kind: 'stand', x: 1.86, z: 0.38 },
    ],
    goods: [
      { kind: 'board', x: 2.2, z: 0.3, yaw: -0.1 },
      { kind: 'acrylic', x: 2.13, z: 0.11 },
      { kind: 'acrylic', x: 2.29, z: 0.12, yaw: 0.18 },
      { kind: 'acrylic', x: 1.63, z: 0.13, yaw: 0.1 },
    ],
    pop: { x: 0.94, z: 0.12, yaw: -0.1 },
  },
  {
    books: [
      { kind: 'stack', x: 0.8, z: 0.16, count: 8 },
      { kind: 'stand', x: 0.8, z: 0.37 },
      { kind: 'stack', x: 1.5, z: 0.16, count: 13 },
      { kind: 'stack', x: 1.72, z: 0.16, count: 9, yaw: -0.05 },
      { kind: 'stand', x: 1.61, z: 0.37, lean: 0.28 },
      { kind: 'stack', x: 2.17, z: 0.17, count: 4, yaw: 0.08 },
      { kind: 'stack', x: 0.3, z: 0.18, count: 3, yaw: 0.15 },
      { kind: 'stand', x: 2.17, z: 0.37 },
    ],
    goods: [
      { kind: 'board', x: 1.12, z: 0.3 },
      { kind: 'acrylic', x: 1.05, z: 0.11, yaw: -0.1 },
      { kind: 'acrylic', x: 1.19, z: 0.12, yaw: 0.12 },
      { kind: 'board', x: 0.3, z: 0.38, yaw: 0.08 },
    ],
    pop: { x: 0.55, z: 0.12, yaw: 0.08 },
  },
]

export const BOOKS_PER_BOOTH = ITEM_PATTERNS[0].books.length
export const GOODS_PER_BOOTH = ITEM_PATTERNS[0].goods.length

/** ID の文字列から 32bit の数（FNV-1a）。入稿システムの src/shared/boothPanel/clothColor.ts の hashId と同じ */
export const hashId = (id: string): number => {
  let h = 0x811c9dc5
  for (const ch of id) {
    h ^= ch.codePointAt(0) ?? 0
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

/** 出展者の並べ方の番号。布の色（hashId の下の桁）とそろわないよう、上の桁を使う */
export const itemPatternFor = (id: string): number => (hashId(id) >>> 16) % ITEM_PATTERNS.length

const HIDDEN = new Matrix4().makeScale(0, 0, 0)

/** 机の上の位置（布の上の面）へ */
const onTable = (x: number, z: number): Vector3 => {
  const a = tableArea()
  return new Vector3(a.x0 + x, clothFrame().top + 0.002, a.z1 - z)
}

const compose = (pos: Vector3, rotation: Euler, scale: Vector3) =>
  new Matrix4().compose(pos, new Quaternion().setFromEuler(rotation), scale)

/** 底の中心が原点の箱を、後ろへ lean 傾けて立てたとき、手前の下の角が机に着くよう持ち上げる高さ */
export const standLift = (depth: number, lean: number): number => (depth / 2) * Math.cos(lean)

const bookMatrix = (book: Book): Matrix4 => {
  const p = onTable(book.x, book.z)
  if (book.kind === 'stack') {
    return compose(p, new Euler(0, book.yaw ?? 0, 0), new Vector3(BOOK.w, BOOK.t * book.count, BOOK.d))
  }
  // 見本誌は表紙を手前へ向けて立て、後ろへ傾ける（表紙は箱の上の面なので、X 軸回りに起こす）
  const lean = book.lean ?? 0.24
  p.y += standLift(BOOK.d, lean)
  return compose(p, new Euler(Math.PI / 2 - lean, 0, 0), new Vector3(BOOK.w, BOOK.t * 2, BOOK.d))
}

const goodsMatrix = (goods: Goods): Matrix4 => {
  const p = onTable(goods.x, goods.z)
  if (goods.kind === 'acrylic') return compose(p, new Euler(0, goods.yaw ?? 0, 0), new Vector3(0.1, 0.15, 0.012))
  // 缶バッジの見本の板は、立てかけて後ろへ傾ける
  const lean = 0.35
  p.z -= 0.04
  return compose(p, new Euler(-lean, goods.yaw ?? 0, 0), new Vector3(0.24, 0.2, 0.02))
}

/** 1 つのブースの本の行列（ブースのローカル）。ブランクブースは何も置かない */
export const bookMatrices = (pattern: number, blank: boolean): Matrix4[] =>
  ITEM_PATTERNS[pattern].books.map((b) => (blank ? HIDDEN.clone() : bookMatrix(b)))

export const goodsMatrices = (pattern: number, blank: boolean): Matrix4[] =>
  ITEM_PATTERNS[pattern].goods.map((g) => (blank ? HIDDEN.clone() : goodsMatrix(g)))

/** ポップの札の行列。来場者の側（+Z）を向けて立て、後ろへ傾ける。ブランクブースには置かない */
export const popMatrix = (pattern: number, blank: boolean): Matrix4 => {
  if (blank) return HIDDEN.clone()
  const { x, z, yaw } = ITEM_PATTERNS[pattern].pop
  return compose(onTable(x, z), new Euler(-POP.lean, yaw, 0, 'YXZ'), new Vector3(POP.w, POP.h, POP.t))
}
