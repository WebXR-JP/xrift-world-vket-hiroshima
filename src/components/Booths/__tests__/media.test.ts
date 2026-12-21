import { describe, expect, it } from 'vitest'
import type { Exhibitor } from '../../../exhibitors'
import type { BoothDress } from '../dressing'
import { type BoothPlacement, EXHIBIT_BOOTHS } from '../layout'
import {
  boothExhibitors,
  boothModelTargets,
  boothStandingTargets,
  boothVideoTargets,
  boothYouTubeTargets,
} from '../media'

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
  exhibitor('model', {
    models: [
      { modelUrl: 'https://example.com/models/a.glb', modelPlacement: 'tableCenter', modelScale: 1 },
      { modelUrl: 'https://example.com/models/b.glb', modelPlacement: 'sideLeft', modelScale: 0.5 },
      { modelUrl: 'https://example.com/models/c.glb', modelPlacement: 'tableRight' },
    ],
  }),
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

  it('3D オブジェクトをすべて展開して選び、modelScale が無いものは 1 にする', () => {
    const models = boothModelTargets(placements, dresses, [0, 1, 2, 3], exhibitors)
    expect(models.map((t) => [t.index, t.modelUrl, t.modelPlacement, t.modelScale])).toEqual([
      [2, 'https://example.com/models/a.glb', 'tableCenter', 1],
      [2, 'https://example.com/models/b.glb', 'sideLeft', 0.5],
      [2, 'https://example.com/models/c.glb', 'tableRight', 1],
    ])
  })

  it('3D オブジェクトが無い出展者・ブランクブースは対象にしない', () => {
    expect(boothModelTargets(placements, dresses, [0, 1], exhibitors)).toEqual([])
  })

  it('YouTube の紹介動画と立ち絵画像がある出展者だけを選ぶ', () => {
    const extras = [
      exhibitor('yt', {
        youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        standingUrl: 'https://entry.example.com/standings/a.png',
        standingScale: 1.2,
        standingOffsetX: 0.1,
      }),
      exhibitor('plain'),
      exhibitor('yt2', { youtubeUrl: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' }),
      exhibitor('standing', { standingUrl: 'https://entry.example.com/standings/b.png' }),
    ]
    // 段の 2 は 2 番、0・3 は 0 番の出展者（どちらも YouTube あり）。立ち絵は 0 番だけ
    expect(boothYouTubeTargets(placements, dresses, [0, 1, 2, 3], extras).map((t) => [t.index, t.youtubeUrl])).toEqual([
      [0, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
      [2, 'https://www.youtube.com/watch?v=aaaaaaaaaaa'],
      [3, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
    ])
    expect(boothStandingTargets(placements, dresses, [0, 1, 2, 3], extras)).toEqual([
      {
        index: 0,
        exhibitor: extras[0],
        placement: placements[0],
        standingUrl: 'https://entry.example.com/standings/a.png',
        standingScale: 1.2,
        standingOffsetX: 0.1,
      },
      {
        index: 3,
        exhibitor: extras[0],
        placement: placements[3],
        standingUrl: 'https://entry.example.com/standings/a.png',
        standingScale: 1.2,
        standingOffsetX: 0.1,
      },
    ])
    const defaults = boothStandingTargets(
      placements,
      [{ cell: 1, blank: false }],
      [0],
      [exhibitor('plain'), exhibitor('standing', { standingUrl: 'https://entry.example.com/standings/b.png' })],
    )
    expect(defaults[0]).toMatchObject({ index: 0, standingScale: 1, standingOffsetX: 0 })
  })

  it('実データの並びでも、広場のブースは段のブースの番号の次', () => {
    expect(EXHIBIT_BOOTHS.length).toBe(26)
  })
})
