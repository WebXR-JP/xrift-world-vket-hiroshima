import { CuboidCollider, RigidBody, TrimeshCollider } from '@react-three/rapier'
import { BOOTH_COUNTS } from '../../constants'
import { buildBoothFloorTrimesh, computeBoothColliderBoxes } from '../Booths/colliders'
import { CAMERA_BOOTH, computeBoothLayout } from '../Booths/layout'
import { qrStandColliderBox } from '../Booths/qrStand'

const PLACEMENTS = [...computeBoothLayout(BOOTH_COUNTS), CAMERA_BOOTH]
const BOXES = [...PLACEMENTS.flatMap(computeBoothColliderBoxes), qrStandColliderBox()]
const FLOORS = buildBoothFloorTrimesh(PLACEMENTS)
const FLOOR_ARGS: [Float32Array, Uint32Array] = [FLOORS.vertices, FLOORS.indices]

/** ブースの壁・机・床と、広場のブースの QR の案内板をすり抜けないための当たり判定 */
export const BoothColliders = () => (
  <RigidBody type="fixed" colliders={false} friction={0} restitution={0}>
    <TrimeshCollider args={FLOOR_ARGS} />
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
