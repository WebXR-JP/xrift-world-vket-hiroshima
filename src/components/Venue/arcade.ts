import { polar } from '../../constants'
import { placeY } from '../../utils/meshBuilder'
import type { SceneryBuilders } from './builders'
import { SCENERY_COLORS as C } from './constants'
import { toWorld } from './frame'
import { hillHeight } from './terrain'

const DEG = Math.PI / 180

/** 段の奥の左の石垣とアーチ（見本 01 の左上） */
export const ARCADE = { r: 36.6, from: -76, to: -50, height: 5, depth: 0.9, arches: [-70, -58] }

export const buildArcade = (k: SceneryBuilders): void => {
  const segments = 12
  const base = (theta: number) => hillHeight(ARCADE.r, theta) - 1.2
  for (let i = 0; i < segments; i++) {
    const a0 = (ARCADE.from + ((ARCADE.to - ARCADE.from) * i) / segments) * DEG
    const a1 = (ARCADE.from + ((ARCADE.to - ARCADE.from) * (i + 1)) / segments) * DEG
    const top = Math.max(base(a0), base(a1)) + ARCADE.height
    const lo = Math.min(base(a0), base(a1)) - 2
    const f0 = polar(ARCADE.r, a0, 0)
    const f1 = polar(ARCADE.r, a1, 0)
    const k0 = polar(ARCADE.r + ARCADE.depth, a0, 0)
    const k1 = polar(ARCADE.r + ARCADE.depth, a1, 0)
    const u0 = a0 * ARCADE.r
    const u1 = a1 * ARCADE.r
    const shade = (p: [number, number, number]) => C.arcadeWall.clone().multiplyScalar(0.72 + 0.3 * Math.min(1, (p[1] - lo - 2) / 3))
    k.masonry.addQuad([f0[0], lo, f0[2]], [f1[0], lo, f1[2]], [f1[0], top, f1[2]], [f0[0], top, f0[2]], shade, [
      [u0, lo],
      [u1, lo],
      [u1, top],
      [u0, top],
    ])
    // 上の笠石（少し張り出した明るい石）
    const c0 = polar(ARCADE.r - 0.12, a0, 0)
    const c1 = polar(ARCADE.r - 0.12, a1, 0)
    k.masonry.addQuad([c0[0], top + 0.2, c0[2]], [c1[0], top + 0.2, c1[2]], [k1[0], top + 0.2, k1[2]], [k0[0], top + 0.2, k0[2]], C.wall)
    k.masonry.addQuad([c0[0], top, c0[2]], [c1[0], top, c1[2]], [c1[0], top + 0.2, c1[2]], [c0[0], top + 0.2, c0[2]], C.wall)
  }
  // アーチの開口（奥の暗がり。真っ黒にしない）と、縁の明るい石
  for (const center of ARCADE.arches) {
    const theta = center * DEG
    const y0 = base(theta)
    const at = toWorld(placeY(...polar(ARCADE.r - 0.03, theta, 0), -theta))
    const hw = 1.3
    const spring = y0 + 2.2
    const n = 10
    for (const [w, color, z] of [
      [hw + 0.22, C.wall, 0],
      [hw, C.arch, 0.01],
    ] as const) {
      k.plain.addQuad(at(-w, y0, z), at(w, y0, z), at(w, spring, z), at(-w, spring, z), color)
      for (let j = 0; j < n; j++) {
        const p0 = Math.PI * (j / n)
        const p1 = Math.PI * ((j + 1) / n)
        k.plain.addTriangle(at(0, spring, z), at(Math.cos(p0) * w, spring + Math.sin(p0) * w, z), at(Math.cos(p1) * w, spring + Math.sin(p1) * w, z), color)
      }
    }
  }
}
