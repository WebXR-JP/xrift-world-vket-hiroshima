import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { useMemo } from 'react'
import { PIER_DECK_BOX, buildVenueTrimesh, computeFenceBoxes } from './utils'

/** 会場の当たり判定。石の部分は少ない面の trimesh、柵と桟橋は箱 */
export const VenueColliders = () => {
  const trimesh = useMemo(() => buildVenueTrimesh(), [])
  const boxes = useMemo(() => [...computeFenceBoxes(), PIER_DECK_BOX], [])
  const trimeshArgs = useMemo<[Float32Array, Uint32Array]>(() => [trimesh.vertices, trimesh.indices], [trimesh])

  return (
    <RigidBody type="fixed" colliders={false} friction={0} restitution={0}>
      <TrimeshCollider args={trimeshArgs} />
      {boxes.map((box, i) => (
        <CuboidCollider key={i} args={box.halfExtents} position={box.position} rotation={[0, box.rotationY, 0]} />
      ))}
    </RigidBody>
  )
}
