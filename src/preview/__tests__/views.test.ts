import { describe, expect, it } from 'vitest'
import { EXHIBIT_BOOTHS } from '../../components/Booths/layout'
import { VENUE } from '../../constants'
import { EXHIBITORS } from '../../exhibitors'
import { resolvePreviewView } from '../views'

describe('resolvePreviewView', () => {
  it('知らない名前は全景', () => {
    expect(resolvePreviewView(null).name).toBe('overview')
    expect(resolvePreviewView('xxx').name).toBe('overview')
  })

  it('カメラの絵は 16:9 で、カメラゾーンのブースの正面の目の高さから広い画角で', () => {
    const v = resolvePreviewView('camera')
    expect(v.aspect).toBeCloseTo(16 / 9)
    expect(v.position[0]).toBe(0)
    expect(v.position[2]).toBeGreaterThan(5)
    expect(v.position[1]).toBeLessThan(2)
    expect(v.fov).toBeGreaterThanOrEqual(45)
  })

  it('ブースの絵は 1 段目のブースの前から見る', () => {
    const v = resolvePreviewView('booth')
    expect(v.position[1]).toBeGreaterThan(1.5)
    expect(Math.hypot(v.target[0], v.target[2])).toBeGreaterThan(12)
  })

  it('ブランクの絵も段の上のブースを見る（出展者で埋まっていれば出展ブース）', () => {
    const v = resolvePreviewView('blank')
    expect(v.name).toBe(EXHIBITORS.length < EXHIBIT_BOOTHS.length ? 'blank' : 'booth')
    expect(Math.hypot(v.target[0], v.target[2])).toBeGreaterThan(12)
  })

  it('段の中の絵は 2 段目の通路の目の高さから、同じ段の反対の側を見る', () => {
    const v = resolvePreviewView('tier')
    expect(v.position[1]).toBeCloseTo(VENUE.tiers[1].y + 1.6)
    expect(Math.hypot(v.position[0], v.position[2])).toBeGreaterThan(VENUE.tiers[1].rIn)
    expect(Math.sign(v.target[0])).toBe(-Math.sign(v.position[0]))
  })
})
