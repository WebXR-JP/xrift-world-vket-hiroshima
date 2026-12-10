import { Vector3 } from 'three'
import type { SurfacePoint, Vec3 } from './meshBuilder'

const tmpA = new Vector3()
const tmpB = new Vector3()

export const faceNormal = (p0: Vec3, p1: Vec3, p2: Vec3): Vec3 => {
  tmpA.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
  tmpB.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2])
  tmpA.cross(tmpB)
  if (tmpA.lengthSq() < 1e-20) return [0, 1, 0]
  tmpA.normalize()
  return [tmpA.x, tmpA.y, tmpA.z]
}

export const gridNormal = (fn: (u: number, v: number) => SurfacePoint, u: number, v: number, eps: number): Vec3 => {
  const u0 = Math.max(0, u - eps)
  const u1 = Math.min(1, u + eps)
  const v0 = Math.max(0, v - eps)
  const v1 = Math.min(1, v + eps)
  const pu0 = fn(u0, v).p
  const pu1 = fn(u1, v).p
  const pv0 = fn(u, v0).p
  const pv1 = fn(u, v1).p
  const du = new Vector3(pu1[0] - pu0[0], pu1[1] - pu0[1], pu1[2] - pu0[2])
  const dv = new Vector3(pv1[0] - pv0[0], pv1[1] - pv0[1], pv1[2] - pv0[2])
  const n = du.cross(dv)
  // 極（半径 0）のように片方の微分が潰れる点は上向きにしておく
  if (n.lengthSq() < 1e-14) return [0, 1, 0]
  n.normalize()
  return [n.x, n.y, n.z]
}

/**
 * 原点を中心にした丸い形（樹冠・茂み・雲の玉）の法線を、中心から外向きにする
 * 面ごとの法線だと角が目立つので、三角形は増やさずに丸く見せる
 */
export const setRadialNormals = <T extends { getAttribute(name: string): { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number; setXYZ(i: number, x: number, y: number, z: number): unknown; needsUpdate: boolean } }>(geometry: T): T => {
  const pos = geometry.getAttribute('position')
  const nor = geometry.getAttribute('normal')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const len = Math.hypot(x, y, z) || 1
    nor.setXYZ(i, x / len, y / len, z / len)
  }
  nor.needsUpdate = true
  return geometry
}
