import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { BOOTH_COUNTS } from '../../constants'
import { computeBoothColliderBoxes } from '../Booths/colliders'
import { CAMERA_BOOTH, computeBoothLayout } from '../Booths/layout'

const BOXES = [...computeBoothLayout(BOOTH_COUNTS), CAMERA_BOOTH].flatMap(computeBoothColliderBoxes)

/** ブースの壁をすり抜けないための当たり判定（見た目とは別の単純な箱） */
export const BoothColliders = () => (
  <RigidBody type="fixed" colliders={false} friction={0} restitution={0}>
    {BOXES.map((box, i) => (
      <CuboidCollider
        key={i}
        args={box.halfExtents}
        position={box.position}
        rotation={[0, box.rotationY, 0]}
      />
    ))}
  </RigidBody>
)
