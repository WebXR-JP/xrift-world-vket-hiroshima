import { type BufferAttribute, type BufferGeometry, CircleGeometry, InstancedBufferAttribute, Matrix4 } from 'three'
import { EXHIBITORS, atlasCellForBooth, exhibitorIndexForBooth } from '../../exhibitors'
import { boardAtlasLayout, boardIconOffset, boardIconUv } from '../Booths/boardAtlas'
import { EXHIBIT_BOOTHS } from '../Booths/layout'
import { BLANK_SCALE, ICON_DIAMETER, PANEL_PARTS, SELECTED_SCALE, boardIconPosition, boardToLocal } from './layout'

/** 段のブースのアイコンと、右の欄の大きなアイコン 1 個 */
export const ICON_COUNT = EXHIBIT_BOOTHS.length + 1
export const BIG_ICON = EXHIBIT_BOOTHS.length
export const ICON_RADIUS = ICON_DIAMETER / 200
/** アイコンを板の面から浮かせる（m） */
export const ICON_Z = 0.004

/** 案内板の絵（board-atlas.webp）の割り付け */
const BOARD_ATLAS = boardAtlasLayout(EXHIBITORS.length)

/** ブースの番号のアイコンの、セル 0 のアイコンからのずらし（UV） */
export const iconOffset = (boothIndex: number): [number, number] => boardIconOffset(BOARD_ATLAS, atlasCellForBooth(boothIndex))

/** 案内板の絵に写した小物の区画の、アイコンの円を貼った円。インスタンスごとに、そのブースのアイコンへずらす */
export const buildIconGeometry = (): BufferGeometry => {
  const geometry = new CircleGeometry(ICON_RADIUS, 40)
  const uv = geometry.getAttribute('uv') as BufferAttribute
  const icon = boardIconUv(BOARD_ATLAS)
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, icon.u + (uv.getX(i) - 0.5) * 2 * icon.ru, icon.v + (uv.getY(i) - 0.5) * 2 * icon.rv)
  }
  const offsets = new Float32Array(ICON_COUNT * 2)
  EXHIBIT_BOOTHS.forEach((_, i) => offsets.set(iconOffset(i), i * 2))
  geometry.setAttribute('atlasOffset', new InstancedBufferAttribute(offsets, 2))
  return geometry
}

/** ブランクブースの「＋」か（右の欄の大きなアイコンは、いつも出展者） */
export const isBlankIcon = (index: number): boolean => index !== BIG_ICON && exhibitorIndexForBooth(index) === null

/** アイコン i の置き場所（板のローカル座標）。選ばれているものは少し大きく、ブランクは小さくする */
export const iconMatrix = (index: number, shownBooth: number, out = new Matrix4()): Matrix4 => {
  if (index === BIG_ICON) {
    const { u, v, diameter } = PANEL_PARTS.bigIcon
    const s = diameter / ICON_DIAMETER
    return out.makeScale(s, s, 1).setPosition(...boardToLocal(u, v, ICON_Z))
  }
  const [u, v] = boardIconPosition(EXHIBIT_BOOTHS[index])
  const s = index === shownBooth ? SELECTED_SCALE : isBlankIcon(index) ? BLANK_SCALE : 1
  // 選ばれているものは手前へ出し、隣と重なっても上に見えるようにする
  return out.makeScale(s, s, 1).setPosition(...boardToLocal(u, v, ICON_Z + (index === shownBooth ? 0.002 : 0)))
}
