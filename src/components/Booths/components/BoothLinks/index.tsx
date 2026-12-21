import { Interactable, useConfirm } from '@xrift/world-components'
import { useCallback, useEffect, useMemo } from 'react'
import { BoxGeometry, MeshBasicMaterial } from 'three'
import { useShowcase } from '../../../Showcase'
import { BOOTH, DESCRIPTION_BOARD } from '../../constants'
import type { BoothPlacement } from '../../layout'
import { screenPlacement } from '../../screen'
import {
  BOOTH_LINK_ID_PREFIX,
  BOOTH_PANEL_LINK_ID_PREFIX,
  BOOTH_VIDEO_LINK_ID_PREFIX,
  type LinkTarget,
  boothLinkIndex,
  boothLinkTarget,
  boothVideoLinkIndex,
  boothYouTubeTarget,
  linkConfirmOptions,
  linkInteractionText,
  youtubeConfirmOptions,
} from '../../link'
import { clothFrame, tableArea, tableTopY } from '../../table'

type Props = {
  /** 段のブースの並びと、最後に広場のブース */
  placements: readonly BoothPlacement[]
}

/** 押せる範囲（ブースのローカル）。机の布の前の面と、机の上をまとめて覆う */
const hitBox = () => {
  const f = clothFrame()
  const t = tableArea()
  const y0 = BOOTH.floorThickness
  const y1 = tableTopY() + 0.22
  const z1 = f.front + 0.02
  const size: [number, number, number] = [f.width, y1 - y0, z1 - t.z0]
  const center: [number, number, number] = [f.centerX, (y0 + y1) / 2, (t.z0 + z1) / 2]
  return { size, center }
}

/**
 * 机の布か、左の脇の紹介パネルを押すと、確認してから出展者のサイトを新しいタブで開く。
 * 当たりは見えないメッシュ（visible=false は描かれないのでドローコールが増えないが、レイは当たる）。
 * パネルはブースのローカルで幅 1.1 × 高さ 0.9m・中心 1.0m・30° 内向き（表示している絵と同じ位置・向き）。
 * ブランクブースには置かない（照準の文字も出さない）
 */
export const BoothLinks = ({ placements }: Props) => {
  const { shownBooth } = useShowcase()
  const { requestConfirm } = useConfirm()
  const box = useMemo(hitBox, [])
  const geometry = useMemo(() => new BoxGeometry(...box.size), [box])
  const panelGeometry = useMemo(
    () => new BoxGeometry(DESCRIPTION_BOARD.width, DESCRIPTION_BOARD.height, 0.04),
    [],
  )
  const screen = useMemo(screenPlacement, [])
  const videoGeometry = useMemo(() => new BoxGeometry(screen.width, screen.height, 0.04), [screen])
  const material = useMemo(() => new MeshBasicMaterial(), [])

  const targets = useMemo(() => {
    let exhibit = 0
    return placements.map((p) => boothLinkTarget(p.tier < 0 ? shownBooth : exhibit++))
  }, [placements, shownBooth])

  const videoTargets = useMemo(() => {
    let exhibit = 0
    return placements.map((p) => boothYouTubeTarget(p.tier < 0 ? shownBooth : exhibit++))
  }, [placements, shownBooth])

  const open = useCallback(
    async (target: LinkTarget) => {
      const ok = await requestConfirm(linkConfirmOptions(target.name, target.url))
      if (ok) window.open(target.url, '_blank', 'noopener,noreferrer')
    },
    [requestConfirm],
  )

  const openVideo = useCallback(
    async (target: LinkTarget) => {
      const ok = await requestConfirm(youtubeConfirmOptions(target.name, target.url))
      if (ok) window.open(target.url, '_blank', 'noopener,noreferrer')
    },
    [requestConfirm],
  )

  const handleInteract = useCallback(
    (id: string) => {
      const index = boothLinkIndex(id)
      const target = index === null ? undefined : targets[index]
      if (target) void open(target)
    },
    [targets, open],
  )

  const handleVideoInteract = useCallback(
    (id: string) => {
      const index = boothVideoLinkIndex(id)
      const target = index === null ? undefined : videoTargets[index]
      if (target) void openVideo(target)
    },
    [videoTargets, openVideo],
  )

  useEffect(
    () => () => {
      geometry.dispose()
      panelGeometry.dispose()
      videoGeometry.dispose()
      material.dispose()
    },
    [geometry, panelGeometry, videoGeometry, material],
  )

  return (
    <>
      {placements.map((p, i) => {
        const target = targets[i]
        const videoTarget = videoTargets[i]
        if (!target && !videoTarget) return null
        return (
          <group key={i} position={p.position} rotation={[0, p.rotationY, 0]}>
            {target && (
              <Interactable
                id={`${BOOTH_LINK_ID_PREFIX}${i}`}
                onInteract={handleInteract}
                interactionText={linkInteractionText(target.host)}
              >
                <mesh geometry={geometry} material={material} position={box.center} visible={false} />
              </Interactable>
            )}
            {target && (
              <Interactable
                id={`${BOOTH_PANEL_LINK_ID_PREFIX}${i}`}
                onInteract={handleInteract}
                interactionText={linkInteractionText(target.host)}
              >
                <mesh
                  geometry={panelGeometry}
                  material={material}
                  position={[DESCRIPTION_BOARD.x, DESCRIPTION_BOARD.centerY, DESCRIPTION_BOARD.z]}
                  rotation={[0, DESCRIPTION_BOARD.rotationY, 0]}
                  visible={false}
                />
              </Interactable>
            )}
            {videoTarget && (
              <Interactable
                id={`${BOOTH_VIDEO_LINK_ID_PREFIX}${i}`}
                onInteract={handleVideoInteract}
                interactionText={`YouTubeを見る（${videoTarget.host}）`}
              >
                <mesh
                  geometry={videoGeometry}
                  material={material}
                  position={screen.position}
                  rotation={[0, screen.rotationY, 0]}
                  visible={false}
                />
              </Interactable>
            )}
          </group>
        )
      })}
    </>
  )
}
