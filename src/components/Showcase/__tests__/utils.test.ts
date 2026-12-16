import { describe, expect, it } from 'vitest'
import { AUTO_INTERVAL_MS, HOLD_MS } from '../constants'
import {
  AUTO_STATE,
  type ShowcaseState,
  anyoneInZone,
  autoBoothIndex,
  boothLabel,
  fixedRemainingMs,
  formatRemaining,
  isInZone,
  isSelectable,
  normalizeState,
  resolveShownBooth,
  shouldReturnToAuto,
  statusRatio,
  statusText,
  toVenueLocal,
} from '../utils'

const fixed = (boothIndex: number, since: number): ShowcaseState => ({ mode: 'fixed', boothIndex, since })

describe('自動の番号', () => {
  it('10 秒ごとに 1 つ進み、ブースの数で一周する', () => {
    expect(autoBoothIndex(0, 32)).toBe(0)
    expect(autoBoothIndex(AUTO_INTERVAL_MS - 1, 32)).toBe(0)
    expect(autoBoothIndex(AUTO_INTERVAL_MS, 32)).toBe(1)
    expect(autoBoothIndex(AUTO_INTERVAL_MS * 33, 32)).toBe(1)
  })

  it('同じ時刻なら同じ番号（あとから入った人も同じ）', () => {
    const t = 1_765_000_123_456
    expect(autoBoothIndex(t, 32)).toBe(autoBoothIndex(t, 32))
    expect(autoBoothIndex(t, 32)).toBe(Math.floor(t / AUTO_INTERVAL_MS) % 32)
  })

  it('出展者の入っているブースだけを巡る（ブランクの番号にならない）', () => {
    const seen = new Set(Array.from({ length: 100 }, (_, i) => autoBoothIndex(AUTO_INTERVAL_MS * i, 12)))
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  })

  it('ブースが無いときは 0', () => {
    expect(autoBoothIndex(12345, 0)).toBe(0)
  })
})

describe('映す番号', () => {
  it('固定ならその番号、自動なら時刻から', () => {
    expect(resolveShownBooth(fixed(7, 0), AUTO_INTERVAL_MS * 3, 32)).toBe(7)
    expect(resolveShownBooth(AUTO_STATE, AUTO_INTERVAL_MS * 3, 32)).toBe(3)
  })

  it('届いた値が壊れていたら自動として扱う', () => {
    expect(normalizeState(null, 32)).toEqual(AUTO_STATE)
    expect(normalizeState({ mode: 'fixed', boothIndex: 40, since: 0 }, 32)).toEqual(AUTO_STATE)
    expect(normalizeState({ mode: 'fixed', boothIndex: 1.5, since: 0 }, 32)).toEqual(AUTO_STATE)
    expect(normalizeState({ mode: 'fixed', boothIndex: 3 }, 32)).toEqual(AUTO_STATE)
    expect(normalizeState({ mode: 'fixed', boothIndex: 3, since: 10 }, 32)).toEqual(fixed(3, 10))
  })
})

describe('選べる番号', () => {
  it('出展者の入っているブースだけ。ブランクは選べない', () => {
    expect(isSelectable(0, 12)).toBe(true)
    expect(isSelectable(11, 12)).toBe(true)
    expect(isSelectable(12, 12)).toBe(false)
    expect(isSelectable(-1, 12)).toBe(false)
    expect(isSelectable(Number.NaN, 12)).toBe(false)
  })

  it('出展者が減ったあとに残った、ブランクの番号の固定は自動として扱う', () => {
    expect(normalizeState(fixed(20, 10), 32)).toEqual(fixed(20, 10))
    expect(normalizeState(fixed(20, 10), 12)).toEqual(AUTO_STATE)
  })
})

describe('固定から自動へ戻る条件', () => {
  it('5 分たち、かつカメラゾーンに誰もいなければ戻す', () => {
    expect(shouldReturnToAuto(fixed(1, 0), HOLD_MS, false)).toBe(true)
  })

  it('5 分たっていなければ戻さない', () => {
    expect(shouldReturnToAuto(fixed(1, 0), HOLD_MS - 1, false)).toBe(false)
  })

  it('人がいるあいだは戻さない', () => {
    expect(shouldReturnToAuto(fixed(1, 0), HOLD_MS * 3, true)).toBe(false)
  })

  it('自動のときは何もしない', () => {
    expect(shouldReturnToAuto(AUTO_STATE, HOLD_MS * 3, false)).toBe(false)
  })

  it('残りは 0〜5 分に収める（選んだ人の時計が先へずれていても）', () => {
    expect(fixedRemainingMs(fixed(1, 1000), 1000)).toBe(HOLD_MS)
    expect(fixedRemainingMs(fixed(1, 5000), 1000)).toBe(HOLD_MS)
    expect(fixedRemainingMs(fixed(1, 0), HOLD_MS * 2)).toBe(0)
    expect(statusRatio(fixed(1, 0), HOLD_MS / 2)).toBeCloseTo(0.5)
  })
})

describe('カメラゾーン', () => {
  it('広場の中心から半径 5m の中', () => {
    expect(isInZone({ x: 3, y: 0, z: 3.9 })).toBe(true)
    expect(isInZone({ x: 3, y: 0, z: 4.1 })).toBe(false)
  })

  it('1 人でも中にいれば「いる」。位置が分からない人は数えない', () => {
    expect(anyoneInZone([{ x: 10, y: 0, z: 0 }, undefined, { x: 0, y: 2, z: -1 }])).toBe(true)
    expect(anyoneInZone([{ x: 10, y: 0, z: 0 }, undefined])).toBe(false)
    expect(anyoneInZone([])).toBe(false)
  })

  it('World の position・scale を外して判定する', () => {
    const p = toVenueLocal({ x: 104, y: 0, z: 2 }, [100, 0, 0], 2)
    expect(p.x).toBeCloseTo(2)
    expect(p.z).toBeCloseTo(1)
    expect(isInZone(p)).toBe(true)
  })
})

describe('案内板の文字', () => {
  it('残り時間は m:ss で、秒は切り上げ', () => {
    expect(formatRemaining(205_000)).toBe('3:25')
    expect(formatRemaining(204_001)).toBe('3:25')
    expect(formatRemaining(0)).toBe('0:00')
  })

  it('状態ごとの一文', () => {
    expect(statusText(AUTO_STATE, 0, false)).toBe('自動で巡回中')
    expect(statusText(fixed(1, 0), HOLD_MS - 205_000, false)).toBe('固定中・あと 3:25 で自動へ')
    expect(statusText(fixed(1, 0), HOLD_MS, true)).toBe('固定中・広場の人が離れたら自動へ')
  })

  it('段と位置', () => {
    expect(boothLabel({ tier: 0, slot: 2 })).toBe('1段目・西から3番目')
  })
})
