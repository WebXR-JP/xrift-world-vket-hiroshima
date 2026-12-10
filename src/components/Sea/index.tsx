import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CircleGeometry, Color, ShaderMaterial } from 'three'
import { CAUSTICS, LIGHTMAP, VENUE } from '../../constants'
import { useCausticsTexture, useLightmap } from '../../hooks/useBakedTextures'
import { LIGHTMAP_GLSL } from '../../utils/bakedLight'

const SEA_RADIUS = 790

const vertexShader = /* glsl */ `
varying vec2 vPos;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPos = world.xz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

// 岸の近くは明るいターコイズ、沖へ行くほど青く、水平線は空へなじませる。
// 水底に揺れる光の網目は、ゆがませた 2 方向の縞の谷を細く光らせて作る（半透明は使わない）
const fragmentShader = /* glsl */ `
uniform float uTime;
uniform sampler2D uBakedLight;
uniform sampler2D uCaustics;
uniform vec3 uShallow;
uniform vec3 uMid;
uniform vec3 uFar;
uniform vec3 uHorizon;
uniform vec3 uLagoon;
varying vec2 vPos;
${LIGHTMAP_GLSL}

/** 水底のゆらぎ。白黒の絵を 2 枚、向きと速さを変えて流し、重なったところを明るくする */
float caustics(vec2 p, float t) {
  vec2 a = p / ${CAUSTICS.size.toFixed(1)} + vec2(t * 0.021, t * 0.013);
  vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * p / ${(CAUSTICS.size * 1.37).toFixed(2)} + vec2(-t * 0.017, t * 0.024);
  float c1 = texture2D(uCaustics, a).r;
  float c2 = texture2D(uCaustics, q).r;
  return min(c1, c2) * 1.6 + (c1 + c2) * 0.15;
}

void main() {
  float d = length(vPos);
  vec3 c = mix(uShallow, uMid, smoothstep(13.0, 48.0, d));
  c = mix(c, uFar, smoothstep(60.0, 220.0, d));
  c = mix(c, uHorizon, smoothstep(420.0, 790.0, d));
  // 岸からの距離（焼き込み）で、浅瀬を明るく透けた色にし、岸と岩のまわりに白い波打ち際を出す
  vec2 luv = lightmapUv(vPos);
  float inside = step(0.0, luv.x) * step(luv.x, 1.0) * step(0.0, luv.y) * step(luv.y, 1.0);
  float shore = mix(1.0, texture2D(uBakedLight, luv).b, inside) * ${LIGHTMAP.shoreRange.toFixed(1)};
  c = mix(uLagoon, c, smoothstep(0.5, 12.0, shore));
  float swell = 0.5 + 0.5 * sin(uTime * 1.1 + vPos.x * 0.15 + vPos.y * 0.1);
  float foam = 1.0 - smoothstep(0.15 + swell * 0.25, 0.45 + swell * 0.35, shore);
  float foam2 = (1.0 - smoothstep(0.06, 0.18, abs(shore - (1.1 + swell * 0.6)))) * 0.4;
  // 浅瀬ではっきり、沖では薄く（岸からの距離で強さを変える）
  float strength = mix(0.22, 0.04, smoothstep(4.0, 22.0, shore)) * (1.0 - smoothstep(60.0, 180.0, d));
  if (strength > 0.001) c += vec3(0.75, 0.95, 0.9) * caustics(vPos, uTime) * strength * smoothstep(0.8, 3.0, shore);
  c = mix(c, vec3(0.97, 0.99, 1.0), max(foam, foam2));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

/** 海。不透明の板 1 枚で、動かすのは時刻の uniform だけ */
export const Sea = () => {
  const lightmap = useLightmap()
  const caustics = useCausticsTexture()
  const geometry = useMemo(() => {
    const g = new CircleGeometry(SEA_RADIUS, 64)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBakedLight: { value: lightmap },
          uCaustics: { value: caustics },
          uLagoon: { value: new Color('#4FD8DF') },
          uShallow: { value: new Color('#22C2D6') },
          uMid: { value: new Color('#068CDA') },
          uFar: { value: new Color('#0A5FD8') },
          uHorizon: { value: new Color('#5EA6EC') },
        },
        vertexShader,
        fragmentShader,
      }),
    [lightmap, caustics],
  )

  useFrame((_, delta) => {
    // 長く開いたままでも sin の精度が落ちないよう、1 時間で巻き戻す
    material.uniforms.uTime.value = (material.uniforms.uTime.value + delta) % 3600
  })

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  return <mesh geometry={geometry} material={material} position={[0, VENUE.seaLevel, 0]} />
}
