import { type ColliderBox, transformY } from '../../utils/colliderBox'
import { BOOTH } from './constants'
import type { BoothPlacement } from './layout'
import { boothWalls, wallFrame } from './shape'

/** ブースの壁 5 枚の当たり判定。床は 12cm しかないので見た目だけにする */
export const computeBoothColliderBoxes = (p: BoothPlacement): ColliderBox[] =>
  boothWalls().map((w) => {
    const { center, length, rotationY } = wallFrame(w)
    const y = BOOTH.floorThickness + BOOTH.height / 2
    return {
      position: transformY([center[0], y, center[1]], p.position, p.rotationY),
      rotationY: p.rotationY + rotationY,
      halfExtents: [length / 2, BOOTH.height / 2, Math.max(BOOTH.thickness / 2, 0.06)],
    }
  })
