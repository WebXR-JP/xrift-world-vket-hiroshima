import { useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Box3, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { ModelPlacement } from '../../../../exhibitors'
import type { BoothDress } from '../../dressing'
import type { BoothPlacement } from '../../layout'
import { boothModelTargets } from '../../media'
import { type ModelBounds, disposeObject3D, fitModelToPlacement } from '../../model'

type Loaded = { scene: Object3D; bounds: ModelBounds }

/** 読み込みの失敗は URL ごとに 1 回だけ知らせる */
const reportedErrors = new Set<string>()
const reportError = (url: string) => {
  if (reportedErrors.has(url)) return
  reportedErrors.add(url)
  console.warn('3D オブジェクトを読み込めませんでした:', url)
}

const readBounds = (scene: Object3D): ModelBounds | null => {
  const box = new Box3().setFromObject(scene)
  if (box.isEmpty()) return null
  const values = [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z]
  if (!values.every(Number.isFinite)) return null
  return {
    min: [box.min.x, box.min.y, box.min.z],
    max: [box.max.x, box.max.y, box.max.z],
  }
}

const applyFit = (scene: Object3D, bounds: ModelBounds, placement: ModelPlacement, scale: number) => {
  const fit = fitModelToPlacement(bounds, placement, scale)
  if (!fit) return
  scene.scale.setScalar(fit.scale)
  scene.position.set(...fit.position)
  scene.updateMatrixWorld(true)
}

type ObjectProps = {
  modelUrl: string
  placement: ModelPlacement
  scale?: number
}

/**
 * 入稿された 3D オブジェクト（GLB）を置き場所の枠に自動で収めて置く。
 * scale は自動フィットの倍率に掛ける大きさの調整。
 * アニメーションは再生せず、最初の姿勢のまま。読み込み中・失敗のときは何も置かない
 */
export const ModelObject = ({ modelUrl, placement, scale = 1 }: ObjectProps) => {
  const invalidate = useThree((s) => s.invalidate)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const placementRef = useRef(placement)
  placementRef.current = placement
  const scaleRef = useRef(scale)
  scaleRef.current = scale

  useEffect(() => {
    let alive = true
    setLoaded(null)
    new GLTFLoader()
      .loadAsync(modelUrl)
      .then((gltf) => {
        if (!alive) {
          disposeObject3D(gltf.scene)
          return
        }
        const bounds = readBounds(gltf.scene)
        if (!bounds || !fitModelToPlacement(bounds, placementRef.current, scaleRef.current)) {
          disposeObject3D(gltf.scene)
          return
        }
        applyFit(gltf.scene, bounds, placementRef.current, scaleRef.current)
        setLoaded({ scene: gltf.scene, bounds })
      })
      .catch(() => {
        if (alive) reportError(modelUrl)
      })
    return () => {
      alive = false
    }
  }, [modelUrl])

  useEffect(
    () => () => {
      if (loaded) disposeObject3D(loaded.scene)
    },
    [loaded],
  )

  useEffect(() => {
    if (!loaded) return
    applyFit(loaded.scene, loaded.bounds, placement, scale)
    invalidate()
  }, [loaded, placement, scale, invalidate])

  if (!loaded) return null
  return <primitive object={loaded.scene} />
}

type Props = {
  placements: readonly BoothPlacement[]
  dresses: readonly BoothDress[]
  /** 近い段のブースの番号と広場のブースの番号 */
  near: readonly number[]
}

/** 近いブースと広場のブースのうち、3D オブジェクトがある出展者のブースに置く */
export const BoothModels = ({ placements, dresses, near }: Props) => {
  const targets = useMemo(() => boothModelTargets(placements, dresses, near), [placements, dresses, near])
  return (
    <>
      {targets.map(({ index, modelUrl, modelPlacement, modelScale, placement }) => (
        <group
          key={`${index}-${modelPlacement}`}
          position={placement.position}
          rotation={[0, placement.rotationY, 0]}
        >
          <ModelObject modelUrl={modelUrl} placement={modelPlacement} scale={modelScale} />
        </group>
      ))}
    </>
  )
}
