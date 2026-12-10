import { BOOTH_COUNTS } from '../constants'
import { transformY } from '../utils/colliderBox'
import { computeBoothLayout } from '../components/Booths/layout'
import { BOARD, boardYaw } from '../components/GuideBoard/layout'

export type PreviewViewName = 'overview' | 'camera' | 'booth' | 'board'

export type PreviewView = {
  name: PreviewViewName
  position: [number, number, number]
  target: [number, number, number]
  fov: number
  /** 見本の画像に合わせた縦横比（幅 / 高さ） */
  aspect: number
}

const boothView = (): PreviewView => {
  // 1 段目の東側の最初のブースを、VDP のプレビューと同じく正面やや上から見る
  const booth = computeBoothLayout(BOOTH_COUNTS).find((p) => p.tier === 0 && p.position[0] > 0)
  if (!booth) throw new Error('1 段目のブースが見つからない')
  return {
    name: 'booth',
    position: transformY([0, 3.0, 9.4], booth.position, booth.rotationY),
    target: transformY([0, 1.35, -0.3], booth.position, booth.rotationY),
    fov: 45,
    aspect: 1400 / 900,
  }
}

/** 案内板を正面から、立った人の目の高さで見る */
const boardView = (): PreviewView => ({
  name: 'board',
  position: transformY([0, 1.55, 2.6], BOARD.position, boardYaw()),
  target: transformY([0, BOARD.centerY, 0], BOARD.position, boardYaw()),
  fov: 45,
  aspect: 16 / 9,
})

/** 見本 01〜03 と同じ構図の固定カメラ */
export const resolvePreviewView = (name: string | null): PreviewView => {
  switch (name) {
    case 'camera':
      return { name: 'camera', position: [0, 1.6, 7.6], target: [0, 2.2, -1], fov: 46, aspect: 16 / 9 }
    case 'booth':
      return boothView()
    case 'board':
      return boardView()
    default:
      return { name: 'overview', position: [0, 18, 40], target: [0, 3.5, -14], fov: 52, aspect: 16 / 9 }
  }
}
