/** Y 軸だけ回した直方体の当たり判定 */
export type ColliderBox = {
  position: [number, number, number]
  rotationY: number
  halfExtents: [number, number, number]
}

/** ローカル座標の点を、Y 軸回りに回して平行移動する */
export const transformY = (
  local: [number, number, number],
  origin: readonly [number, number, number],
  rotationY: number,
): [number, number, number] => {
  const c = Math.cos(rotationY)
  const s = Math.sin(rotationY)
  return [origin[0] + local[0] * c + local[2] * s, origin[1] + local[1], origin[2] - local[0] * s + local[2] * c]
}
