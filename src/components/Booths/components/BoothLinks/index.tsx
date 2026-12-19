import { Interactable, useConfirm } from '@xrift/world-components'
import { useCallback, useEffect, useMemo } from 'react'
import { BoxGeometry, MeshBasicMaterial } from 'three'
import { useShowcase } from '../../../Showcase'
import { BOOTH } from '../../constants'
import type { BoothPlacement } from '../../layout'
import { type LinkTarget, boothLinkTarget, linkConfirmOptions, linkInteractionText } from '../../link'
import { clothFrame, tableArea, tableTopY } from '../../table'

const ID_PREFIX = 'vket-booth-link-'

type Props = {
  /** 段のブースの並びと、最後に広場のブース */
  placements: readonly BoothPlacement[]
}

/** 押せる範囲（ブースのローカル）。机の布の前の面と、机の上のポップの札をまとめて覆う */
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
 * 机（布とポップの札）を押すと、確認してから出展者のサイトを新しいタブで開く。
 * 当たりは見えないメッシュ（visible=false は描かれないのでドローコールが増えないが、レイは当たる）。
 * ブランクブースには置かない（照準の文字も出さない）
 */
export const BoothLinks = ({ placements }: Props) => {
  const { shownBooth } = useShowcase()
  const { requestConfirm } = useConfirm()
  const box = useMemo(hitBox, [])
  const geometry = useMemo(() => new BoxGeometry(...box.size), [box])
  const material = useMemo(() => new MeshBasicMaterial(), [])

  const targets = useMemo(() => {
    let exhibit = 0
    return placements.map((p) => boothLinkTarget(p.tier < 0 ? shownBooth : exhibit++))
  }, [placements, shownBooth])

  const open = useCallback(
    async (target: LinkTarget) => {
      const ok = await requestConfirm(linkConfirmOptions(target.name, target.url))
      if (ok) window.open(target.url, '_blank', 'noopener,noreferrer')
    },
    [requestConfirm],
  )

  const handleInteract = useCallback(
    (id: string) => {
      const target = targets[Number(id.slice(ID_PREFIX.length))]
      if (target) void open(target)
    },
    [targets, open],
  )

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  return (
    <>
      {placements.map((p, i) => {
        const target = targets[i]
        if (!target) return null
        return (
          <group key={i} position={p.position} rotation={[0, p.rotationY, 0]}>
            <Interactable
              id={`${ID_PREFIX}${i}`}
              onInteract={handleInteract}
              interactionText={linkInteractionText(target.host)}
            >
              <mesh geometry={geometry} material={material} position={box.center} visible={false} />
            </Interactable>
          </group>
        )
      })}
    </>
  )
}
