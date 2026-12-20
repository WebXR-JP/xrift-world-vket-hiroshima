import { type BufferGeometry, Color, Matrix4 } from 'three'
import { transformY } from '../../utils/colliderBox'
import { MeshBuilder, type Vec3, placeY } from '../../utils/meshBuilder'
import { BOOTH_COLORS } from './constants'
import { QR_STAND, qrStandCenterY, qrStandPlacement } from './qrStand'

const c = (hex: string) => new Color(hex)

/**
 * QR の案内板の、絵を貼らない部分（足元の台・2 本の脚・白い枠の板・紺の面）。
 * 色は案内板の紺（以前のブースの床と同じ色）と白い縁、長机の脚（灰色）にそろえる。ブースの床は 2026-12-20 に無彩色の明るいグレーへ変えた。
 * 焼き込みの光はワールドの座標で引くので、置き場所まで動かした形で作る
 */
export const buildQrStandGeometry = (): BufferGeometry => {
  const { position, rotationY } = qrStandPlacement()
  const world = placeY(...position, rotationY)
  const at = (x: number, y: number, z: number) => world.clone().multiply(new Matrix4().setPosition(x, y, z))
  const b = new MeshBuilder()
  const { width, height, thickness, rim, bottom, base } = QR_STAND
  const navy = c(BOOTH_COLORS.navy)
  const leg = c(BOOTH_COLORS.tableLeg)
  const white = c(BOOTH_COLORS.white)
  const cy = qrStandCenterY()

  // 台は白い縁の内側が紺
  b.addBox(at(0, base[2] / 2, 0), [base[0], base[2], base[1]], (p) =>
    p[1] > base[2] - 0.001 ? white : navy.clone().multiplyScalar(0.7),
  )
  b.addBox(at(0, base[2] + 0.002, 0), [base[0] - 0.06, 0.004, base[1] - 0.06], navy)
  for (const x of [-0.3, 0.3]) b.addBox(at(x, (base[2] + bottom + 0.1) / 2, 0), [0.035, bottom + 0.1 - base[2], 0.035], leg)
  b.addBox(at(0, cy, 0), [width, height, thickness], white)

  // 紺の面は白い板のすぐ前。枠の太さだけ内側に入れる
  const z = thickness / 2 + 0.001
  const hx = width / 2 - rim
  const hy = height / 2 - rim
  const corner = (x: number, y: number): Vec3 => transformY([x, cy + y, z], position, rotationY)
  b.addQuad(corner(-hx, -hy), corner(hx, -hy), corner(hx, hy), corner(-hx, hy), navy)
  return b.toGeometry()
}
