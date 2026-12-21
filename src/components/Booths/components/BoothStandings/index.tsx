import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import {
  DoubleSide,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three'
import type { BoothDress } from '../../dressing'
import type { BoothPlacement } from '../../layout'
import { boothStandingTargets } from '../../media'

const STANDING = { maxWidth: 1.2, maxHeight: 1.6, x: 0, z: -0.65, bottom: 0.12 } as const

const reportedErrors = new Set<string>()
const reportError = (url: string) => {
  if (reportedErrors.has(url)) return
  reportedErrors.add(url)
  console.warn('立ち絵画像を読み込めませんでした:', url)
}

const StandingPlane = ({
  texture,
  imageWidth,
  imageHeight,
  scale,
  offsetX,
}: {
  texture: Texture
  imageWidth: number
  imageHeight: number
  scale: number
  offsetX: number
}) => {
  const invalidate = useThree((s) => s.invalidate)
  const geometry = useMemo(() => new PlaneGeometry(1, 1), [])
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.01,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
    [texture],
  )
  const fit = Math.min(STANDING.maxWidth / imageWidth, STANDING.maxHeight / imageHeight)
  const width = imageWidth * fit * scale
  const height = imageHeight * fit * scale
  const position: [number, number, number] = [STANDING.x + offsetX, STANDING.bottom + height / 2, STANDING.z]
  useEffect(() => {
    invalidate()
  }, [invalidate, width, height, position[0]])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  return <mesh geometry={geometry} material={material} position={position} scale={[width, height, 1]} />
}

const StandingImage = ({
  standingUrl,
  standingScale,
  standingOffsetX,
}: {
  standingUrl: string
  standingScale: number
  standingOffsetX: number
}) => {
  const invalidate = useThree((s) => s.invalidate)
  const [loaded, setLoaded] = useState<{ texture: Texture; width: number; height: number } | null>(null)

  useEffect(() => {
    let alive = true
    setLoaded(null)
    new TextureLoader()
      .loadAsync(standingUrl)
      .then((texture) => {
        if (!alive) {
          texture.dispose()
          return
        }
        texture.colorSpace = SRGBColorSpace
        const image = texture.image as { width?: number; height?: number } | undefined
        const width = image?.width ?? 0
        const height = image?.height ?? 0
        if (!(width > 0 && height > 0)) {
          texture.dispose()
          return
        }
        setLoaded({ texture, width, height })
        invalidate()
      })
      .catch(() => {
        if (alive) reportError(standingUrl)
      })
    return () => {
      alive = false
    }
  }, [standingUrl, invalidate])

  useEffect(
    () => () => {
      loaded?.texture.dispose()
    },
    [loaded],
  )

  if (!loaded) return null
  return (
    <StandingPlane
      texture={loaded.texture}
      imageWidth={loaded.width}
      imageHeight={loaded.height}
      scale={standingScale}
      offsetX={standingOffsetX}
    />
  )
}

type Props = {
  placements: readonly BoothPlacement[]
  dresses: readonly BoothDress[]
  /** 近い段のブースの番号と広場のブースの番号 */
  near: readonly number[]
}

/** 近いブースと広場のブースのうち、透過の立ち絵画像がある出展者のブースの机の後ろに立たせる */
export const BoothStandings = ({ placements, dresses, near }: Props) => {
  const targets = useMemo(() => boothStandingTargets(placements, dresses, near), [placements, dresses, near])
  return (
    <>
      {targets.map(({ index, standingUrl, standingScale, standingOffsetX, placement }) => (
        <group key={index} position={placement.position} rotation={[0, placement.rotationY, 0]}>
          <StandingImage
            standingUrl={standingUrl}
            standingScale={standingScale}
            standingOffsetX={standingOffsetX}
          />
        </group>
      ))}
    </>
  )
}
