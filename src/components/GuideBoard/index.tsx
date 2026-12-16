import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo } from 'react'
import { MeshBasicMaterial } from 'three'
import { useShowcase } from '../Showcase'
import { BoardIcons } from './components/BoardIcons'
import { BoardName } from './components/BoardName'
import { BoardStatus } from './components/BoardStatus'
import { BoardTargets } from './components/BoardTargets'
import { BoardTexts } from './components/BoardTexts'
import { LEG_X, LEG_Z, buildBoardGeometry } from './geometry'
import { BOARD, boardYaw } from './layout'

const YAW = boardYaw()
const TILT_ROTATION: [number, number, number] = [-BOARD.tilt, 0, 0]
const TILT_POSITION: [number, number, number] = [0, BOARD.centerY, 0]
const ROTATION: [number, number, number] = [0, YAW, 0]
const PANEL_HALF: [number, number, number] = [BOARD.width / 200, BOARD.height / 200, 0.03]
/** 板の当たり判定は面より後ろに置く（アイコンの当たりを遮らないように） */
const PANEL_COLLIDER: [number, number, number] = [0, 0, -0.035]
const LEG_HALF: [number, number, number] = [0.08, 0.72, 0.08]

/**
 * 広場の案内板。会場を上から見た扇形の図に出展者のアイコンを並べ、押すとそのブースを広場に映す。
 * 光の影響を受けない色で塗り（文字を読みやすくするため）、動かない部分は 1 つのジオメトリにまとめる
 */
export const GuideBoard = () => {
  const { shownBooth } = useShowcase()
  const geometry = useMemo(() => buildBoardGeometry(), [])
  const material = useMemo(() => new MeshBasicMaterial({ vertexColors: true }), [])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  return (
    <RigidBody type="fixed" colliders={false} position={BOARD.position} rotation={ROTATION}>
      <mesh geometry={geometry} material={material} />
      <group position={TILT_POSITION} rotation={TILT_ROTATION}>
        <CuboidCollider args={PANEL_HALF} position={PANEL_COLLIDER} />
        <BoardIcons shownBooth={shownBooth} />
        <BoardName shownBooth={shownBooth} />
        <BoardStatus />
        <BoardTargets />
        <group position-z={0.006}>
          <BoardTexts />
        </group>
      </group>
      {LEG_X.map((x) => (
        <CuboidCollider key={x} args={LEG_HALF} position={[x, LEG_HALF[1], LEG_Z]} />
      ))}
    </RigidBody>
  )
}
