import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { InstancedBufferAttribute, type InstancedMesh, MeshLambertMaterial, Object3D } from 'three'
import { useBoothAtlas, useLightmap } from '../../hooks/useBakedTextures'
import { applyBakedLight } from '../../utils/bakedLight'
import { useShowcase } from '../Showcase'
import { atlasCellOffset } from './constants'
import { buildBoothArtGeometry, buildBoothStructureGeometry } from './geometry'
import { CAMERA_BOOTH, EXHIBIT_BOOTHS, assignVariants } from './layout'
import { createAtlasMaterial } from './material'

const PLACEMENTS = [...EXHIBIT_BOOTHS, CAMERA_BOOTH]
const CAMERA_INDEX = PLACEMENTS.length - 1

/** 出展ブースとカメラゾーンのブース 1 個。構造と絵のそれぞれを InstancedMesh 1 つで描く */
export const Booths = () => {
  const atlas = useBoothAtlas()
  const { shownBooth } = useShowcase()
  const structureRef = useRef<InstancedMesh>(null)
  const artRef = useRef<InstancedMesh>(null)

  const structure = useMemo(() => buildBoothStructureGeometry(), [])
  const lightmap = useLightmap()
  const structureMaterial = useMemo(
    () => applyBakedLight(new MeshLambertMaterial({ vertexColors: true }), lightmap, 'booth'),
    [lightmap],
  )
  const art = useMemo(() => {
    const geometry = buildBoothArtGeometry()
    const offsets = new Float32Array(PLACEMENTS.length * 2)
    assignVariants(PLACEMENTS).forEach((cell, i) => offsets.set(atlasCellOffset(cell), i * 2))
    geometry.setAttribute('atlasOffset', new InstancedBufferAttribute(offsets, 2))
    return geometry
  }, [])
  const artMaterial = useMemo(() => createAtlasMaterial(atlas), [atlas])

  // 広場のブースは、映す段のブースと同じ絵に差し替える（UV のずらしを 1 つ書き換えるだけ）
  useLayoutEffect(() => {
    const attr = art.getAttribute('atlasOffset') as InstancedBufferAttribute
    const cell = assignVariants(PLACEMENTS, shownBooth)[CAMERA_INDEX]
    const [u, v] = atlasCellOffset(cell)
    attr.setXY(CAMERA_INDEX, u, v)
    attr.needsUpdate = true
  }, [art, shownBooth])

  useLayoutEffect(() => {
    const dummy = new Object3D()
    PLACEMENTS.forEach((p, i) => {
      dummy.position.set(...p.position)
      dummy.rotation.set(0, p.rotationY, 0)
      dummy.updateMatrix()
      structureRef.current?.setMatrixAt(i, dummy.matrix)
      artRef.current?.setMatrixAt(i, dummy.matrix)
    })
    for (const mesh of [structureRef.current, artRef.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [])

  useEffect(
    () => () => {
      structure.dispose()
      art.dispose()
      structureMaterial.dispose()
      artMaterial.dispose()
    },
    [structure, art, structureMaterial, artMaterial],
  )

  return (
    <>
      <instancedMesh ref={structureRef} args={[structure, structureMaterial, PLACEMENTS.length]} />
      <instancedMesh ref={artRef} args={[art, artMaterial, PLACEMENTS.length]} />
    </>
  )
}
