import { useEffect, useMemo } from 'react'
import { MeshLambertMaterial, type Texture } from 'three'
import { TEXTURES } from '../../constants'
import { useLightmap, useTiledTexture } from '../../hooks/useBakedTextures'
import { applyBakedLight } from '../../utils/bakedLight'
import { STONE_VISUAL } from './constants'
import { buildSceneryGeometries } from './scenery'
import { buildStoneGeometries } from './stone'

const baked = (lightmap: Texture, key: string, map?: Texture) =>
  applyBakedLight(new MeshLambertMaterial(map ? { map, vertexColors: true } : { vertexColors: true }), lightmap, key)

/** 会場の動かない部分。マテリアル（テクスチャ）ごとに 1 つのメッシュにまとめる */
export const Venue = () => {
  const lightmap = useLightmap()
  const maps = {
    paving: useTiledTexture(TEXTURES.paving),
    masonry: useTiledTexture(TEXTURES.masonry),
    grass: useTiledTexture(TEXTURES.grass),
    plaster: useTiledTexture(TEXTURES.plaster),
    roof: useTiledTexture(TEXTURES.roof),
    wood: useTiledTexture(TEXTURES.wood),
  }
  const stone = useMemo(() => buildStoneGeometries(STONE_VISUAL), [])
  const scenery = useMemo(() => buildSceneryGeometries(), [])
  const materials = useMemo(
    () => ({
      paving: baked(lightmap, 'paving', maps.paving),
      masonry: baked(lightmap, 'masonry', maps.masonry),
      grass: baked(lightmap, 'grass', maps.grass),
      plaster: baked(lightmap, 'plaster', maps.plaster),
      roof: baked(lightmap, 'roof', maps.roof),
      wood: baked(lightmap, 'wood', maps.wood),
      plain: baked(lightmap, 'plain'),
    }),
    [lightmap, maps.paving, maps.masonry, maps.grass, maps.plaster, maps.roof, maps.wood],
  )

  useEffect(
    () => () => {
      stone.top.dispose()
      stone.wall.dispose()
      for (const g of Object.values(scenery)) g.dispose()
      for (const m of Object.values(materials)) m.dispose()
    },
    [stone, scenery, materials],
  )

  return (
    <>
      <mesh geometry={stone.top} material={materials.paving} />
      <mesh geometry={stone.wall} material={materials.masonry} />
      <mesh geometry={scenery.masonry} material={materials.masonry} />
      <mesh geometry={scenery.grass} material={materials.grass} />
      <mesh geometry={scenery.plaster} material={materials.plaster} />
      <mesh geometry={scenery.roof} material={materials.roof} />
      <mesh geometry={scenery.wood} material={materials.wood} />
      <mesh geometry={scenery.plain} material={materials.plain} />
    </>
  )
}
