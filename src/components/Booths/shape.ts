import { BOOTH } from './constants'

export type XZ = [number, number]

export type WallSegment = {
  /** 床の上の始点と終点（x, z）。表（絵の面）は始点→終点の左手、ブースの内側を向く */
  a: XZ
  b: XZ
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

/** 壁の折れ点 6 つ（左の翼の先から右の翼の先へ） */
export const wallPoints = (): XZ[] => {
  const { p0, p1, p2, backZ } = boothCorners()
  const z = (p: XZ) => backZ + p[1]
  return [
    [-p2[0], z(p2)],
    [-p1[0], z(p1)],
    [-p0[0], z(p0)],
    [p0[0], z(p0)],
    [p1[0], z(p1)],
    [p2[0], z(p2)],
  ]
}

/** 5 面の屏風（左の翼・つなぎ目・中央・つなぎ目・右の翼） */
export const boothWalls = (): WallSegment[] => {
  const pts = wallPoints()
  return pts.slice(0, -1).map((a, i) => ({ a, b: pts[i + 1] }))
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

/** 壁 5 面を広げた長さ（背景画像の幅に当たる） */
export const unfoldedLength = (): number => 2 * BOOTH.wing + 2 * BOOTH.joint + BOOTH.center

/** 折れ点ごとの、広げた壁の左端からの距離（m） */
export const foldDistances = (): number[] => {
  const s = [0]
  for (const w of boothWalls()) s.push(s[s.length - 1] + wallFrame(w).length)
  return s
}

/** 壁の表の向き（内側の水平の単位ベクトル） */
const inwardNormal = (w: WallSegment): XZ => {
  const dx = w.b[0] - w.a[0]
  const dz = w.b[1] - w.a[1]
  const len = Math.hypot(dx, dz)
  return [-dz / len, dx / len]
}

/**
 * 壁の表から d だけ内側へずらした折れ線。折れ目では隣の面と継ぎ目なく交わる点（留め継ぎ）にする。
 * 背景画像をここに貼ると、折れ目で絵が切れたり重なったりしない
 */
export const insetWallLine = (d: number): XZ[] => {
  const pts = wallPoints()
  const walls = boothWalls()
  return pts.map((p, i) => {
    const n0 = i > 0 ? inwardNormal(walls[i - 1]) : null
    const n1 = i < walls.length ? inwardNormal(walls[i]) : null
    if (!n0 || !n1) {
      const n = (n0 ?? n1) as XZ
      return [p[0] + n[0] * d, p[1] + n[1] * d]
    }
    const k = d / (1 + n0[0] * n1[0] + n0[1] * n1[1])
    return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k]
  })
}
