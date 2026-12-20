import { useEffect, useMemo, useRef } from 'react'
import { type Group, MeshLambertMaterial } from 'three'
import { useBoothAtlas, useLightmap } from '../../hooks/useBakedTextures'
import { applyBakedLight } from '../../utils/bakedLight'
import { useShowcase } from '../Showcase'
import { buildBackdropGeometry, buildBookGeometry, buildGoodsGeometry, buildPopGeometry } from './artGeometry'
import { buildClothGeometry } from './cloth'
import { BoothInstances } from './components/BoothInstances'
import { BoothLinks } from './components/BoothLinks'
import { HdBooths } from './components/HdBooths'
import { QrStand } from './components/QrStand'
import { boothDresses, boothInstanceSets } from './dressing'
import { buildBoothStructureGeometry } from './geometry'
import { useHdBooths } from './hooks'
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
 * 構造は光と焼き込みの影を受け、絵を貼るものは光を受けない（絵が日陰で沈まないように）。
 * 絵は全ブースの小さい絵で描き、近いブースと広場のブースだけ大きい絵に差し替える（そのブースの小さい絵の部品は隠す）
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
  const dresses = useMemo(() => boothDresses(PLACEMENTS, shownBooth), [shownBooth])
  const sets = useMemo(() => boothInstanceSets(PLACEMENTS, dresses), [dresses])
  const groupRef = useRef<Group>(null)
  const hd = useHdBooths(groupRef, dresses)
  const hidden = useMemo(() => new Set(hd.map((b) => b.index)), [hd])

  useEffect(
    () => () => {
      for (const g of Object.values(geometries)) g.dispose()
      lit.dispose()
      art.dispose()
    },
    [geometries, lit, art],
  )

  return (
    <group ref={groupRef}>
      <BoothInstances geometry={geometries.structure} material={lit} set={sets.base} />
      <BoothInstances geometry={geometries.backdrop} material={art} set={sets.base} atlas hidden={hidden} />
      <BoothInstances geometry={geometries.cloth} material={art} set={sets.cloth} atlas hidden={hidden} />
      <BoothInstances geometry={geometries.book} material={art} set={sets.books} atlas hidden={hidden} />
      <BoothInstances geometry={geometries.goods} material={art} set={sets.goods} atlas hidden={hidden} />
      <BoothInstances geometry={geometries.pop} material={art} set={sets.pop} atlas hidden={hidden} />
      <HdBooths placements={PLACEMENTS} dresses={dresses} booths={hd} />
      <BoothLinks placements={PLACEMENTS} />
      <QrStand material={lit} />
    </group>
  )
}
