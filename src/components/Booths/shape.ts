import { ATLAS_REGIONS, BOOTH } from './constants'

type XZ = [number, number]

export type WallSegment = {
  /** 床の上の始点と終点（x, z）。表（絵の面）は始点→終点の左手、ブースの内側を向く */
  a: XZ
  b: XZ
  region: keyof typeof ATLAS_REGIONS
}

/**
 * 右側の壁の折れ点（左は x を反転）。p0 = 中央の端、p1 = つなぎ目の先、p2 = 翼の先端
 * 原点は床の中心。奥は -Z、正面（広場の側）は +Z
 */
export const boothCorners = () => {
  const p0: XZ = [BOOTH.center / 2, 0]
  const p1: XZ = [p0[0] + BOOTH.joint * Math.cos(BOOTH.jointAngle), p0[1] + BOOTH.joint * Math.sin(BOOTH.jointAngle)]
  const p2: XZ = [p1[0] + BOOTH.wing * Math.cos(BOOTH.wingAngle), p1[1] + BOOTH.wing * Math.sin(BOOTH.wingAngle)]
  // 手前半分は奥半分の鏡写し（翼の先端が床の真ん中で、一番広い）
  const depth = p2[1] * 2
  return { p0, p1, p2, depth, halfWidth: p2[0], backZ: -depth / 2, frontZ: depth / 2 }
}

/** 床の 10 角形（前後・左右に対称） */
export const boothFloor = (): XZ[] => {
  const { p0, p1, p2, backZ, frontZ } = boothCorners()
  const zb = (p: XZ) => backZ + p[1]
  const zf = (p: XZ) => frontZ - p[1]
  return [
    [-p0[0], zb(p0)],
    [p0[0], zb(p0)],
    [p1[0], zb(p1)],
    // 翼の先端は奥と手前の鏡写しが重なる 1 点（床の一番広いところ）
    [p2[0], zb(p2)],
    [p1[0], zf(p1)],
    [p0[0], zf(p0)],
    [-p0[0], zf(p0)],
    [-p1[0], zf(p1)],
    [-p2[0], zb(p2)],
    [-p1[0], zb(p1)],
  ]
}

/** 5 面の屏風（左の翼・つなぎ目・中央・つなぎ目・右の翼） */
export const boothWalls = (): WallSegment[] => {
  const { p0, p1, p2, backZ } = boothCorners()
  const z = (p: XZ) => backZ + p[1]
  return [
    { a: [-p2[0], z(p2)], b: [-p1[0], z(p1)], region: 'left' },
    { a: [-p1[0], z(p1)], b: [-p0[0], z(p0)], region: 'joint' },
    { a: [-p0[0], z(p0)], b: [p0[0], z(p0)], region: 'center' },
    { a: [p0[0], z(p0)], b: [p1[0], z(p1)], region: 'joint' },
    { a: [p1[0], z(p1)], b: [p2[0], z(p2)], region: 'right' },
  ]
}

/** 壁の中心・長さ・Y 回転（ローカル +X が始点→終点、+Z が表） */
export const wallFrame = (w: WallSegment) => {
  const dx = w.b[0] - w.a[0]
  const dz = w.b[1] - w.a[1]
  return {
    center: [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2] as XZ,
    length: Math.hypot(dx, dz),
    rotationY: Math.atan2(-dz, dx),
  }
}

/** 角の丸い正方形の輪郭（吊り看板の上から見た形） */
export const roundedSquare = (size: number, radius: number, segments = 4): XZ[] => {
  const h = size / 2 - radius
  const pts: XZ[] = []
  const corners: [number, number, number][] = [
    [h, h, 0],
    [-h, h, Math.PI / 2],
    [-h, -h, Math.PI],
    [h, -h, (3 * Math.PI) / 2],
  ]
  for (const [cx, cz, start] of corners) {
    for (let i = 0; i <= segments; i++) {
      const a = start + (Math.PI / 2) * (i / segments)
      pts.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius])
    }
  }
  return pts
}
