import { Color, type MeshLambertMaterial, type Texture } from 'three'
import { LIGHTMAP } from '../constants'

/** 日陰の色。灰色にせず青紫に寄せる（灰色の影は生成物っぽく見えるため） */
export const SHADOW_TINT = new Color('#3A3D86')
/** 接地の暗がりの色 */
export const AO_TINT = new Color('#5E5888')

/** ライトマップの UV（ワールドの XZ から）。シェーダーと同じ式 */
export const lightmapUv = (x: number, z: number): [number, number] => [
  (x - LIGHTMAP.minX) / LIGHTMAP.size,
  1 - (z - LIGHTMAP.minZ) / LIGHTMAP.size,
]

export const LIGHTMAP_GLSL = /* glsl */ `
vec2 lightmapUv(vec2 xz) {
  return vec2((xz.x - ${LIGHTMAP.minX.toFixed(1)}) / ${LIGHTMAP.size.toFixed(1)}, 1.0 - (xz.y - ${LIGHTMAP.minZ.toFixed(1)}) / ${LIGHTMAP.size.toFixed(1)});
}
`

/**
 * Lambert に焼き込みの光を足す。上を向いた面だけ、太陽の光をライトマップの日向で、
 * 空の光を接地の暗がりで弱める。縦の面は頂点カラーの濃淡に任せる
 * ワールドの中の座標で引く（メッシュは World の group の直下に、移動なしで置く前提）
 */
export const applyBakedLight = (material: MeshLambertMaterial, lightmap: Texture, key: string): MeshLambertMaterial => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBakedLight = { value: lightmap }
    shader.uniforms.uShadowTint = { value: SHADOW_TINT }
    shader.uniforms.uAoTint = { value: AO_TINT }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${LIGHTMAP_GLSL}\nvarying vec2 vBakedUv;\nvarying float vBakedUp;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 bakedPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
bakedPos = instanceMatrix * bakedPos;
#endif
vBakedUv = lightmapUv(bakedPos.xz);
vBakedUp = objectNormal.y;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D uBakedLight;\nuniform vec3 uShadowTint;\nuniform vec3 uAoTint;\nvarying vec2 vBakedUv;\nvarying float vBakedUp;',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
vec3 baked = texture2D(uBakedLight, vBakedUv).rgb;
float bakedInside = step(0.0, vBakedUv.x) * step(vBakedUv.x, 1.0) * step(0.0, vBakedUv.y) * step(vBakedUv.y, 1.0);
float bakedUp = smoothstep(0.35, 0.85, vBakedUp) * bakedInside;
float sunVis = mix(1.0, baked.r, bakedUp);
float ao = mix(1.0, baked.g, bakedUp);
reflectedLight.directDiffuse *= mix(uShadowTint, vec3(1.0), sunVis);
reflectedLight.indirectDiffuse *= mix(uAoTint, vec3(1.0), ao);
reflectedLight.directDiffuse *= mix(vec3(0.85), vec3(1.0), ao);`,
      )
  }
  material.customProgramCacheKey = () => `baked-${key}`
  return material
}
