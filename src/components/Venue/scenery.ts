import type { BufferGeometry } from 'three'
import { buildArcade } from './arcade'
import { type SceneryBuilders, createSceneryBuilders } from './builders'
import { buildVillage } from './buildings'
import { buildIslands } from './islands'
import { buildNature } from './nature'
import { buildPier } from './pier'
import { buildPlazaProps } from './props'
import { buildTierRailings } from './railings'
import { buildHill } from './terrain'

export type SceneryGeometries = Record<keyof SceneryBuilders, BufferGeometry>

/** 景色（丘・村・木・岩・桟橋・港の小物・手すり・島）を、マテリアルごとのジオメトリにまとめる */
export const buildSceneryGeometries = (): SceneryGeometries => {
  const k = createSceneryBuilders()
  buildHill(k)
  buildVillage(k)
  buildArcade(k)
  buildNature(k)
  buildPier(k)
  buildPlazaProps(k)
  buildTierRailings(k)
  buildIslands(k)
  return {
    grass: k.grass.toGeometry(),
    plaster: k.plaster.toGeometry(),
    roof: k.roof.toGeometry(),
    wood: k.wood.toGeometry(),
    masonry: k.masonry.toGeometry(),
    plain: k.plain.toGeometry(),
  }
}
