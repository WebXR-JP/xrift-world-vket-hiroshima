import QRCode from 'qrcode'
import { BOARD_QR } from '../../src/components/Booths/boardAtlas.ts'

/** QR の点の色。案内板の紺（ブースの床の色）にそろえる。白との差は十分にある */
const DARK = [0x2a, 0x25, 0x60] as const
const LIGHT = [0xff, 0xff, 0xff] as const

/**
 * URL の QR の点（true が黒）。誤り訂正は一番低い L にする。
 * 汚れや欠けの無い画面越しに読むので、点を大きくできる（版を小さくできる）ほうを取る
 */
export const qrModules = (url: string): boolean[][] => {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: 'L' })
  return Array.from({ length: modules.size }, (_, r) =>
    Array.from({ length: modules.size }, (_, c) => modules.get(r, c) === 1),
  )
}

/** 点 i の始まりの px。版によらず、同じ大きさの四角に広げる（点の幅は 1px ほど違ってよい） */
const edge = (i: number, n: number, inner: number): number => BOARD_QR.quiet + Math.round((i * inner) / n)

/** QR 1 組の絵（RGB の生のバイト列、BOARD_QR.size 四方）。外側の白い余白も含む */
export const drawQrTile = (url: string): Buffer => {
  const modules = qrModules(url)
  const n = modules.length
  const size = BOARD_QR.size
  const inner = size - BOARD_QR.quiet * 2
  const out = Buffer.alloc(size * size * 3)
  for (let i = 0; i < size * size; i++) out.set(LIGHT, i * 3)
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!modules[r][c]) continue
      for (let y = edge(r, n, inner); y < edge(r + 1, n, inner); y++) {
        for (let x = edge(c, n, inner); x < edge(c + 1, n, inner); x++) out.set(DARK, (y * size + x) * 3)
      }
    }
  }
  return out
}
