import { useLoader } from '@react-three/fiber'
import { useXRift } from '@xrift/world-components'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  InstancedBufferAttribute,
  type InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import { BOOTH_COUNTS } from '../../constants'
import { useLightmap } from '../../hooks/useBakedTextures'
import { applyBakedLight } from '../../utils/bakedLight'
import { ATLAS } from './constants'
import { buildBoothArtGeometry, buildBoothStructureGeometry } from './geometry'
import { CAMERA_BOOTH, assignVariants, computeBoothLayout } from './layout'
import { createAtlasMaterial } from './material'

const PLACEMENTS = [...computeBoothLayout(BOOTH_COUNTS), CAMERA_BOOTH]

/** 出展ブースとカメラゾーンのブース 1 個。構造と絵のそれぞれを InstancedMesh 1 つで描く */
export const Booths = () => {
  const { baseUrl } = useXRift()
  const atlas = useLoader(TextureLoader, `${baseUrl}booth-atlas.webp`)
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
    assignVariants(PLACEMENTS).forEach((variant, i) => {
      offsets[i * 2] = ((variant % ATLAS.cols) * ATLAS.cellW) / ATLAS.size
      offsets[i * 2 + 1] = -(Math.floor(variant / ATLAS.cols) * ATLAS.cellH) / ATLAS.size
    })
    geometry.setAttribute('atlasOffset', new InstancedBufferAttribute(offsets, 2))
    return geometry
  }, [])
  const artMaterial = useMemo(() => {
    atlas.colorSpace = SRGBColorSpace
    atlas.anisotropy = 8
    atlas.needsUpdate = true
    return createAtlasMaterial(atlas)
  }, [atlas])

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
