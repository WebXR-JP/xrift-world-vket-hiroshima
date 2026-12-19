import { MeshBasicMaterial, type Texture } from 'three'

/**
 * アトラスの絵をインスタンスごとにずらして貼る（光の影響を受けない）。
 * 背景画像が日陰でも沈まないようにし、全ブースの絵を 1 ドローコールで描くため、属性 atlasOffset を UV に足す。
 * vertexColors を付けると、頂点カラーで面の向きの明暗を付けられる（ジオメトリに color の属性が要る）
 */
export const createAtlasMaterial = (map: Texture, vertexColors = false): MeshBasicMaterial => {
  const material = new MeshBasicMaterial({ map, vertexColors })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 atlasOffset;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv += atlasOffset;\n#endif')
  }
  material.customProgramCacheKey = () => `booth-atlas-${vertexColors ? 'shaded' : 'flat'}`
  return material
}
