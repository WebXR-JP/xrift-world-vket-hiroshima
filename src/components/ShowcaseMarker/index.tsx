import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { ConeGeometry, type Group, MeshLambertMaterial } from 'three'
import { BOOTH } from '../Booths/constants'
import { EXHIBIT_BOOTHS } from '../Booths/layout'
import { useShowcase } from '../Showcase'

/** 吊り看板の上端よりこれだけ上に浮かべる */
const LIFT = 0.9
const BOB = 0.15
const SIGN_TOP = BOOTH.floorThickness + BOOTH.height + BOOTH.sign.lift + BOOTH.sign.height

/** いま広場に映している段のブースの上に、下向きの矢印を浮かべる。動きは ref で付ける */
export const ShowcaseMarker = () => {
  const { shownBooth, now } = useShowcase()
  const ref = useRef<Group>(null)
  const geometry = useMemo(() => {
    const g = new ConeGeometry(0.6, 1.2, 4)
    g.rotateX(Math.PI)
    return g
  }, [])
  const material = useMemo(() => new MeshLambertMaterial({ color: '#F2B33D', emissive: '#6B4A0C' }), [])
  const base = EXHIBIT_BOOTHS[shownBooth]?.position ?? EXHIBIT_BOOTHS[0].position

  useFrame(() => {
    const g = ref.current
    if (!g) return
    const t = now() / 1000
    g.position.y = base[1] + SIGN_TOP + LIFT + Math.sin(t * 2) * BOB
    g.rotation.y = t * 0.8
  })

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  return (
    <group ref={ref} position={[base[0], base[1] + SIGN_TOP + LIFT, base[2]]}>
      <mesh geometry={geometry} material={material} />
    </group>
  )
}
