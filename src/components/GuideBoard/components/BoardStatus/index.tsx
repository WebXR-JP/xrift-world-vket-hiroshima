import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Color, type InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'
import { useShowcase } from '../../../Showcase'
import { statusRatio } from '../../../Showcase/utils'
import { BOARD_COLORS } from '../../geometry'
import { PANEL_PARTS, boardToLocal } from '../../layout'

const BAR = 0
const BUTTON = 1
export const BUTTON_DISABLED = '#4A4590'
const Z = 0.003

const { bar, button } = PANEL_PARTS
const barWidth = (bar.right - bar.left) / 100

/** 左端から ratio の長さだけ伸ばしたバー */
const barMatrix = (ratio: number, out: Matrix4): Matrix4 => {
  const w = Math.max(1e-4, barWidth * ratio)
  const [x, y, z] = boardToLocal(bar.left, bar.top + bar.height / 2, Z)
  return out.makeScale(w, bar.height / 100, 1).setPosition(x + w / 2, y, z)
}

const buttonMatrix = (): Matrix4 => {
  const [x, y, z] = boardToLocal((button.left + button.right) / 2, button.top + button.height / 2, Z)
  return new Matrix4().makeScale((button.right - button.left) / 100, button.height / 100, 1).setPosition(x, y, z)
}

/**
 * 残り時間のバーと「自動に戻す」の地（2 つを InstancedMesh 1 つで）。
 * バーは毎フレーム ref で伸び縮みさせ、React の state は使わない
 */
export const BoardStatus = () => {
  const { state, now } = useShowcase()
  const meshRef = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => new PlaneGeometry(1, 1), [])
  const material = useMemo(() => new MeshBasicMaterial(), [])
  const matrix = useMemo(() => new Matrix4(), [])
  const stateRef = useRef(state)
  stateRef.current = state

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    mesh.setMatrixAt(BUTTON, buttonMatrix())
    mesh.setColorAt(BAR, new Color(BOARD_COLORS.accent))
    mesh.setColorAt(BUTTON, new Color(state.mode === 'fixed' ? BOARD_COLORS.accent : BUTTON_DISABLED))
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    // バーを伸ばしきった形で外接球を決めておけば、縮んでも外へ出ない
    mesh.setMatrixAt(BAR, barMatrix(1, new Matrix4()))
    mesh.computeBoundingSphere()
  }, [state.mode])

  useFrame(() => {
    const mesh = meshRef.current
    if (!mesh) return
    mesh.setMatrixAt(BAR, barMatrix(statusRatio(stateRef.current, now()), matrix))
    mesh.instanceMatrix.needsUpdate = true
  })

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  return <instancedMesh ref={meshRef} args={[geometry, material, 2]} />
}
