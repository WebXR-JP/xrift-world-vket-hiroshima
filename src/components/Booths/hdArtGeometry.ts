/**
 * 大きい絵にしたブースの、絵を貼る部品 5 種（背景画像・布・本・小物・ポップ）を 1 つにまとめたジオメトリ。
 * 1 ブースを 1 ドローコールで描くため。UV は大きい絵（セルを左上に置いた 1 枚）を指すように写す。
 * 形は並べ方とブランクかどうかだけで決まるので、その組ごとに作って使い回す
 */
import { type BufferGeometry, Color, Matrix3, type Matrix4, Vector3 } from 'three'
import { MeshBuilder } from '../../utils/meshBuilder'
import { buildBackdropGeometry, buildBookGeometry, buildGoodsGeometry, buildPopGeometry } from './artGeometry'
import { toHdUv } from './atlasUv'
import { buildClothGeometry } from './cloth'
import { ART_PARTS, type BoothDress } from './dressing'

const p = new Vector3()
const n = new Vector3()
const c = new Color()

/** ジオメトリを行列で動かして足す。頂点カラーはそのまま、UV は大きい絵へ写す */
const append = (b: MeshBuilder, geometry: BufferGeometry, matrix: Matrix4) => {
  const pos = geometry.getAttribute('position')
  const nor = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  const color = geometry.getAttribute('color')
  const normalMatrix = new Matrix3().getNormalMatrix(matrix)
  const base = b.vertexCount
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(matrix)
    n.fromBufferAttribute(nor, i).applyMatrix3(normalMatrix).normalize()
    c.fromBufferAttribute(color, i)
    b.addVertex([p.x, p.y, p.z], [n.x, n.y, n.z], toHdUv(uv.getX(i), uv.getY(i)), c)
  }
  const index = geometry.getIndex()
  for (let i = 0; i < (index?.count ?? 0); i++) b.indices.push(base + (index?.getX(i) ?? 0))
}

/** 部品の形（1 ブース分を作るあいだだけ使う） */
const partGeometries = () => ({
  backdrop: buildBackdropGeometry(),
  cloth: buildClothGeometry(),
  books: buildBookGeometry(),
  goods: buildGoodsGeometry(),
  pop: buildPopGeometry(),
})

/** 並べ方とブランクかどうかの組の、まとめたジオメトリ（ブースのローカル）。ブランクブースの頒布物（大きさ 0）は入れない */
export const buildHdArtGeometry = (dress: Pick<BoothDress, 'pattern' | 'blank'>): BufferGeometry => {
  const parts = partGeometries()
  const b = new MeshBuilder()
  const d = { ...dress, cell: 0 }
  for (const key of Object.keys(parts) as (keyof typeof parts)[]) {
    for (const m of ART_PARTS[key](d)) if (m.determinant() !== 0) append(b, parts[key], m)
  }
  for (const g of Object.values(parts)) g.dispose()
  return b.toGeometry()
}

/** まとめたジオメトリを使い回すための鍵 */
export const hdArtKey = (dress: Pick<BoothDress, 'pattern' | 'blank'>): string => `${dress.pattern}-${dress.blank ? 'blank' : 'exhibit'}`
