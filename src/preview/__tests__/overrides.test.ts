import { describe, expect, it } from 'vitest'
import { SHOWCASE_STATE_ID } from '../../components/Showcase/constants'
import { fixedClock, parseNonNegativeInt, parseSelect, selectedState } from '../overrides'

describe('見た目確認ページの固定', () => {
  it('?clock は 0 以上の整数だけ', () => {
    expect(parseNonNegativeInt('1765000000000')).toBe(1765000000000)
    expect(parseNonNegativeInt('-1')).toBeNull()
    expect(parseNonNegativeInt('abc')).toBeNull()
    expect(parseNonNegativeInt(null)).toBeNull()
  })

  it('?select はブースの数の範囲だけ', () => {
    expect(parseSelect('5', 32)).toBe(5)
    expect(parseSelect('32', 32)).toBeNull()
  })

  it('固定した時計と状態', () => {
    expect(fixedClock(42).now()).toBe(42)
    expect(selectedState(3, 42).states.get(SHOWCASE_STATE_ID)).toEqual({ mode: 'fixed', boothIndex: 3, since: 42 })
  })
})
