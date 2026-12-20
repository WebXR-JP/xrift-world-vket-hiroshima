import { describe, expect, it } from 'vitest'
import { BOARD_QR } from '../../../src/components/Booths/boardAtlas'
import { drawQrTile, qrModules } from '../qrTile'

describe('QR', () => {
  it('30 字ほどの URL は 3 型（29 × 29）に収まる', () => {
    expect(qrModules('https://example.com/hoshizora-terrace')).toHaveLength(29)
  })

  it('入稿システムの転送 URL は、pages.dev（56 字）で 4 型（33 × 33）、独自ドメイン（38 字）で 3 型', () => {
    expect(qrModules('https://xrift-vket-hiroshima-entry.pages.dev/go/cc2d5747')).toHaveLength(33)
    expect(qrModules('https://showport.xrift.net/go/cc2d5747')).toHaveLength(29)
  })

  it('URL が長いほど点の数が増える', () => {
    const long = `https://example.com/${'a'.repeat(120)}`
    expect(qrModules(long).length).toBeGreaterThan(29)
  })

  it('絵は決まった大きさで、外側の余白は白、左上は位置合わせの黒い角', () => {
    const tile = drawQrTile('https://example.com/a')
    const { size, quiet } = BOARD_QR
    expect(tile).toHaveLength(size * size * 3)
    const px = (x: number, y: number) => tile[(y * size + x) * 3]
    expect(px(quiet - 1, quiet - 1)).toBe(0xff)
    expect(px(quiet + 1, quiet + 1)).toBeLessThan(0x40)
    expect(px(size - quiet, size - quiet)).toBe(0xff)
  })
})
