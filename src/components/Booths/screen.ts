/**
 * 右の翼の紹介動画の画面の位置・向きと、動画を収める大きさ。
 * 入稿システム（xrift-vket-hiroshima-entry）の Booth3D/utils.ts の screenPlacement・containSize と同じ式
 */
import { BOOTH, SCREEN } from './constants'
import { boothWalls, wallFrame } from './shape'

/** 画面を壁の表（背景の絵）から浮かせる距離（m） */
export const SCREEN_FLOAT = 0.012

export type ScreenPlacement = {
  /** 画面の中心（ブースのローカル。y は床の下の面から） */
  position: [number, number, number]
  /** 壁に沿った向き（Y 回転。ローカルの +Z がブースの内側・正面） */
  rotationY: number
  width: number
  height: number
  bezel: number
}

/** 右の翼（正面から見て右）の中央に付ける、紹介動画の画面の位置と向き */
export const screenPlacement = (): ScreenPlacement => {
  const wing = boothWalls()[4]
  const { center, rotationY } = wallFrame(wing)
  const dx = wing.b[0] - wing.a[0]
  const dz = wing.b[1] - wing.a[1]
  const len = Math.hypot(dx, dz)
  // 壁の表（ブースの内側）を向く単位ベクトル。右の翼では左奥（-x, +z）を向く
  const nx = -dz / len
  const nz = dx / len
  const offset = BOOTH.thickness / 2 + SCREEN_FLOAT
  return {
    position: [center[0] + nx * offset, SCREEN.centerY, center[1] + nz * offset],
    rotationY,
    width: SCREEN.width,
    height: SCREEN.height,
    bezel: SCREEN.bezel,
  }
}

/** 動画の縦横比を保って、画面（16:9）の中に収める大きさ（contain） */
export const containSize = (
  width: number,
  height: number,
  boxW: number,
  boxH: number,
): { width: number; height: number } => {
  if (!(width > 0 && height > 0)) return { width: boxW, height: boxH }
  const scale = Math.min(boxW / width, boxH / height)
  return { width: width * scale, height: height * scale }
}
