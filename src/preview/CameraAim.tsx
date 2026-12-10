import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'

type Props = {
  target: [number, number, number]
}

/** 固定カメラを注視点へ向ける */
export const CameraAim = ({ target }: Props) => {
  const camera = useThree((s) => s.camera)
  useLayoutEffect(() => {
    camera.lookAt(...target)
    camera.updateMatrixWorld()
  }, [camera, target])
  return null
}
