import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { resolvePreviewView } from '../../../preview/views'
import { transformY } from '../../../utils/colliderBox'
import { BOOTH } from '../constants'
import { CAMERA_BOOTH } from '../layout'
import { QR_STAND, qrCardCenter, qrCardUvs, qrModulesSize, qrStandCenterY, qrStandColliderBox, qrStandPlacement, qrTextBand } from '../qrStand'
import { boothCorners } from '../shape'

const view = resolvePreviewView('camera')
const camera = new PerspectiveCamera(view.fov, view.aspect, 0.1, 1000)
camera.position.set(...view.position)
camera.lookAt(...view.target)
camera.updateMatrixWorld()

/** 板のローカル（中心が原点）の点を、固定カメラの絵の上の px へ */
const toScreen = (x: number, y: number, height: number): [number, number] => {
  const { position, rotationY } = qrStandPlacement()
  const p = new Vector3(...transformY([x, qrStandCenterY() + y, QR_STAND.thickness / 2], position, rotationY)).project(camera)
  return [((p.x + 1) / 2) * height * view.aspect, ((1 - p.y) / 2) * height]
}

/** ブースのローカルの点を、固定カメラの絵の上の x（px）へ */
const boothToScreenX = (x: number, y: number, z: number, height: number): number => {
  const p = new Vector3(...transformY([x, y, z], CAMERA_BOOTH.position, CAMERA_BOOTH.rotationY)).project(camera)
  return ((p.x + 1) / 2) * height * view.aspect
}

describe('QR の案内板', () => {
  it('板の正面は固定カメラを向く', () => {
    const { position, rotationY } = qrStandPlacement()
    const toCamera = Math.atan2(view.position[0] - position[0], view.position[2] - position[2])
    expect(rotationY).toBeCloseTo(toCamera)
  })

  it('ブースの床の外、右の翼の先より前に立つ（床の手前半分は翼の鏡写しで、45° で狭まる）', () => {
    const { p2 } = boothCorners()
    const [x, z] = QR_STAND.offset
    expect(z - QR_STAND.base[1] / 2).toBeGreaterThan(0)
    expect(x - QR_STAND.width / 2).toBeGreaterThan(p2[0] - z)
  })

  it('当たり判定は台から板の上まで', () => {
    const box = qrStandColliderBox()
    expect(box.halfExtents[1] * 2).toBeCloseTo(QR_STAND.bottom + QR_STAND.height)
    expect(box.position[1]).toBeCloseTo(box.halfExtents[1])
  })

  it('固定カメラの絵で、屏風（背景画像）に重ならない', () => {
    const { p2 } = boothCorners()
    const wingTip = Math.max(
      boothToScreenX(p2[0] + BOOTH.thickness, 0, 0, 720),
      boothToScreenX(p2[0] + BOOTH.thickness, BOOTH.floorThickness + BOOTH.height, 0, 720),
    )
    const left = Math.min(toScreen(-QR_STAND.width / 2, QR_STAND.height / 2, 720)[0], toScreen(-QR_STAND.width / 2, -QR_STAND.height / 2, 720)[0])
    expect(left).toBeGreaterThan(wingTip)
  })

  it.each([
    [720, 4, 3],
    [1080, 4, 4.5],
  ])('%ipx の高さの絵で、%i 型（URL が 78 字まで）なら 1 マスが %fpx 以上', (height, version, min) => {
    const half = qrModulesSize() / 2
    const [cx, cy] = qrCardCenter()
    const [x0] = toScreen(cx - half, cy, height)
    const [x1] = toScreen(cx + half, cy, height)
    const modules = 17 + version * 4
    expect((x1 - x0) / modules).toBeGreaterThanOrEqual(min)
  })

  it('QR の紙と一文の帯は、板の白い枠の内側に収まる', () => {
    const [, cy] = qrCardCenter()
    expect(cy + QR_STAND.card / 2).toBeLessThan(QR_STAND.height / 2 - QR_STAND.rim)
    expect(QR_STAND.card).toBeLessThan(QR_STAND.width - QR_STAND.rim * 2)
    const band = qrTextBand()
    expect(band.height).toBeGreaterThan(QR_STAND.fontSize * 2.4)
    expect(band.y - band.height / 2).toBeCloseTo(-QR_STAND.height / 2 + QR_STAND.rim)
  })

  it('出展者ごとに別の QR を指す', () => {
    expect(qrCardUvs(0)).not.toEqual(qrCardUvs(1))
    // 案内板の絵の QR は 1 行に 8 組。9 組目は次の行の左端
    const [bl, , tr] = qrCardUvs(8)
    expect(bl[0]).toBe(0)
    expect(bl[1]).toBeLessThan(qrCardUvs(0)[0][1])
    expect(tr[0]).toBeGreaterThan(bl[0])
    expect(tr[1]).toBeGreaterThan(bl[1])
  })
})
