import { describe, expect, it } from 'vitest'
import { ATLAS_LABELS } from '../../Booths/constants'
import { EXHIBIT_BOOTHS } from '../../Booths/layout'
import { BOARD, ICON_DIAMETER, PANEL, PANEL_PARTS, boardIconPosition, boardToLocal, boardYaw, mapRadii } from '../layout'

const icons = EXHIBIT_BOOTHS.map(boardIconPosition)

describe('案内板の上のアイコンの位置', () => {
  it('32 個とも、縁の内側で右の欄より左にある', () => {
    expect(icons).toHaveLength(32)
    const r = ICON_DIAMETER / 2
    for (const [u, v] of icons) {
      expect(u - r).toBeGreaterThanOrEqual(BOARD.rim)
      expect(u + r).toBeLessThan(PANEL.left)
      expect(v - r).toBeGreaterThan(26)
      expect(v + r).toBeLessThanOrEqual(BOARD.height - BOARD.rim)
    }
  })

  it('アイコンどうしは重ならない', () => {
    for (let i = 0; i < icons.length; i++) {
      for (let j = i + 1; j < icons.length; j++) {
        const d = Math.hypot(icons[i][0] - icons[j][0], icons[i][1] - icons[j][1])
        expect(d).toBeGreaterThanOrEqual(ICON_DIAMETER)
      }
    }
  })

  it('各アイコンは自分の段の帯の中', () => {
    const { tiers } = mapRadii()
    const [cx, cy] = boardIconPosition({ position: [0, 0, 0] })
    EXHIBIT_BOOTHS.forEach((p, i) => {
      const d = Math.hypot(icons[i][0] - cx, icons[i][1] - cy)
      expect(d).toBeGreaterThan(tiers[p.tier].inner)
      expect(d).toBeLessThan(tiers[p.tier].outer)
    })
  })

  it('北が上、東が右', () => {
    const [, vNorth] = boardIconPosition({ position: [0, 0, -10] })
    const [uEast] = boardIconPosition({ position: [10, 0, 0] })
    const [u0, v0] = boardIconPosition({ position: [0, 0, 0] })
    expect(vNorth).toBeLessThan(v0)
    expect(uEast).toBeGreaterThan(u0)
  })
})

describe('出展名の絵', () => {
  it('右の欄の中で、大きなアイコンの下にあり、アトラスの絵と同じ縦横比', () => {
    const { name, bigIcon } = PANEL_PARTS
    expect(name.left).toBeGreaterThan(PANEL.left)
    expect(name.left + name.width).toBeLessThan(PANEL.right)
    expect(name.top).toBeGreaterThanOrEqual(bigIcon.v + bigIcon.diameter / 2)
    expect(name.width / name.height).toBeCloseTo(ATLAS_LABELS.w / ATLAS_LABELS.h)
  })
})

describe('案内板の置き場所', () => {
  it('板の左上・右下はローカル座標の角', () => {
    expect(boardToLocal(0, 0)).toEqual([-1.2, 0.75, 0])
    expect(boardToLocal(240, 150)).toEqual([1.2, -0.75, 0])
  })

  it('固定カメラの画角（横 約 74°）の外にある', () => {
    const yaw = boardYaw()
    const half = (BOARD.width / 200) * 1.05
    const ax = Math.cos(yaw)
    const az = -Math.sin(yaw)
    const tanHalf = Math.tan((23 * Math.PI) / 180) * (16 / 9)
    for (const s of [-1, 1]) {
      const x = BOARD.position[0] + ax * half * s
      const z = BOARD.position[2] + az * half * s
      expect(Math.abs(x) / (7.6 - z)).toBeGreaterThan(tanHalf)
    }
  })
})
