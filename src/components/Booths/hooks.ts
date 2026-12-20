import { useFrame, useThree } from '@react-three/fiber'
import { useXRift } from '@xrift/world-components'
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { type Group, type MeshBasicMaterial, Vector3 } from 'three'
import { EXHIBITORS } from '../../exhibitors'
import { autoBoothIndex } from '../Showcase/utils'
import { AUTO_INTERVAL_MS } from '../Showcase/constants'
import { useShowcase } from '../Showcase'
import { type BoothDress, boothDress } from './dressing'
import { HdTextureCache } from './hdTextures'
import { EXHIBIT_BOOTHS } from './layout'
import { BOOTH_LOD, sameNumbers, selectNearBooths } from './lod'

/** 大きい絵で描くブース（並びの番号）と、そのマテリアル */
export type HdBooth = { index: number; material: MeshBasicMaterial }

/** 大きい絵にするブースと、その対象になるブースの番号（近い段のブース＋広場のブース） */
export type HdBoothSelection = {
  booths: HdBooth[]
  /** 近い段のブースの番号（小さい順）と、最後に広場のブースの番号。紹介動画・3D オブジェクトの対象にも使う */
  indices: readonly number[]
}

/** 広場のブースに映せる数（Showcase と同じ） */
const SHOWABLE = Math.min(EXHIBITORS.length, EXHIBIT_BOOTHS.length)
/** 並びの中の広場のブースの番号（段のブースの次） */
const CAMERA_INDEX = EXHIBIT_BOOTHS.length
const NONE: readonly number[] = []
const BOOTH_POSITIONS = EXHIBIT_BOOTHS.map((p) => new Vector3(...p.position))
const eye = new Vector3()

/**
 * 近いブースと広場のブースを、大きい絵で描くように選ぶ。近さはカメラ（プレイヤーの目）の位置で 0.5 秒に 1 回調べる。
 * 大きい絵は読み終えたものだけ返す（それまでは小さい絵のまま）。広場の次に映すブースの絵は先に読んでおく。
 * 選んだブースの番号（indices）は、紹介動画・3D オブジェクトを出す対象にも使う。
 * group は Booths の group（World の position・scale を外して、ブースの座標で距離を測るため）
 */
export const useHdBooths = (group: RefObject<Group | null>, dresses: readonly BoothDress[]): HdBoothSelection => {
  const { baseUrl } = useXRift()
  const gl = useThree((s) => s.gl)
  const { now } = useShowcase()
  const [loaded, setLoaded] = useState(0)
  const cache = useMemo(() => new HdTextureCache(baseUrl, gl, () => setLoaded((v) => v + 1)), [baseUrl, gl])
  const [near, setNear] = useState(NONE)
  const [upcoming, setUpcoming] = useState(() => autoBoothIndex(now() + AUTO_INTERVAL_MS, SHOWABLE))
  const nearRef = useRef(near)
  const elapsed = useRef(Number.POSITIVE_INFINITY)

  useEffect(() => () => cache.dispose(), [cache])

  useFrame((state, delta) => {
    elapsed.current += delta
    if (elapsed.current < BOOTH_LOD.interval || !group.current) return
    elapsed.current = 0
    state.camera.getWorldPosition(eye)
    group.current.worldToLocal(eye)
    const distances = BOOTH_POSITIONS.map((p) => eye.distanceTo(p))
    const range = state.gl.xr.isPresenting ? BOOTH_LOD.near.vr : BOOTH_LOD.near.pc
    const next = selectNearBooths(distances, nearRef.current, range)
    if (!sameNumbers(next, nearRef.current)) {
      nearRef.current = next
      setNear(next)
    }
    setUpcoming(autoBoothIndex(now() + AUTO_INTERVAL_MS, SHOWABLE))
  })

  const indices = useMemo(() => [...near, CAMERA_INDEX], [near])
  // 描くセルと、広場に次に映すセル。描き終えたあと（コミットのあと）に伝え、描いている絵を片付けないようにする
  const cells = useMemo(
    () => [...new Set([...indices.map((i) => dresses[i].cell), boothDress(upcoming).cell])],
    [indices, dresses, upcoming],
  )
  useEffect(() => cache.use(cells), [cache, cells])

  // loaded は、絵を読み終えたことを知らせるためだけに入れる
  const booths = useMemo(
    () =>
      indices.flatMap((index) => {
        const material = cache.material(dresses[index].cell)
        return material ? [{ index, material }] : []
      }),
    [cache, indices, dresses, loaded],
  )
  return useMemo(() => ({ booths, indices }), [booths, indices])
}
