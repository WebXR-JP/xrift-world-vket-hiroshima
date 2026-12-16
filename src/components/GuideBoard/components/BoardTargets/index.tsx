import { Interactable } from '@xrift/world-components'
import { useCallback, useEffect, useMemo } from 'react'
import { CircleGeometry, MeshBasicMaterial, PlaneGeometry } from 'three'
import { BLANK_BOOTH_LABEL, exhibitorForBooth } from '../../../../exhibitors'
import { EXHIBIT_BOOTHS } from '../../../Booths/layout'
import { useShowcase } from '../../../Showcase'
import { ICON_RADIUS } from '../../icons'
import { PANEL_PARTS, boardIconPosition, boardToLocal } from '../../layout'

const ID_PREFIX = 'vket-guide-booth-'
const AUTO_ID = 'vket-guide-auto'
/** 当たりは見た目より少し手前に置く（板の当たり判定に遮られないように） */
const HIT_Z = 0.01

const ICONS = EXHIBIT_BOOTHS.map((p, i) => ({
  id: `${ID_PREFIX}${i}`,
  name: exhibitorForBooth(i)?.name ?? BLANK_BOOTH_LABEL,
  position: boardToLocal(...boardIconPosition(p), HIT_Z),
}))

const { button } = PANEL_PARTS
const BUTTON_POSITION = boardToLocal((button.left + button.right) / 2, button.top + button.height / 2, HIT_Z)

/**
 * 押せるところ。見えない当たり用のメッシュを 1 つずつ Interactable にする。
 * visible=false のメッシュは描かれない（ドローコールが増えない）が、レイは当たる。
 * ブランクブースは押しても何も起きない（Showcase の select が受け付けない）。enabled=false にすると
 * 照準を合わせたときの「出展者募集中」も出なくなるので、押せる形のままにする
 */
export const BoardTargets = () => {
  const { state, select, backToAuto } = useShowcase()
  const circle = useMemo(() => new CircleGeometry(ICON_RADIUS, 16), [])
  const plane = useMemo(() => new PlaneGeometry((button.right - button.left) / 100, button.height / 100), [])
  const material = useMemo(() => new MeshBasicMaterial(), [])

  const handleSelect = useCallback(
    (id: string) => {
      const index = Number(id.slice(ID_PREFIX.length))
      if (Number.isInteger(index)) select(index)
    },
    [select],
  )
  const handleAuto = useCallback(() => backToAuto(), [backToAuto])

  useEffect(
    () => () => {
      circle.dispose()
      plane.dispose()
      material.dispose()
    },
    [circle, plane, material],
  )

  return (
    <>
      {ICONS.map((icon) => (
        <Interactable key={icon.id} id={icon.id} onInteract={handleSelect} interactionText={icon.name}>
          <mesh geometry={circle} material={material} position={icon.position} visible={false} />
        </Interactable>
      ))}
      <Interactable
        id={AUTO_ID}
        onInteract={handleAuto}
        interactionText="自動に戻す"
        enabled={state.mode === 'fixed'}
      >
        <mesh geometry={plane} material={material} position={BUTTON_POSITION} visible={false} />
      </Interactable>
    </>
  )
}
