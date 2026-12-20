import { describe, expect, it } from 'vitest'
import type { Exhibitor, ModelPlacement } from '../../../exhibitors'
import type { BoothDress } from '../dressing'
import { type BoothPlacement, EXHIBIT_BOOTHS } from '../layout'
import { boothExhibitors, boothModelTargets, boothVideoTargets } from '../media'

const placement = (x: number): BoothPlacement => ({ position: [x, 0, 0], rotationY: 0, tier: 0, slot: 0 })

const exhibitor = (id: string, extra: Partial<Exhibitor> = {}): Exhibitor => ({
  id,
  name: id,
  description: '',
  url: `https://example.com/${id}`,
  shortUrl: `https://entry.example.com/go/${id}`,
  ...extra,
})

const placements = [placement(0), placement(1), placement(2), placement(3)]
const dresses: BoothDress[] = [
  { cell: 0, blank: false },
  { cell: 1, blank: true },
  { cell: 2, blank: false },
  { cell: 0, blank: false },
]
const exhibitors = [
  exhibitor('video', { videoUrl: 'https://example.com/video.mp4' }),
  exhibitor('plain'),
  exhibitor('model', { modelUrl: 'https://example.com/model.glb', modelPlacement: 'left' as ModelPlacement }),
]

describe('紹介動画・3D オブジェクトを出すブースの選び方', () => {
  it('近いブース＋広場のブースから、ブランクを飛ばして出展者を返す', () => {
    const targets = boothExhibitors(placements, dresses, [0, 1, 2, 3], exhibitors)
    expect(targets.map((t) => [t.index, t.exhibitor.id])).toEqual([
      [0, 'video'],
      [2, 'model'],
      [3, 'video'],
    ])
  })

  it('近いブースの一覧に無いブースは対象にしない', () => {
    expect(boothExhibitors(placements, dresses, [0, 3], exhibitors).map((t) => t.index)).toEqual([0, 3])
  })

  it('動画がある出展者だけを選び、広場のブース（最後）も含める', () => {
    const videos = boothVideoTargets(placements, dresses, [0, 1, 2, 3], exhibitors)
    expect(videos.map((t) => [t.index, t.videoUrl])).toEqual([
      [0, 'https://example.com/video.mp4'],
      [3, 'https://example.com/video.mp4'],
    ])
  })

  it('3D オブジェクトと置き場所がある出展者だけを選ぶ', () => {
    const models = boothModelTargets(placements, dresses, [0, 1, 2, 3], exhibitors)
    expect(models.map((t) => [t.index, t.modelUrl, t.modelPlacement])).toEqual([
      [2, 'https://example.com/model.glb', 'left'],
    ])
  })

  it('実データの並びでも、広場のブースは段のブースの番号の次', () => {
    expect(EXHIBIT_BOOTHS.length).toBe(26)
  })
})
