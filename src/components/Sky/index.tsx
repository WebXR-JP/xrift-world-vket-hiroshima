import { useLoader } from '@react-three/fiber'
import { useXRift } from '@xrift/world-components'
import { useEffect, useMemo } from 'react'
import { BackSide, LinearFilter, SRGBColorSpace, ShaderMaterial, SphereGeometry, TextureLoader } from 'three'
import { SKY } from '../../constants'
import { buildCloudGeometry } from './clouds'

const SKY_RADIUS = 800

const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// 方向から空の絵を引く。横は方位（継ぎ目は西の丘の後ろ）、縦は仰角（水平線が下端、真上が上端）
const fragmentShader = /* glsl */ `
uniform sampler2D uSky;
uniform float uSeam;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float az = atan(d.x, -d.z);
  float u = fract((az - uSeam) / 6.28318530718);
  float v = clamp(asin(clamp(d.y, -1.0, 1.0)) / 1.57079632679, 0.002, 0.998);
  gl_FragColor = texture2D(uSky, vec2(u, v));
  #include <colorspace_fragment>
}
`

/** 空の絵を貼った球と、村の上の雲。不透明で、ほかのものより先に描く */
export const Sky = () => {
  const { baseUrl } = useXRift()
  const texture = useLoader(TextureLoader, `${baseUrl}${SKY.file}`)
  const sphere = useMemo(() => new SphereGeometry(SKY_RADIUS, 32, 16), [])
  const material = useMemo(() => {
    texture.colorSpace = SRGBColorSpace
    // 継ぎ目で UV が飛ぶとミップマップの段差が線になるので、ミップマップは使わない
    texture.generateMipmaps = false
    texture.minFilter = LinearFilter
    texture.needsUpdate = true
    return new ShaderMaterial({
      uniforms: { uSky: { value: texture }, uSeam: { value: SKY.seamAzimuth } },
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      // 絵の色をそのまま出す（トーンマップで沈ませない）
      toneMapped: false,
    })
  }, [texture])
  const clouds = useMemo(() => buildCloudGeometry(), [])

  useEffect(
    () => () => {
      sphere.dispose()
      material.dispose()
      clouds.dispose()
    },
    [sphere, material, clouds],
  )

  return (
    <>
      <mesh geometry={sphere} material={material} renderOrder={-2} frustumCulled={false} />
      <mesh geometry={clouds} renderOrder={-1}>
        <meshBasicMaterial vertexColors />
      </mesh>
    </>
  )
}
