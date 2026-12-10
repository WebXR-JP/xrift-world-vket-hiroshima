import type { Color } from 'three'
import { VENUE, polar } from '../../constants'
import type { MeshBuilder, Vec3 } from '../../utils/meshBuilder'
import type { SceneryBuilders } from './builders'
import { createRandom, lerp, smoothstep } from '../../utils/random'
import { SCENERY_COLORS as C } from './constants'

const DEG = Math.PI / 180

export type IslandSpec = { angle: number; distance: number; radius: number; height: number }

/** 遠くの島。瀬戸内の雰囲気を出すため、海側と左右に散らす */
export const ISLANDS: readonly IslandSpec[] = [
  { angle: -118, distance: 260, radius: 45, height: 22 },
  { angle: -98, distance: 430, radius: 70, height: 30 },
  { angle: 78, distance: 300, radius: 50, height: 20 },
  { angle: 102, distance: 210, radius: 32, height: 13 },
  { angle: 126, distance: 390, radius: 62, height: 26 },
  { angle: 152, distance: 540, radius: 85, height: 30 },
  { angle: 198, distance: 460, radius: 72, height: 25 },
  { angle: 228, distance: 300, radius: 40, height: 16 },
  { angle: 256, distance: 540, radius: 95, height: 34 },
  // 北の水平線（全景と固定カメラの奥に見える）
  { angle: 38, distance: 420, radius: 60, height: 20 },
  { angle: 55, distance: 300, radius: 34, height: 16 },
  { angle: 68, distance: 520, radius: 80, height: 26 },
  { angle: 24, distance: 600, radius: 90, height: 30 },
  { angle: -58, distance: 560, radius: 80, height: 28 },
  { angle: -30, distance: 640, radius: 110, height: 38 },
]

/** 地平線の山並み（空気遠近で青くかすませる） */
export const FAR_RANGES: readonly IslandSpec[] = [
  { angle: -70, distance: 660, radius: 150, height: 70 },
  { angle: 66, distance: 680, radius: 160, height: 62 },
  { angle: -148, distance: 700, radius: 170, height: 52 },
  { angle: 168, distance: 720, radius: 160, height: 44 },
]

/** 遠いものほど空の色へ寄せる（フォグの代わり。シーンのフォグはプラットフォーム側と取り合いになるため） */
export const hazeAmount = (distance: number): number => 0.2 + 0.65 * smoothstep(150, 760, distance)

const addIsland = (b: MeshBuilder, s: IslandSpec, seed: number, base: Color): void => {
  const rand = createRandom(seed)
  const [cx, , cz] = polar(s.distance, s.angle * DEG, 0)
  const segments = 14
  const sea = VENUE.seaLevel
  const rings: [number, number][] = [
    [1, sea - 2],
    [0.94, sea + 0.8],
    [0.7, s.height * 0.4],
    [0.38, s.height * 0.82],
  ]
  const haze = hazeAmount(s.distance)
  const green = base.clone().lerp(C.haze, haze)
  const beach = C.islandBeach.clone().lerp(C.haze, haze)
  const points: Vec3[][] = rings.map(([k, y], ring) =>
    Array.from({ length: segments }, (_, i) => {
      const a = (i / segments) * Math.PI * 2
      const jitter = ring === 0 ? 1 : lerp(0.8, 1.15, rand())
      const r = s.radius * k * jitter
      return [cx + Math.cos(a) * r, y + (ring > 1 ? lerp(-0.1, 0.1, rand()) * s.height : 0), cz + Math.sin(a) * r]
    }),
  )
  const top: Vec3 = [cx + lerp(-0.15, 0.15, rand()) * s.radius, s.height, cz]
  for (let ring = 0; ring < rings.length - 1; ring++) {
    const color = ring === 0 ? beach : green
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments
      const a = points[ring][i]
      const bb = points[ring][j]
      const c = points[ring + 1][j]
      const d = points[ring + 1][i]
      b.addTriangle(a, c, bb, color)
      b.addTriangle(a, d, c, color)
    }
  }
  const last = points[points.length - 1]
  for (let i = 0; i < segments; i++) b.addTriangle(last[i], top, last[(i + 1) % segments], green)
}

export const buildIslands = (k: SceneryBuilders): void => {
  const b = k.plain
  ISLANDS.forEach((s, i) => addIsland(b, s, 100 + i, C.islandGreen))
  FAR_RANGES.forEach((s, i) => addIsland(b, s, 200 + i, C.farMountain))
}
