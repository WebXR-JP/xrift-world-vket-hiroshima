import { useFrame } from '@react-three/fiber'
import { useInstanceState, useServerClock, useUsers } from '@xrift/world-components'
import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react'
import { EXHIBITORS } from '../../exhibitors'
import { EXHIBIT_BOOTHS } from '../Booths/layout'
import { SHOWCASE_STATE_ID, ZONE_CHECK_INTERVAL_MS } from './constants'
import { ShowcaseContext, type ShowcaseValue } from './context'
import { AUTO_STATE, type ShowcaseState, anyoneInZone, autoBoothIndex, isSelectable, normalizeState, shouldReturnToAuto, toVenueLocal } from './utils'

export { useShowcase } from './context'

/** 映せるブースの数。出展者は番号の小さいブースから入るので、これより後ろはブランクブース */
const COUNT = Math.min(EXHIBITORS.length, EXHIBIT_BOOTHS.length)

type Props = {
  /** World に渡した position・scale（アバターの位置を会場の座標へ戻すため） */
  origin: [number, number, number]
  scale: number
  children: ReactNode
}

/**
 * 広場のブースに映す番号を決めて配る。共有する状態は 1 つだけ（自動か、どのブースで固定か）で、
 * 自動の番号は送らずにサーバー時刻から計算する。自動へ戻す判定は各端末が行い、条件を満たしたら上書きする
 * （何人が同時に書いても結果は同じ）
 */
export const ShowcaseProvider = ({ origin, scale, children }: Props) => {
  const [raw, setState] = useInstanceState<ShowcaseState>(SHOWCASE_STATE_ID, AUTO_STATE)
  const state = useMemo(() => normalizeState(raw, COUNT), [raw])
  const { now } = useServerClock()
  const { remoteUsers, getMovement, getLocalMovement } = useUsers()

  const [autoIndex, setAutoIndex] = useState(() => autoBoothIndex(now(), COUNT))
  const [zoneOccupied, setZoneOccupied] = useState(false)
  const autoRef = useRef(autoIndex)
  const occupiedRef = useRef(false)
  const lastCheckRef = useRef(Number.NEGATIVE_INFINITY)
  const stateRef = useRef(state)
  stateRef.current = state

  // React の state は番号やゾーンの有無が変わったときだけ更新する
  useFrame(() => {
    const t = now()
    const index = autoBoothIndex(t, COUNT)
    if (index !== autoRef.current) {
      autoRef.current = index
      setAutoIndex(index)
    }
    // 時刻が巻き戻ったときも調べ直す
    if (t - lastCheckRef.current < ZONE_CHECK_INTERVAL_MS && t >= lastCheckRef.current) return
    lastCheckRef.current = t
    const positions = [getLocalMovement().position, ...remoteUsers.map((u) => getMovement(u.id)?.position)]
    const occupied = anyoneInZone(positions.map((p) => (p ? toVenueLocal(p, origin, scale) : undefined)))
    if (occupied !== occupiedRef.current) {
      occupiedRef.current = occupied
      setZoneOccupied(occupied)
    }
    if (shouldReturnToAuto(stateRef.current, t, occupied)) setState(AUTO_STATE)
  })

  const select = useCallback(
    (boothIndex: number) => {
      if (!isSelectable(boothIndex, COUNT)) return
      setState({ mode: 'fixed', boothIndex, since: now() })
    },
    [setState, now],
  )
  const backToAuto = useCallback(() => setState(AUTO_STATE), [setState])

  const shownBooth = state.mode === 'fixed' ? state.boothIndex : autoIndex
  const value = useMemo<ShowcaseValue>(
    () => ({ state, shownBooth, zoneOccupied, select, backToAuto, now }),
    [state, shownBooth, zoneOccupied, select, backToAuto, now],
  )
  return <ShowcaseContext.Provider value={value}>{children}</ShowcaseContext.Provider>
}
