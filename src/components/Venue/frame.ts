import { type Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../utils/meshBuilder'

/** ローカル座標をワールドへ移す関数を作る（建物の面を組むときに使う） */
export const toWorld = (m: Matrix4) => {
  const v = new Vector3()
  return (x: number, y: number, z: number): Vec3 => {
    v.set(x, y, z).applyMatrix4(m)
    return [v.x, v.y, v.z]
  }
}
