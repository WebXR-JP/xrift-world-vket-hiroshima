import type { Color } from 'three'
import type { ColorFn } from '../../utils/meshBuilder'
import { hash3 } from '../../utils/random'

/** 頂点ごとにわずかに明るさを散らし、のっぺりさせない */
export const mottledColor =
  (base: Color, amount = 0.04): ColorFn =>
  (p) =>
    base.clone().multiplyScalar((1 - amount + hash3(p[0], p[1], p[2]) * amount * 2) * broadVariation(p))

/** 数 m〜十数 m の大きなむら。大きな壁で素材の繰り返しの周期が目立たないようにする */
export const broadVariation = (p: [number, number, number]): number =>
  0.955 + 0.045 * Math.sin(p[0] * 0.21 + Math.sin(p[2] * 0.13) * 1.7) * Math.sin(p[2] * 0.17 + p[1] * 0.3 + 0.8)
