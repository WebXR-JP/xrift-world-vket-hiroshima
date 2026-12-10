import { useFrame } from '@react-three/fiber'
import { Container, Text } from '@react-three/uikit'
import { useDefaultFont } from '@xrift/world-components'
import { useRef, useState } from 'react'
import { exhibitorForBooth } from '../../../../exhibitors'
import { EXHIBIT_BOOTHS } from '../../../Booths/layout'
import { useShowcase } from '../../../Showcase'
import { boothLabel, statusText } from '../../../Showcase/utils'
import { BOARD, PANEL, PANEL_PARTS, mapPoint, mapRadii } from '../../layout'

const NAVY = '#2A2560'
const WHITE = '#FFFFFF'
const SUB = '#DEDBFF'
const DISABLED = '#8F8BC6'

const panelWidth = PANEL.right - PANEL.left
const [plazaU, plazaV] = mapPoint(0, 0)
const { button } = PANEL_PARTS

/** 板の文字（UIKit）。1 単位 = 1cm で、板の左上を原点に置く */
export const BoardTexts = () => {
  const fontFamilies = useDefaultFont(['ja'])
  const { state, shownBooth, zoneOccupied, now } = useShowcase()
  const [status, setStatus] = useState(() => statusText(state, now(), zoneOccupied))
  const statusRef = useRef(status)

  // 文字が替わるのは 1 秒に 1 回なので、替わったときだけ state を更新する
  useFrame(() => {
    const next = statusText(state, now(), zoneOccupied)
    if (next === statusRef.current) return
    statusRef.current = next
    setStatus(next)
  })

  if (!fontFamilies) return null
  const exhibitor = exhibitorForBooth(shownBooth)
  const fixed = state.mode === 'fixed'

  return (
    <Container
      pixelSize={0.01}
      width={BOARD.width}
      height={BOARD.height}
      fontFamilies={fontFamilies}
      positionType="relative"
    >
      <Text positionType="absolute" positionLeft={9} positionTop={6} fontFamily="ja" fontSize={9} color={WHITE}>
        ブース案内
      </Text>
      <Text positionType="absolute" positionLeft={9.5} positionTop={18.5} fontFamily="ja" fontSize={4.2} color={SUB}>
        アイコンを押すと、そのブースが広場に現れます
      </Text>
      <Text
        positionType="absolute"
        positionLeft={plazaU - 20}
        positionTop={plazaV + mapRadii().plaza * 0.3}
        width={40}
        textAlign="center"
        fontFamily="ja"
        fontSize={3.8}
        color={WHITE}
      >
        広場（ここ）
      </Text>
      <Text
        positionType="absolute"
        positionLeft={PANEL.left}
        positionTop={PANEL.top + 3}
        width={panelWidth}
        textAlign="center"
        fontFamily="ja"
        fontSize={4.2}
        color={SUB}
      >
        いま映しているブース
      </Text>
      <Text
        positionType="absolute"
        positionLeft={PANEL.left + 2}
        positionTop={66.5}
        width={panelWidth - 4}
        textAlign="center"
        fontFamily="ja"
        fontSize={5.8}
        color={WHITE}
      >
        {exhibitor.name}
      </Text>
      <Text
        positionType="absolute"
        positionLeft={PANEL.left}
        positionTop={77.5}
        width={panelWidth}
        textAlign="center"
        fontFamily="ja"
        fontSize={3.8}
        color={SUB}
      >
        {boothLabel(EXHIBIT_BOOTHS[shownBooth])}
      </Text>
      <Text
        positionType="absolute"
        positionLeft={PANEL.left}
        positionTop={92}
        width={panelWidth}
        textAlign="center"
        fontFamily="ja"
        fontSize={3.9}
        color={WHITE}
      >
        {status}
      </Text>
      <Text
        positionType="absolute"
        positionLeft={button.left}
        positionTop={button.top + button.height / 2 - 4}
        width={button.right - button.left}
        textAlign="center"
        fontFamily="ja"
        fontSize={6}
        color={fixed ? NAVY : DISABLED}
      >
        自動に戻す
      </Text>
    </Container>
  )
}
