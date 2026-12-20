/**
 * 広場のブースの横に立てる、出展者のページの QR の案内板（スタンド）。
 * 現地のスクリーン越しにスマホで読むためのもので、段のブースには置かない。
 * 置き場所は屏風の右の翼の先の前。固定カメラから見て、壁の背景画像と机の布に重ならないところ
 */
import type { ColliderBox } from '../../utils/colliderBox'
import { transformY } from '../../utils/colliderBox'
import type { Vec2 } from '../../utils/meshBuilder'
import { EXHIBITORS } from '../../exhibitors'
import { BOARD_QR, boardAtlasLayout, boardQrRegion } from './boardAtlas'
import { regionUvs } from './geometry'
import { CAMERA_BOOTH } from './layout'

/** 固定カメラの位置（XZ）。板の正面をこちらへ向け、QR が斜めにつぶれないようにする */
const CAMERA_XZ: [number, number] = [0, 7.6]

/** 寸法（m）。板の上の位置は、板の中心を原点に右が +x、上が +y */
export const QR_STAND = {
  /** 広場のブースの床の中心からの位置（ブースのローカル、XZ） */
  offset: [3.1, 1.05] as [number, number],
  /** 白い枠を含む板の大きさと厚み */
  width: 1.1,
  height: 1.36,
  thickness: 0.04,
  /** 紺の面の内側の、白い枠の太さ */
  rim: 0.025,
  /** 板の下の端の高さ */
  bottom: 0.42,
  /** QR の白い紙（余白を含む）の一辺と、板の上の端からの距離 */
  card: 0.98,
  cardTop: 0.06,
  /** 一文の文字の大きさ */
  fontSize: 0.09,
  /** 足元の台（幅・奥行き・高さ） */
  base: [0.74, 0.42, 0.05] as [number, number, number],
} as const

/** 板の中心の高さ */
export const qrStandCenterY = (): number => QR_STAND.bottom + QR_STAND.height / 2

/** 置き場所（ワールド）と、板の正面を固定カメラへ向ける Y 回転 */
export const qrStandPlacement = (): { position: [number, number, number]; rotationY: number } => {
  const b = CAMERA_BOOTH
  const position = transformY([QR_STAND.offset[0], 0, QR_STAND.offset[1]], b.position, b.rotationY)
  return { position, rotationY: Math.atan2(CAMERA_XZ[0] - position[0], CAMERA_XZ[1] - position[2]) }
}

/** QR の紙の中心（板のローカル）。板の上の端から cardTop 下げたところ */
export const qrCardCenter = (): [number, number] => [0, QR_STAND.height / 2 - QR_STAND.cardTop - QR_STAND.card / 2]

/** 一文を置く帯の中心（板のローカル）と高さ。QR の紙の下から板の下の枠まで */
export const qrTextBand = (): { y: number; height: number } => {
  const top = qrCardCenter()[1] - QR_STAND.card / 2
  const bottom = -QR_STAND.height / 2 + QR_STAND.rim
  return { y: (top + bottom) / 2, height: top - bottom }
}

/** QR の点の部分（余白を除く）の一辺（m） */
export const qrModulesSize = (): number => (QR_STAND.card * (BOARD_QR.size - BOARD_QR.quiet * 2)) / BOARD_QR.size

/** 出展者の番号の QR を指す、案内板の絵の UV の四隅（左下・右下・右上・左上） */
export const qrCardUvs = (exhibitorIndex: number, exhibitorCount = EXHIBITORS.length): [Vec2, Vec2, Vec2, Vec2] => {
  const layout = boardAtlasLayout(exhibitorCount)
  return regionUvs(boardQrRegion(layout, exhibitorIndex), layout)
}

/** 当たり判定（台から板の上まで 1 つの箱） */
export const qrStandColliderBox = (): ColliderBox => {
  const { position, rotationY } = qrStandPlacement()
  const top = QR_STAND.bottom + QR_STAND.height
  return {
    position: [position[0], top / 2, position[2]],
    rotationY,
    halfExtents: [QR_STAND.width / 2, top / 2, QR_STAND.base[1] / 2],
  }
}
