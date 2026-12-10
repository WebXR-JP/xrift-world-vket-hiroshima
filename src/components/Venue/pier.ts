import { Color, CylinderGeometry, Matrix4, Vector3 } from 'three'
import { VENUE, polar } from '../../constants'
import { type MeshBuilder, type Vec3, placeY } from '../../utils/meshBuilder'
import type { SceneryBuilders } from './builders'
import { SCENERY_COLORS as C } from './constants'
import { buildHarbor } from './harbor'
import { PLAZA_POST_RADIUS, computePierPostZs, computePlazaPostAngles } from './fence'

const post = new CylinderGeometry(0.2, 0.23, 1, 8).toNonIndexed()
post.computeVertexNormals()

const ROPE_THICKNESS = 0.1

/** たるんだロープを細い箱の連なりで描く */
export const addRope = (b: MeshBuilder, from: Vec3, to: Vec3, sag: number, segments = 5): void => {
  const point = (t: number): Vector3 =>
    new Vector3(
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t),
      from[2] + (to[2] - from[2]) * t,
    )
  const up = new Vector3(0, 1, 0)
  for (let i = 0; i < segments; i++) {
    const a = point(i / segments)
    const c = point((i + 1) / segments)
    const dir = c.clone().sub(a)
    const length = dir.length()
    dir.normalize()
    const side = new Vector3().crossVectors(dir, up).normalize()
    const normal = new Vector3().crossVectors(side, dir)
    const m = new Matrix4().makeBasis(dir, normal, side).setPosition(a.add(c).multiplyScalar(0.5))
    b.addBox(m, [length + 0.02, ROPE_THICKNESS, ROPE_THICKNESS], C.rope)
  }
}

const white = new Color(1, 1, 1)

const buildDeck = (k: SceneryBuilders): void => {
  const { halfWidth, zStart, zEnd, deckY } = VENUE.pier
  const length = zEnd - zStart
  // 板の模様はテクスチャ（板は横向き）。床は 1 枚の厚い板にする
  k.wood.addBox(placeY(0, deckY - 0.08, zStart + length / 2), [halfWidth * 2, 0.16, length], white)
  for (const x of [-halfWidth + 0.4, 0, halfWidth - 0.4]) {
    k.wood.addBox(placeY(x, deckY - 0.36, zStart + length / 2), [0.3, 0.4, length], C.pierBeam)
  }
}

const buildPierPosts = (k: SceneryBuilders): void => {
  const { halfWidth, deckY } = VENUE.pier
  const zs = computePierPostZs()
  const top = deckY + 1.0
  const bottom = VENUE.foundationY
  const height = top - bottom
  for (const side of [-1, 1]) {
    const x = side * (halfWidth + 0.05)
    for (const z of zs) {
      const m = new Matrix4().makeScale(1, height, 1).setPosition(x, bottom + height / 2, z)
      k.plain.appendGeometry(post, m, (p) => C.pierPost.clone().multiplyScalar(p[1] < VENUE.seaLevel + 0.4 ? 0.55 : 1))
    }
    for (let i = 0; i < zs.length - 1; i++) {
      addRope(k.plain, [x, top - 0.3, zs[i]], [x, top - 0.3, zs[i + 1]], 0.18)
    }
  }
}

const buildPlazaRopes = (k: SceneryBuilders): void => {
  const y = 0.92
  for (const row of computePlazaPostAngles()) {
    for (let i = 0; i < row.length - 1; i++) {
      addRope(k.plain, polar(PLAZA_POST_RADIUS, row[i], y), polar(PLAZA_POST_RADIUS, row[i + 1], y), 0.22)
    }
  }
}

export const buildPier = (k: SceneryBuilders): void => {
  buildDeck(k)
  buildPierPosts(k)
  buildPlazaRopes(k)
  buildHarbor(k)
}
