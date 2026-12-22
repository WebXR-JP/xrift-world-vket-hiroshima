import RAPIER from '@dimforge/rapier3d-compat'
import { beforeAll, describe, expect, it } from 'vitest'
import { BOOTH_COUNTS, SIDE_PATH, SPAWN, VENUE, polar } from '../../../constants'
import { buildBoothFloorTrimesh, computeBoothColliderBoxes } from '../../Booths/colliders'
import { CAMERA_BOOTH, computeBoothLayout } from '../../Booths/layout'
import { qrStandColliderBox } from '../../Booths/qrStand'
import { sidePathPoint, tierLanding } from '../../Venue/sidePath'
import { boothCorners } from '../../Booths/shape'
import { tableArea } from '../../Booths/table'
import { PIER_DECK_BOX, buildVenueTrimesh, computeFenceBoxes } from '../utils'

/**
 * 当たり判定の上を歩けるかを、開発用プレイヤーと同じカプセル・同じ速度の付け方で確かめる
 * （@react-three/rapier が使う Rapier を直接動かす。60Hz で進める）
 */
const PLAYER = { halfHeight: 0.4, radius: 0.4, speed: 5 }
const FEET = PLAYER.halfHeight + PLAYER.radius

type V3 = [number, number, number]
let world: RAPIER.World
let body: RAPIER.RigidBody

const setup = () => {
  world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
  const { vertices, indices } = buildVenueTrimesh()
  world.createCollider(RAPIER.ColliderDesc.trimesh(vertices, indices).setFriction(0), fixed)
  const placements = [...computeBoothLayout(BOOTH_COUNTS), CAMERA_BOOTH]
  const floors = buildBoothFloorTrimesh(placements)
  world.createCollider(RAPIER.ColliderDesc.trimesh(floors.vertices, floors.indices).setFriction(0), fixed)
  const boxes = [
    ...computeFenceBoxes(),
    PIER_DECK_BOX,
    ...placements.flatMap(computeBoothColliderBoxes),
    qrStandColliderBox(),
  ]
  for (const b of boxes) {
    const half = b.rotationY / 2
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(...b.halfExtents)
        .setTranslation(...b.position)
        .setRotation({ x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) })
        .setFriction(0),
      fixed,
    )
  }
}

const spawnAt = (x: number, y: number, z: number) => {
  if (body) world.removeRigidBody(body)
  body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y + FEET + 0.3, z).lockRotations().setLinearDamping(0.2),
  )
  world.createCollider(RAPIER.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius).setFriction(0).setRestitution(0), body)
  for (let i = 0; i < 60; i++) world.step()
}

/** 足元の位置 */
const feet = (): V3 => {
  const t = body.translation()
  return [t.x, t.y - FEET, t.z]
}

/** 目標の xz へ歩く。着くか、2 秒止まったら終わる */
const walkTo = (x: number, z: number, maxSeconds = 20): V3 => {
  let stuck = 0
  let last = feet()
  for (let i = 0; i < maxSeconds * 60; i++) {
    const [px, , pz] = feet()
    const dx = x - px
    const dz = z - pz
    const d = Math.hypot(dx, dz)
    if (d < 0.25) break
    const v = body.linvel()
    body.setLinvel({ x: (dx / d) * PLAYER.speed, y: v.y, z: (dz / d) * PLAYER.speed }, true)
    world.step()
    if (i % 60 === 59) {
      const now = feet()
      stuck = Math.hypot(now[0] - last[0], now[2] - last[2]) < 0.05 ? stuck + 1 : 0
      last = now
      if (stuck >= 2) break
    }
  }
  body.setLinvel({ x: 0, y: body.linvel().y, z: 0 }, true)
  for (let i = 0; i < 30; i++) world.step()
  return feet()
}

const path = (r: number, s: number, side = 1) => {
  const [x, , z] = sidePathPoint(side, r, s, 0)
  return [x, z] as const
}

beforeAll(async () => {
  await RAPIER.init()
  setup()
})

describe('歩いて回れる（物理のシミュレーション）', () => {
  it('桟橋から広場、中央の階段で 3 段すべてへ上がれる', () => {
    spawnAt(...SPAWN.position)
    expect(feet()[1]).toBeCloseTo(VENUE.pier.deckY, 0)
    walkTo(-4.2, 6)
    walkTo(-4.2, -6)
    walkTo(0, -8)
    expect(walkTo(0, -15.5)[1]).toBeCloseTo(2, 0)
    expect(walkTo(0, -23)[1]).toBeCloseTo(5, 0)
    const top = walkTo(0, -31)
    expect(top[1]).toBeCloseTo(8, 0)
    // 奥の擁壁で止まる
    expect(walkTo(0, -40)[2]).toBeGreaterThan(-33.5)
  })

  for (const side of [1, -1]) {
    it(`${side > 0 ? '東' : '西'}の外側のスロープで 3 段すべてへ上がれる`, () => {
      spawnAt(...SPAWN.position)
      walkTo(0, 6)
      walkTo(...path(SIDE_PATH.start - 1.5, 1.75, side))
      const heights: number[] = []
      VENUE.tiers.forEach((_, i) => {
        const l = tierLanding(i)
        const mid = (l.r0 + Math.min(l.r1, VENUE.tiers[i].rOut)) / 2
        walkTo(...path(mid, 1.75, side))
        walkTo(...path(mid, -1.5, side))
        heights.push(feet()[1])
        walkTo(...path(mid, 1.75, side))
      })
      expect(heights[0]).toBeCloseTo(2, 0)
      expect(heights[1]).toBeCloseTo(5, 0)
      expect(heights[2]).toBeCloseTo(8, 0)
    })
  }

  it('外側の道の海側の柵で止まる', () => {
    spawnAt(...SPAWN.position)
    walkTo(0, 6)
    walkTo(...path(SIDE_PATH.start - 1.5, 1.75))
    const l = tierLanding(0)
    walkTo(...path((l.r0 + l.r1) / 2, 1.75))
    const p = walkTo(...path((l.r0 + l.r1) / 2, 9))
    expect(p[1]).toBeGreaterThan(1.5)
  })

  it('広場の海側の柵と桟橋の柵で止まる（海へ落ちない）', () => {
    spawnAt(...SPAWN.position)
    walkTo(0, 6)
    const [x, , z] = polar(16, (150 * Math.PI) / 180, 0)
    const edge = walkTo(x, z)
    expect(Math.hypot(edge[0], edge[2])).toBeLessThan(VENUE.plazaRadius)
    expect(edge[1]).toBeGreaterThan(-0.2)
    spawnAt(...SPAWN.position)
    expect(walkTo(0, 30)[2]).toBeLessThan(VENUE.pier.zEnd)
    expect(walkTo(8, 18)[0]).toBeLessThan(VENUE.pier.halfWidth)
  })

  it('ブースの机を越えられず、机の端から回って机と中央の壁のあいだへ入れる', () => {
    const z = CAMERA_BOOTH.position[2]
    const t = tableArea()
    const wallZ = z + boothCorners().backZ
    spawnAt(0, 0, 8)
    expect(walkTo(0, z - 3)[2]).toBeGreaterThan(z + t.z1)
    walkTo(t.x1 + 0.7, z + t.z1 + 0.5)
    walkTo(t.x1 + 0.45, z + t.z0 - 0.5)
    const behind = walkTo(0, z + t.z0 - 0.6)
    expect(behind[2]).toBeLessThan(z + t.z0)
    expect(Math.abs(behind[0])).toBeLessThan(0.4)
    // 中央の壁はすり抜けない
    expect(walkTo(0, z - 5)[2]).toBeGreaterThan(wallZ)
  })


  it('ブースの床に乗れる（広場の床から 12cm 上がって止まる）', () => {
    // 広場のブース（カメラゾーン）の正面、机より手前の床
    const z = CAMERA_BOOTH.position[2] + 0.9
    spawnAt(1, 0, 2.5)
    const p = walkTo(1, z)
    expect(p[1]).toBeCloseTo(0.12, 2)
    // 目標の手前 0.25m 以内で止まる（床の上に乗っている）
    expect(p[2]).toBeLessThan(z + 0.26)
  })

  it('段の前の手すりで止まる（段から飛び降りない）', () => {
    spawnAt(...SPAWN.position)
    walkTo(-4.2, 6)
    walkTo(-4.2, -6)
    walkTo(0, -8)
    walkTo(0, -15.6)
    const [x, , z] = polar(15.6, (40 * Math.PI) / 180, 0)
    walkTo(x, z)
    const p = walkTo(0, 0)
    expect(p[1]).toBeCloseTo(2, 0)
  })
})
