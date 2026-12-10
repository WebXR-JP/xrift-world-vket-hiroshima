import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { type InstancedBufferAttribute, type InstancedMesh, Matrix4, MeshBasicMaterial, RingGeometry } from 'three'
import { atlasCellForExhibitor, exhibitorIndexForBooth } from '../../../../exhibitors'
import { useBoothAtlas } from '../../../../hooks/useBakedTextures'
import { atlasCellOffset } from '../../../Booths/constants'
import { createAtlasMaterial } from '../../../Booths/material'
import { BOARD_COLORS } from '../../geometry'
import { BIG_ICON, ICON_COUNT, ICON_RADIUS, ICON_Z, buildIconGeometry, iconMatrix } from '../../icons'
import { SELECTED_SCALE } from '../../layout'

type Props = {
  shownBooth: number
}

// 隣のアイコンより手前、選ばれたアイコンより奥
const RING_POSITION_Z = ICON_Z + 0.001

/**
 * 出展者のアイコン（33 個を InstancedMesh 1 つで）と、選ばれているアイコンを囲む黄色い輪。
 * 絵はブースと同じアトラスから切り抜くので、テクスチャは増えない
 */
export const BoardIcons = ({ shownBooth }: Props) => {
  const atlas = useBoothAtlas()
  const iconsRef = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => buildIconGeometry(), [])
  const material = useMemo(() => createAtlasMaterial(atlas), [atlas])
  const ring = useMemo(() => {
    const r = ICON_RADIUS * SELECTED_SCALE
    return new RingGeometry(r - 0.002, r + 0.012, 40)
  }, [])
  const ringMaterial = useMemo(() => new MeshBasicMaterial({ color: BOARD_COLORS.accent }), [])

  useLayoutEffect(() => {
    const mesh = iconsRef.current
    if (!mesh) return
    const m = new Matrix4()
    for (let i = 0; i < ICON_COUNT; i++) mesh.setMatrixAt(i, iconMatrix(i, shownBooth, m))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
    const offsets = geometry.getAttribute('atlasOffset') as InstancedBufferAttribute
    offsets.setXY(BIG_ICON, ...atlasCellOffset(atlasCellForExhibitor(exhibitorIndexForBooth(shownBooth))))
    offsets.needsUpdate = true
  }, [geometry, shownBooth])

  const ringPosition = useMemo((): [number, number, number] => {
    const p = iconMatrix(shownBooth, shownBooth).elements
    return [p[12], p[13], RING_POSITION_Z]
  }, [shownBooth])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
      ring.dispose()
      ringMaterial.dispose()
    },
    [geometry, material, ring, ringMaterial],
  )

  return (
    <>
      <instancedMesh ref={iconsRef} args={[geometry, material, ICON_COUNT]} />
      <mesh geometry={ring} material={ringMaterial} position={ringPosition} />
    </>
  )
}
