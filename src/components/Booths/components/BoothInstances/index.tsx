import { useLayoutEffect, useRef } from 'react'
import { type BufferGeometry, InstancedBufferAttribute, type InstancedMesh, type Material } from 'three'
import { atlasCellOffset } from '../../constants'
import type { InstanceSet } from '../../dressing'

type Props = {
  geometry: BufferGeometry
  material: Material
  set: InstanceSet
  /** アトラスの絵を貼るもの。インスタンスごとにセルのずらし（atlasOffset）を書く */
  atlas?: boolean
}

/**
 * 全ブースの同じ部品を InstancedMesh 1 つで描く。インスタンスの数は変えず、
 * 広場のブースの切り替えでは行列とセルのずらしを書き直すだけにする
 */
export const BoothInstances = ({ geometry, material, set, atlas = false }: Props) => {
  const ref = useRef<InstancedMesh>(null)
  const count = set.matrices.length

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    set.matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
    if (!atlas) return
    let offsets = geometry.getAttribute('atlasOffset') as InstancedBufferAttribute | undefined
    if (!offsets || offsets.count !== count) {
      offsets = new InstancedBufferAttribute(new Float32Array(count * 2), 2)
      geometry.setAttribute('atlasOffset', offsets)
    }
    set.cells.forEach((cell, i) => offsets.setXY(i, ...atlasCellOffset(cell)))
    offsets.needsUpdate = true
  }, [geometry, set, atlas, count])

  return <instancedMesh ref={ref} args={[geometry, material, count]} />
}
