import { BOOTH_COUNTS, VENUE, polar } from '../constants'
import { transformY } from '../utils/colliderBox'
import { type BoothPlacement, EXHIBIT_BOOTHS, computeBoothLayout } from '../components/Booths/layout'
import { BOARD, boardYaw } from '../components/GuideBoard/layout'
import { exhibitorIndexForBooth } from '../exhibitors'

export type PreviewViewName = 'overview' | 'camera' | 'booth' | 'blank' | 'board' | 'tier'

export type PreviewView = {
  name: PreviewViewName
  position: [number, number, number]
  target: [number, number, number]
  fov: number
  /** 見本の画像に合わせた縦横比（幅 / 高さ） */
  aspect: number
}

/** ブースを、通路に立った人より少し高いところから、やや斜めに見る（机の上と壁の背景が両方見えるように） */
const lookAtBooth = (name: PreviewViewName, booth: BoothPlacement): PreviewView => ({
  name,
  position: transformY([1.2, 2.2, 5.6], booth.position, booth.rotationY),
  target: transformY([0, 1.1, -0.3], booth.position, booth.rotationY),
  fov: 45,
  aspect: 1400 / 900,
})

const boothView = (): PreviewView => {
  // 1 段目の東側の最初のブース
  const booth = computeBoothLayout(BOOTH_COUNTS).find((p) => p.tier === 0 && p.position[0] > 0)
  if (!booth) throw new Error('1 段目のブースが見つからない')
  return lookAtBooth('booth', booth)
}

/** 最初のブランクブース。出展者で埋まっているときは、出展ブースを見る */
const blankView = (): PreviewView => {
  const booth = EXHIBIT_BOOTHS.find((_, i) => exhibitorIndexForBooth(i) === null)
  return booth ? lookAtBooth('blank', booth) : boothView()
}

/** 案内板を正面から、立った人の目の高さで見る */
const boardView = (): PreviewView => ({
  name: 'board',
  position: transformY([0, 1.55, 2.6], BOARD.position, boardYaw()),
  target: transformY([0, BOARD.centerY, 0], BOARD.position, boardYaw()),
  fov: 45,
  aspect: 16 / 9,
})

/**
 * 2 段目の通路に立ち、段に沿って反対の側を見る（ブースがいちばん多く近くに入る。大きい絵の数とドローコールを確かめるため）
 */
const tierView = (): PreviewView => {
  const tier = VENUE.tiers[1]
  const walk = tier.rIn + 2
  return {
    name: 'tier',
    position: polar(walk, -0.9, tier.y + 1.6),
    target: polar(walk, 0.5, tier.y + 1.2),
    fov: 60,
    aspect: 16 / 9,
  }
}

/** 見本 01〜03 と同じ構図の固定カメラ */
export const resolvePreviewView = (name: string | null): PreviewView => {
  switch (name) {
    case 'camera':
      return { name: 'camera', position: [0, 1.6, 7.6], target: [0, 2.2, -1], fov: 46, aspect: 16 / 9 }
    case 'booth':
      return boothView()
    case 'blank':
      return blankView()
    case 'board':
      return boardView()
    case 'tier':
      return tierView()
    default:
      return { name: 'overview', position: [0, 18, 40], target: [0, 3.5, -14], fov: 52, aspect: 16 / 9 }
  }
}
