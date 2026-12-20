/**
 * アトラスの絵を貼るジオメトリ（壁の背景画像。布は cloth.ts）。UV は割り付けのセル (0,0) を指し、
 * インスタンスごとのずらしで出展者の絵へ切り替える（実際の絵への写し方は atlasUv.ts）。光の影響を受けないマテリアルで描くので、
 * 面の向きや接地の明暗は頂点カラーで付ける
 */
import { type BufferGeometry, Color } from 'three'
import { MeshBuilder, type Vec3 } from '../../utils/meshBuilder'
import { backdropFraction, backdropShade } from './backdrop'
import { ATLAS_REGIONS, type AtlasRegion, BOOTH } from './constants'
import { regionUv, regionUvs } from './geometry'
import { foldDistances, insetWallLine } from './shape'

export const gray = (k: number) => new Color(k, k, k)

/** 四隅（左下・右下・右上・左上）に、区画の UV と色を付けて張る */
export const quad = (b: MeshBuilder, pts: [Vec3, Vec3, Vec3, Vec3], region: AtlasRegion, color: Color | ((p: Vec3) => Color)) =>
  b.addQuad(pts[0], pts[1], pts[2], pts[3], color, regionUvs(region))

/** 背景画像を貼る面の、壁の表からの浮かせ */
const ART_INSET = BOOTH.thickness / 2 + 0.003
/** 明るさの段（床の上の面からの高さ）。足元の暗がりを頂点の間でなめらかにつなぐため */
const ROWS = [0, 0.12, 0.25, 0.5, BOOTH.height]
/** 折れ目の暗がりの幅 */
const FOLD_BAND = 0.25

/** 1 面の中の縦の区切り（広げた壁の上の距離）。折れ目の際に暗がりの段を入れる */
const facetColumns = (s0: number, s1: number): number[] => {
  const cols = [s0, s1]
  if (s1 - s0 > FOLD_BAND * 2) cols.splice(1, 0, s0 + FOLD_BAND, s1 - FOLD_BAND)
  else cols.splice(1, 0, (s0 + s1) / 2)
  return cols
}

/**
 * 壁 5 面に、背景画像 1 枚を続けて貼る。広げた長さで UV を割り付けるので、折れ目で絵が切れない。
 * 折れ目は隣の面と継ぎ目なく交わる点（留め継ぎ）にそろえる
 */
export const buildBackdropGeometry = (): BufferGeometry => {
  const b = new MeshBuilder()
  const line = insetWallLine(ART_INSET)
  const s = foldDistances()
  const region = ATLAS_REGIONS.backdrop
  const y0 = BOOTH.floorThickness
  for (let f = 0; f < line.length - 1; f++) {
    const [ax, az] = line[f]
    const [bx, bz] = line[f + 1]
    const len = Math.hypot(bx - ax, bz - az)
    const normal: Vec3 = [-(bz - az) / len, 0, (bx - ax) / len]
    const cols = facetColumns(s[f], s[f + 1])
    const base = b.vertexCount
    for (const y of ROWS) {
      for (const sc of cols) {
        const t = (sc - s[f]) / (s[f + 1] - s[f])
        const p: Vec3 = [ax + (bx - ax) * t, y0 + y, az + (bz - az) * t]
        const [fx, fy] = backdropFraction(sc, y)
        b.addVertex(p, normal, regionUv(region, fx, fy), gray(backdropShade(f, sc, y)))
      }
    }
    const row = cols.length
    for (let j = 0; j < ROWS.length - 1; j++) {
      for (let i = 0; i < row - 1; i++) {
        const a = base + j * row + i
        b.indices.push(a, a + 1, a + row + 1, a, a + row + 1, a + row)
      }
    }
  }
  return b.toGeometry()
}
