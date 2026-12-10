import { MeshBuilder } from '../../utils/meshBuilder'

/** 景色をマテリアル（テクスチャ）ごとに分けて組み立てる入れ物 */
export type SceneryBuilders = {
  grass: MeshBuilder
  plaster: MeshBuilder
  roof: MeshBuilder
  wood: MeshBuilder
  /** 石積み（石垣・アーチ）。会場の石積みと同じマテリアルで描く */
  masonry: MeshBuilder
  /** テクスチャ無し（頂点カラーのみ） */
  plain: MeshBuilder
}

export const createSceneryBuilders = (): SceneryBuilders => ({
  grass: new MeshBuilder(),
  plaster: new MeshBuilder(),
  roof: new MeshBuilder(),
  wood: new MeshBuilder(),
  masonry: new MeshBuilder(),
  plain: new MeshBuilder(),
})
