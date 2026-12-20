/**
 * 大きい絵にしたブースの、絵を貼る部品（背景画像・布）と、出展ブースなら紹介文の浮くパネルを 1 つにまとめたジオメトリ。
 * 1 ブースを 1 ドローコールで描くため。UV は大きい絵（左にセル、右に紹介文のパネルの絵を置いた 1 枚）を指すように写す。
 * 形はブランクかどうかだけで決まるので、その 2 通りを作って使い回す
 */
import { type BufferGeometry, Color, Matrix3, Matrix4, Vector3 } from 'three'
import { MeshBuilder, type Vec3 } from '../../utils/meshBuilder'
import { buildBackdropGeometry } from './artGeometry'
import { hdDescriptionUvs, toHdUv } from './atlasUv'
import { buildClothGeometry } from './cloth'
import { DESCRIPTION_BOARD } from './constants'
import { ART_PARTS, type BoothDress } from './dressing'

const p = new Vector3()
const n = new Vector3()
const c = new Color()
const white = new Color(1, 1, 1)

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

/** 左の脇に浮かべる紹介文のパネル（厚さのない平らな面 1 枚）。中心を軸に Y 回転して置く */
const appendDescriptionBoard = (b: MeshBuilder) => {
  const { width, height, centerY, x, z, rotationY } = DESCRIPTION_BOARD
  const hw = width / 2
  const hh = height / 2
  const matrix = new Matrix4().makeRotationY(rotationY).setPosition(x, centerY, z)
  const corner = (lx: number, ly: number): Vec3 => {
    p.set(lx, ly, 0).applyMatrix4(matrix)
    return [p.x, p.y, p.z]
  }
  b.addQuad(
    corner(-hw, -hh),
    corner(hw, -hh),
    corner(hw, hh),
    corner(-hw, hh),
    white,
    hdDescriptionUvs(),
  )
}

/** 部品の形（1 ブース分を作るあいだだけ使う） */
const partGeometries = () => ({
  backdrop: buildBackdropGeometry(),
  cloth: buildClothGeometry(),
})

/** ブランクかどうかの組の、まとめたジオメトリ（ブースのローカル）。ブランクブースには紹介文のパネルを入れない */
export const buildHdArtGeometry = (dress: Pick<BoothDress, 'blank'>): BufferGeometry => {
  const parts = partGeometries()
  const b = new MeshBuilder()
  const d: BoothDress = { cell: 0, ...dress }
  for (const key of Object.keys(parts) as (keyof typeof parts)[]) {
    for (const m of ART_PARTS[key](d)) if (m.determinant() !== 0) append(b, parts[key], m)
  }
  if (!dress.blank) appendDescriptionBoard(b)
  for (const g of Object.values(parts)) g.dispose()
  return b.toGeometry()
}

/** まとめたジオメトリを使い回すための鍵（ブランクかどうかの 1 ビット） */
export const hdArtKey = (dress: Pick<BoothDress, 'blank'>): string => (dress.blank ? 'blank' : 'exhibit')
