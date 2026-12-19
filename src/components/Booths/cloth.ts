/**
 * 机の布。天板の上を覆って前へ垂らす 1 枚で、前の面にアトラスの布の絵を貼る。
 * ブランクブースでは、同じ形を薄く縮めて机の上に立てる「出展者募集中」の札にする
 */
import { type BufferGeometry, Matrix4 } from 'three'
import { MeshBuilder, type Vec3 } from '../../utils/meshBuilder'
import { gray, quad } from './artGeometry'
import { ATLAS_REGIONS, BOOTH } from './constants'
import { clothFrame, tableArea, tableTopY } from './table'

/**
 * 布のジオメトリ。原点は前の面の上の縁の中央（布の大きさのまま）。前の面・天板の上・左右に垂れる部分・前の面の裏。
 * ブランクブースの札は、同じ形を薄く縮めて使う
 */
export const buildClothGeometry = (): BufferGeometry => {
  const b = new MeshBuilder()
  const { width, depth, drop } = clothFrame()
  const flap = Math.min(BOOTH.cloth.flap, depth)
  const w = width / 2
  const front = (p: Vec3) => gray(0.8 + 0.17 * (1 + p[1] / drop))
  quad(b, [[-w, -drop, 0], [w, -drop, 0], [w, 0, 0], [-w, 0, 0]], ATLAS_REGIONS.cloth, front)
  quad(b, [[-w, 0, 0], [w, 0, 0], [w, 0, -depth], [-w, 0, -depth]], ATLAS_REGIONS.clothPlain, gray(1))
  quad(b, [[w, -drop, 0], [w, -drop, -flap], [w, 0, -flap], [w, 0, 0]], ATLAS_REGIONS.clothPlain, gray(0.78))
  quad(b, [[-w, -drop, -flap], [-w, -drop, 0], [-w, 0, 0], [-w, 0, -flap]], ATLAS_REGIONS.clothPlain, gray(0.72))
  quad(b, [[w, -drop, -0.002], [-w, -drop, -0.002], [-w, 0, -0.002], [w, 0, -0.002]], ATLAS_REGIONS.clothPlain, gray(0.6))
  return b.toGeometry()
}

/** ブランクブースの札の大きさ（m） */
export const PLACARD = { width: 1.1, height: 0.2, thickness: 0.02 } as const

/**
 * 布の行列（ブースのローカル）。布のジオメトリの原点は前の面の上の縁の中央。
 * ブランクブースでは、同じ形を薄く縮めて机の上に立てる札にする
 */
export const clothMatrix = (blank: boolean): Matrix4 => {
  const f = clothFrame()
  if (!blank) return new Matrix4().makeTranslation(f.centerX, f.top, f.front)
  const a = tableArea()
  return new Matrix4()
    .makeTranslation(f.centerX, tableTopY() + PLACARD.height, (a.z0 + a.z1) / 2 + 0.06)
    .multiply(new Matrix4().makeScale(PLACARD.width / f.width, PLACARD.height / f.drop, PLACARD.thickness / f.depth))
}

