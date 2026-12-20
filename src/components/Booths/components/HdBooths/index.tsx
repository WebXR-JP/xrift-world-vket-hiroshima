import { useEffect, useMemo } from 'react'
import type { BufferGeometry } from 'three'
import type { BoothDress } from '../../dressing'
import { placementMatrix } from '../../dressing'
import { buildHdArtGeometry, hdArtKey } from '../../hdArtGeometry'
import type { HdBooth } from '../../hooks'
import type { BoothPlacement } from '../../layout'

type Props = {
  placements: readonly BoothPlacement[]
  dresses: readonly BoothDress[]
  booths: readonly HdBooth[]
}

/**
 * 大きい絵にしたブースの絵の部品。1 ブースを、部品（背景画像・布・紹介文のパネル）をまとめたジオメトリ 1 つ・大きい絵 1 枚で描く（1 ドローコール）。
 * まとめたジオメトリはブランクかどうかの 2 通りだけ作り、使い回す
 */
export const HdBooths = ({ placements, dresses, booths }: Props) => {
  const geometries = useMemo(() => new Map<string, BufferGeometry>(), [])
  const geometryFor = (dress: BoothDress) => {
    const key = hdArtKey(dress)
    let geometry = geometries.get(key)
    if (!geometry) {
      geometry = buildHdArtGeometry(dress)
      geometries.set(key, geometry)
    }
    return geometry
  }
  const matrices = useMemo(() => placements.map(placementMatrix), [placements])

  useEffect(
    () => () => {
      for (const g of geometries.values()) g.dispose()
      geometries.clear()
    },
    [geometries],
  )

  return (
    <>
      {booths.map(({ index, material }) => (
        <mesh
          key={index}
          geometry={geometryFor(dresses[index])}
          material={material}
          matrix={matrices[index]}
          matrixAutoUpdate={false}
        />
      ))}
    </>
  )
}
