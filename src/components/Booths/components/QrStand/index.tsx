import { Container, Text } from '@react-three/uikit'
import { useDefaultFont } from '@xrift/world-components'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import { type BufferAttribute, type Material, MeshBasicMaterial, PlaneGeometry } from 'three'
import { exhibitorIndexForBooth } from '../../../../exhibitors'
import { useBoardAtlas } from '../../../../hooks/useBakedTextures'
import { useShowcase } from '../../../Showcase'
import { boothLinkTarget } from '../../link'
import { QR_STAND, qrCardCenter, qrCardUvs, qrStandCenterY, qrStandPlacement, qrTextBand } from '../../qrStand'
import { buildQrStandGeometry } from '../../qrStandGeometry'

type Props = {
  /** ブースの構造と同じ、焼き込みの光を受けるマテリアル */
  material: Material
}

const PLACEMENT = qrStandPlacement()
const ROTATION: [number, number, number] = [0, PLACEMENT.rotationY, 0]
const FACE_Z = QR_STAND.thickness / 2 + 0.003
const CARD_POSITION: [number, number, number] = [...qrCardCenter(), FACE_Z]
const TEXT_BAND = qrTextBand()
const TEXT_POSITION: [number, number, number] = [0, TEXT_BAND.y, FACE_Z]
const LINES = ['スマホで読み取って、', '出展者のページへ']
/** UIKit の 1 単位 = 1cm */
const CM = 100

/**
 * 広場のブースの横の、映している出展者のページの QR。出展者が替わったら UV を差し替える。
 * QR の絵は案内板の絵（board-atlas.webp）に入れてあり（取り込みで描く）、案内板とテクスチャを共有する。URL の無い出展者では出さない
 */
export const QrStand = ({ material }: Props) => {
  const fontFamilies = useDefaultFont(['ja'])
  const { shownBooth } = useShowcase()
  const atlas = useBoardAtlas()
  const body = useMemo(buildQrStandGeometry, [])
  const card = useMemo(() => new PlaneGeometry(QR_STAND.card, QR_STAND.card), [])
  const cardMaterial = useMemo(() => new MeshBasicMaterial({ map: atlas }), [atlas])
  const visible = boothLinkTarget(shownBooth) !== null

  useLayoutEffect(() => {
    const index = exhibitorIndexForBooth(shownBooth)
    if (index === null) return
    const [bottomLeft, bottomRight, topRight, topLeft] = qrCardUvs(index)
    const uv = card.getAttribute('uv') as BufferAttribute
    // PlaneGeometry の頂点は、左上・右上・左下・右下の順
    ;[topLeft, topRight, bottomLeft, bottomRight].forEach(([u, v], i) => uv.setXY(i, u, v))
    uv.needsUpdate = true
  }, [card, shownBooth])

  useEffect(
    () => () => {
      body.dispose()
      card.dispose()
      cardMaterial.dispose()
    },
    [body, card, cardMaterial],
  )

  return (
    <group visible={visible}>
      <mesh geometry={body} material={material} />
      <group position={PLACEMENT.position} rotation={ROTATION}>
        <group position-y={qrStandCenterY()}>
          <mesh geometry={card} material={cardMaterial} position={CARD_POSITION} />
          {fontFamilies && (
            <group position={TEXT_POSITION}>
              <Container
                pixelSize={1 / CM}
                width={(QR_STAND.width - QR_STAND.rim * 2) * CM}
                height={TEXT_BAND.height * CM}
                fontFamilies={fontFamilies}
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
              >
                {LINES.map((line) => (
                  <Text key={line} fontFamily="ja" fontSize={QR_STAND.fontSize * CM} color="#FFFFFF">
                    {line}
                  </Text>
                ))}
              </Container>
            </group>
          )}
        </group>
      </group>
    </group>
  )
}
