import { useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useRef } from 'react'

type Props = {
  outputRef: RefObject<HTMLPreElement | null>
}

/**
 * renderer.info を画面の隅の文字へ書き出す。React の state は使わず DOM を直接書き換える
 * useFrame は描画の前に呼ばれるので、読めるのは 1 つ前のフレームの値
 */
export const StatsProbe = ({ outputRef }: Props) => {
  const gl = useThree((s) => s.gl)
  const frame = useRef(0)
  useFrame(() => {
    frame.current += 1
    if (frame.current % 30 !== 0 || !outputRef.current) return
    const { render, memory } = gl.info
    outputRef.current.textContent = [
      `calls: ${render.calls}`,
      `triangles: ${render.triangles}`,
      `textures: ${memory.textures}`,
      `geometries: ${memory.geometries}`,
    ].join('\n')
  })
  return null
}
