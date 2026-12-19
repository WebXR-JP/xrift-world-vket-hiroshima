import { useEffect, useMemo } from 'react'
import { MeshLambertMaterial } from 'three'
import { useBoothAtlas, useLightmap } from '../../hooks/useBakedTextures'
import { applyBakedLight } from '../../utils/bakedLight'
import { useShowcase } from '../Showcase'
import { buildBackdropGeometry, buildBookGeometry, buildGoodsGeometry, buildPopGeometry } from './artGeometry'
import { buildClothGeometry } from './cloth'
import { BoothInstances } from './components/BoothInstances'
import { BoothLinks } from './components/BoothLinks'
import { QrStand } from './components/QrStand'
import { boothDresses, boothInstanceSets } from './dressing'
import { buildBoothStructureGeometry } from './geometry'
import { CAMERA_BOOTH, EXHIBIT_BOOTHS } from './layout'
import { createAtlasMaterial } from './material'

const PLACEMENTS = [...EXHIBIT_BOOTHS, CAMERA_BOOTH]

const buildGeometries = () => ({
  structure: buildBoothStructureGeometry(),
  backdrop: buildBackdropGeometry(),
  cloth: buildClothGeometry(),
  book: buildBookGeometry(),
  goods: buildGoodsGeometry(),
  pop: buildPopGeometry(),
})

/**
 * 出展ブースとカメラゾーンのブース 1 個。部品（構造・背景画像・布・本・小物・ポップ）ごとに InstancedMesh 1 つで描く。
 * カメラゾーンのブースにだけ、映している出展者のページの QR の案内板を添える。
 * 構造は光と焼き込みの影を受け、絵を貼るものは光を受けない（絵が日陰で沈まないように）
 */
export const Booths = () => {
  const atlas = useBoothAtlas()
  const lightmap = useLightmap()
  const { shownBooth } = useShowcase()
  const geometries = useMemo(buildGeometries, [])
  const lit = useMemo(
    () => applyBakedLight(new MeshLambertMaterial({ vertexColors: true }), lightmap, 'booth'),
    [lightmap],
  )
  const art = useMemo(() => createAtlasMaterial(atlas, true), [atlas])
  // 広場のブースは、映す段のブースと同じ絵・並べ方にする（行列とセルのずらしを書き直すだけ）
  const sets = useMemo(() => boothInstanceSets(PLACEMENTS, boothDresses(PLACEMENTS, shownBooth)), [shownBooth])

  useEffect(
    () => () => {
      for (const g of Object.values(geometries)) g.dispose()
      lit.dispose()
      art.dispose()
    },
    [geometries, lit, art],
  )

  return (
    <>
      <BoothInstances geometry={geometries.structure} material={lit} set={sets.base} />
      <BoothInstances geometry={geometries.backdrop} material={art} set={sets.base} atlas />
      <BoothInstances geometry={geometries.cloth} material={art} set={sets.cloth} atlas />
      <BoothInstances geometry={geometries.book} material={art} set={sets.books} atlas />
      <BoothInstances geometry={geometries.goods} material={art} set={sets.goods} atlas />
      <BoothInstances geometry={geometries.pop} material={art} set={sets.pop} atlas />
      <BoothLinks placements={PLACEMENTS} />
      <QrStand material={lit} />
    </>
  )
}
