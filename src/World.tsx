import { SpawnPoint } from '@xrift/world-components'
import { Suspense } from 'react'
import { BoothColliders } from './components/BoothColliders'
import { Booths } from './components/Booths'
import { GuideBoard } from './components/GuideBoard'
import { Sea } from './components/Sea'
import { ShowcaseProvider } from './components/Showcase'
import { ShowcaseMarker } from './components/ShowcaseMarker'
import { Sky } from './components/Sky'
import { Venue } from './components/Venue'
import { VenueColliders } from './components/VenueColliders'
import { SPAWN, SUN_POSITION } from './constants'

export interface WorldProps {
  position?: [number, number, number]
  scale?: number
}

/**
 * 光に色を付ける: 太陽は淡い暖色、空の光は淡い寒色、地面の照り返しは暖かいベージュ
 * 影はリアルタイムで落とさず、焼き込みのライトマップで付ける
 */
export const World: React.FC<WorldProps> = ({ position = [0, 0, 0], scale = 1 }) => (
  <group position={position} scale={scale}>
    <hemisphereLight args={['#C4DCFF', '#E6DED2', 1.1]} />
    <directionalLight position={SUN_POSITION} intensity={2.7} color="#FFEFD2" />
    <ShowcaseProvider origin={position} scale={scale}>
      <Suspense fallback={null}>
        <Sky />
        <Sea />
        <Venue />
        <Booths />
        <GuideBoard />
        <ShowcaseMarker />
      </Suspense>
    </ShowcaseProvider>
    <VenueColliders />
    <BoothColliders />
    <SpawnPoint position={SPAWN.position} yaw={SPAWN.yaw} />
  </group>
)
