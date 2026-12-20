import { useLayoutEffect, useRef } from 'react'
import { type BufferGeometry, InstancedBufferAttribute, type InstancedMesh, type Material, Matrix4 } from 'three'
import { smallAtlasCellOffset } from '../../atlasUv'
import type { InstanceSet } from '../../dressing'

type Props = {
  geometry: BufferGeometry
  material: Material
  set: InstanceSet
  /** 小さい絵を貼るもの。インスタンスごとにセルのずらし（atlasOffset）を書く */
  atlas?: boolean
  /** 隠すブース（並びの番号）。大きい絵で描いているブースの部品は、大きさ 0 の行列にする */
  hidden?: ReadonlySet<number>
}

const HIDDEN = new Matrix4().makeScale(0, 0, 0)
const NONE: ReadonlySet<number> = new Set()

/**
 * 全ブースの同じ部品を InstancedMesh 1 つで描く。インスタンスの数は変えず、
 * 広場のブースの切り替えや大きい絵への差し替えでは、行列とセルのずらしを書き直すだけにする
 */
export const BoothInstances = ({ geometry, material, set, atlas = false, hidden = NONE }: Props) => {
  const ref = useRef<InstancedMesh>(null)
  const count = set.matrices.length

  // InstancedMesh を作り直したとき（geometry・material・count が変わったとき）も書き直す
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    set.matrices.forEach((m, i) => mesh.setMatrixAt(i, hidden.has(set.owners[i]) ? HIDDEN : m))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [geometry, material, count, set, hidden])

  useLayoutEffect(() => {
    if (!atlas) return
    let offsets = geometry.getAttribute('atlasOffset') as InstancedBufferAttribute | undefined
    if (!offsets || offsets.count !== count) {
      offsets = new InstancedBufferAttribute(new Float32Array(count * 2), 2)
      geometry.setAttribute('atlasOffset', offsets)
    }
    set.cells.forEach((cell, i) => offsets.setXY(i, ...smallAtlasCellOffset(cell)))
    offsets.needsUpdate = true
  }, [geometry, set, atlas, count])

  return <instancedMesh ref={ref} args={[geometry, material, count]} />
}
