import { useEffect, useLayoutEffect, useMemo } from 'react'
import { type BufferAttribute, MeshBasicMaterial, PlaneGeometry } from 'three'
import { EXHIBITORS, exhibitorIndexForBooth } from '../../../../exhibitors'
import { useBoardAtlas } from '../../../../hooks/useBakedTextures'
import { boardAtlasLayout, boardLabelRegion } from '../../../Booths/boardAtlas'
import { regionUvs } from '../../../Booths/geometry'
import { PANEL_PARTS, boardToLocal } from '../../layout'

type Props = {
  shownBooth: number
}

const { name } = PANEL_PARTS
const BOARD_ATLAS = boardAtlasLayout(EXHIBITORS.length)
const POSITION = boardToLocal(name.left + name.width / 2, name.top + name.height / 2, 0.003)

/**
 * いま映しているブースの出展名。案内板の絵（board-atlas.webp）に入れた絵を貼る。
 * 絵の地は右の欄と同じ色で塗ってあるので、半透明にしなくても板になじむ
 */
export const BoardName = ({ shownBooth }: Props) => {
  const atlas = useBoardAtlas()
  const geometry = useMemo(() => new PlaneGeometry(name.width / 100, name.height / 100), [])
  const material = useMemo(() => new MeshBasicMaterial({ map: atlas }), [atlas])

  useLayoutEffect(() => {
    const index = exhibitorIndexForBooth(shownBooth)
    if (index === null) return
    const [bottomLeft, bottomRight, topRight, topLeft] = regionUvs(boardLabelRegion(BOARD_ATLAS, index), BOARD_ATLAS)
    const uv = geometry.getAttribute('uv') as BufferAttribute
    // PlaneGeometry の頂点は、左上・右上・左下・右下の順
    ;[topLeft, topRight, bottomLeft, bottomRight].forEach(([u, v], i) => uv.setXY(i, u, v))
    uv.needsUpdate = true
  }, [geometry, shownBooth])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  return <mesh geometry={geometry} material={material} position={POSITION} />
}
