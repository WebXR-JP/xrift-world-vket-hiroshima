import { MeshBasicMaterial, type Texture } from 'three'

/**
 * アトラスの絵をインスタンスごとにずらして貼る（光の影響を受けない）。
 * ポスターが日陰でも沈まないようにし、全ブースの絵を 1 ドローコールで描くため、属性 atlasOffset を UV に足す
 */
export const createAtlasMaterial = (map: Texture): MeshBasicMaterial => {
  const material = new MeshBasicMaterial({ map })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 atlasOffset;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n\tvMapUv += atlasOffset;\n#endif')
  }
  material.customProgramCacheKey = () => 'booth-atlas'
  return material
}
