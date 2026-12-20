import { describe, expect, it } from 'vitest'
import { checkExhibitors } from '../checkExhibitors'

const base = {
  id: 'ex-0',
  name: '出展',
  description: '紹介',
  url: 'https://example.com',
  shortUrl: 'https://entry.example.com/go/ex-0',
}

describe('exhibitors.json の検査', () => {
  it('動画・3D オブジェクトの任意項目を通し、無い項目は付けない', () => {
    expect(checkExhibitors([base])).toEqual({ exhibitors: [base], errors: [] })
    const withMedia = {
      ...base,
      videoUrl: 'https://example.com/videos/ex-0.mp4',
      modelUrl: 'https://example.com/models/ex-0.glb',
      modelPlacement: 'table',
    }
    expect(checkExhibitors([withMedia])).toEqual({ exhibitors: [withMedia], errors: [] })
  })

  it.each([
    [{ videoUrl: 'http://example.com/v.mp4' }, 'videoUrl が https://'],
    [{ videoUrl: 1 }, 'videoUrl が文字列'],
    [{ modelUrl: 'http://example.com/m.glb', modelPlacement: 'left' }, 'modelUrl が https://'],
    [{ modelUrl: 'https://example.com/m.glb' }, '両方あるか両方無いか'],
    [{ modelPlacement: 'left' }, '両方あるか両方無いか'],
    [{ modelUrl: 'https://example.com/m.glb', modelPlacement: 'front' }, 'modelPlacement'],
  ])('任意項目が不正（%o）なら止める', (patch, message) => {
    const { exhibitors, errors } = checkExhibitors([{ ...base, ...patch }])
    expect(exhibitors).toEqual([])
    expect(errors.join('\n')).toContain(message)
  })
})
