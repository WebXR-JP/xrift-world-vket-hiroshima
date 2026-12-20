import { describe, expect, it } from 'vitest'
import { checkExhibitors } from '../checkExhibitors'

const base = {
  id: 'ex-0',
  name: '出展',
  description: '紹介',
  url: 'https://example.com',
  shortUrl: 'https://entry.example.com/go/ex-0',
}

const model = (placement: string, scale?: number) => ({
  modelUrl: `https://example.com/models/ex-0/${placement}.glb`,
  modelPlacement: placement,
  ...(scale !== undefined ? { modelScale: scale } : {}),
})

describe('exhibitors.json の検査', () => {
  it('動画・3D オブジェクトの任意項目を通し、無い項目は付けない', () => {
    expect(checkExhibitors([base])).toEqual({ exhibitors: [base], errors: [] })
    const withVideo = {
      ...base,
      videoUrl: 'https://example.com/videos/ex-0.mp4',
    }
    expect(checkExhibitors([withVideo])).toEqual({ exhibitors: [withVideo], errors: [] })
    const withOne = { ...base, models: [model('tableCenter', 1)] }
    expect(checkExhibitors([withOne])).toEqual({ exhibitors: [withOne], errors: [] })
  })

  it('3D オブジェクトは 0〜3 個・置き場所は重複なしで通し、modelScale は無くてもよい', () => {
    for (const count of [0, 1, 2, 3]) {
      const placements = ['tableLeft', 'tableCenter', 'tableRight', 'sideLeft', 'sideRight'].slice(0, count)
      const models = placements.map((p, i) => (i === 0 ? model(p) : model(p, i === 1 ? 0.3 : 1.5)))
      const item = { ...base, models }
      expect(checkExhibitors([item])).toEqual({ exhibitors: [item], errors: [] })
    }
  })

  it.each([
    [{ models: 'none' }, 'models が配列ではありません'],
    [
      {
        models: [
          model('tableLeft'),
          model('tableCenter'),
          model('tableRight'),
          model('sideLeft'),
        ],
      },
      '3 つまで',
    ],
    [{ models: [model('tableCenter'), model('tableCenter')] }, '同じ置き場所'],
    [{ models: [{ modelUrl: 'http://example.com/m.glb', modelPlacement: 'tableCenter' }] }, 'modelUrl が https://'],
    [{ models: [{ modelUrl: 1, modelPlacement: 'tableCenter' }] }, 'modelUrl が文字列'],
    [{ models: [{ modelUrl: 'https://example.com/m.glb', modelPlacement: 'table' }] }, 'modelPlacement'],
    [{ models: [{ modelUrl: 'https://example.com/m.glb', modelPlacement: 'front' }] }, 'modelPlacement'],
    [{ models: ['not-object'] }, '項目の集まりではありません'],
    [{ models: [{ ...model('tableCenter'), extra: 'x' }] }, '公開しない項目'],
    [{ models: [model('tableCenter', 0.29)] }, 'modelScale'],
    [{ models: [model('tableCenter', 1.51)] }, 'modelScale'],
    [{ models: [model('tableCenter', Number.NaN)] }, 'modelScale'],
    [{ models: [model('tableCenter', Number.POSITIVE_INFINITY)] }, 'modelScale'],
    [{ models: [{ modelUrl: 'https://example.com/m.glb', modelPlacement: 'tableCenter', modelScale: '1' }] }, 'modelScale'],
    [{ modelUrl: 'https://example.com/m.glb', modelPlacement: 'tableCenter' }, '公開しない項目'],
    [{ modelUrl: 'https://example.com/m.glb' }, '公開しない項目'],
    [{ modelPlacement: 'tableCenter' }, '公開しない項目'],
    [{ videoUrl: 'http://example.com/v.mp4' }, 'videoUrl が https://'],
    [{ videoUrl: 1 }, 'videoUrl が文字列'],
  ])('任意項目が不正（%o）なら止める', (patch, message) => {
    const { exhibitors, errors } = checkExhibitors([{ ...base, ...patch }])
    expect(exhibitors).toEqual([])
    expect(errors.join('\n')).toContain(message)
  })

  it('古い単体の modelUrl・modelPlacement は未知の項目として止める', () => {
    const { exhibitors, errors } = checkExhibitors([
      { ...base, modelUrl: 'https://example.com/m.glb', modelPlacement: 'table' },
    ])
    expect(exhibitors).toEqual([])
    expect(errors.join('\n')).toContain('modelUrl、modelPlacement')
  })
})
