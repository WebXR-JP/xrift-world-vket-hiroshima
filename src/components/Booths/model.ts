/**
 * 3D オブジェクトの置き場所と、枠に収める自動の大きさ。
 * 座標はブースのローカル（原点は床の中心、奥 -Z・正面 +Z）。モデルの向きは GLB のまま（正面 +Z）。
 * 入稿システムの Booth3D/world/model.ts と同じ式
 */
import type { BufferGeometry, Material, Mesh, Object3D, Texture } from 'three'
import type { ModelPlacement } from '../../exhibitors'
import { BOOTH } from './constants'
import { clothFrame, tableArea } from './table'

export type ModelPlacementBase = { x: number; y: number; z: number }
export type ModelBox = { width: number; depth: number; height: number }

/** 置き場所ごとの枠（幅 × 奥行き × 高さ、m） */
export const MODEL_PLACEMENT_BOX: Record<ModelPlacement, ModelBox> = {
  table: { width: 0.8, depth: 0.35, height: 0.7 },
  left: { width: 0.9, depth: 0.8, height: 1.2 },
  right: { width: 0.9, depth: 0.8, height: 1.2 },
}

/** 3D オブジェクトの底面の中心（接地する位置） */
export const modelPlacementBase = (placement: ModelPlacement): ModelPlacementBase => {
  if (placement === 'left') return { x: -1.72, y: BOOTH.floorThickness, z: 0.1 }
  if (placement === 'right') return { x: 1.72, y: BOOTH.floorThickness, z: 0.1 }
  const a = tableArea()
  return { x: 0, y: clothFrame().top + 0.002, z: (a.z0 + a.z1) / 2 }
}

export type ModelBounds = {
  min: [number, number, number]
  max: [number, number, number]
}

export type ModelFit = {
  /** 縦横比を保った縮尺 */
  scale: number
  /** モデル（元の大きさ）の原点を置く位置。底面が置き場所に接地し、幅・奥行きの中心がそろう */
  position: [number, number, number]
}

/**
 * bounding box を置き場所の枠に縦横比を保って収め、底面を接地・横は中央に置く。
 * 0 の寸法は無視し、全部 0 のときは置かない（null）
 */
export const fitModelToPlacement = (bounds: ModelBounds, placement: ModelPlacement): ModelFit | null => {
  const [x0, y0, z0] = bounds.min
  const [x1, y1, z1] = bounds.max
  const size = { x: x1 - x0, y: y1 - y0, z: z1 - z0 }
  const box = MODEL_PLACEMENT_BOX[placement]
  const eps = 1e-9
  const ratios = [
    size.x > eps ? box.width / size.x : Number.POSITIVE_INFINITY,
    size.y > eps ? box.height / size.y : Number.POSITIVE_INFINITY,
    size.z > eps ? box.depth / size.z : Number.POSITIVE_INFINITY,
  ].filter(Number.isFinite)
  if (ratios.length === 0) return null
  const scale = Math.min(...ratios)
  const base = modelPlacementBase(placement)
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  return {
    scale,
    position: [base.x - cx * scale, base.y - y0 * scale, base.z - cz * scale],
  }
}

const isTexture = (v: unknown): v is Texture =>
  typeof v === 'object' && v !== null && (v as { isTexture?: boolean }).isTexture === true

/** 読み込んだ GLB のシーンを片付ける（ジオメトリ・マテリアル・テクスチャを Set で重複なく dispose） */
export const disposeObject3D = (root: Object3D) => {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  root.traverse((object) => {
    const mesh = object as Mesh
    if (mesh.geometry) geometries.add(mesh.geometry)
    const material = mesh.material
    if (Array.isArray(material)) for (const m of material) materials.add(m)
    else if (material) materials.add(material)
  })
  for (const material of materials) {
    for (const value of Object.values(material as unknown as Record<string, unknown>)) {
      if (isTexture(value)) textures.add(value)
    }
    material.dispose()
  }
  for (const texture of textures) texture.dispose()
  for (const geometry of geometries) geometry.dispose()
}
