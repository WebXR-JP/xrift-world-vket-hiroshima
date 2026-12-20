import { useLoader } from '@react-three/fiber'
import { useXRift } from '@xrift/world-components'
import { useMemo } from 'react'
import { smallAtlasUvTransform } from '../components/Booths/atlasUv'
import { CAUSTICS, type TextureSpec } from '../constants'
import { LinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from 'three'

/** 焼き込みのライトマップ。色ではなく量なので色空間の変換をしない */
export const useLightmap = (): Texture => {
  const { baseUrl } = useXRift()
  const texture = useLoader(TextureLoader, `${baseUrl}lightmap.webp`)
  useMemo(() => {
    texture.colorSpace = NoColorSpace
    texture.magFilter = LinearFilter
    texture.needsUpdate = true
  }, [texture])
  return texture
}

/** 海のゆらぎの白黒の絵（量なので色空間の変換をしない） */
export const useCausticsTexture = (): Texture => {
  const { baseUrl } = useXRift()
  const texture = useLoader(TextureLoader, `${baseUrl}${CAUSTICS.file}`)
  useMemo(() => {
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    texture.colorSpace = NoColorSpace
    texture.anisotropy = 4
    texture.needsUpdate = true
  }, [texture])
  return texture
}

/** 繰り返して貼るテクスチャ。ジオメトリの UV は実寸（m）なので、1 枚の大きさで割る */
export const useTiledTexture = (spec: TextureSpec): Texture => {
  const { baseUrl } = useXRift()
  const texture = useLoader(TextureLoader, `${baseUrl}${spec.file}`)
  useMemo(() => {
    texture.repeat.set(1 / spec.size, 1 / spec.size)
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    texture.needsUpdate = true
  }, [texture, spec])
  return texture
}

/**
 * 全ブースの小さい絵（1024 × 1024）。セルの枠の中の絵へ写す repeat・offset をここで設定する
 * （絵のジオメトリの UV は 4096 の割り付けのセル 0 を指すため）。近いブースは大きい絵に差し替える（Booths/hdTextures.ts）
 */
export const useBoothAtlas = (): Texture => {
  const { baseUrl } = useXRift()
  const texture = useLoader(TextureLoader, `${baseUrl}booth-atlas.webp`)
  useMemo(() => {
    const { repeat, offset } = smallAtlasUvTransform()
    texture.repeat.set(...repeat)
    texture.offset.set(...offset)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    texture.needsUpdate = true
  }, [texture])
  return texture
}

/** 案内板と広場の QR の札が使う絵（出展名・QR・アイコン。Booths/boardAtlas.ts） */
export const useBoardAtlas = (): Texture => {
  const { baseUrl } = useXRift()
  const texture = useLoader(TextureLoader, `${baseUrl}board-atlas.webp`)
  useMemo(() => {
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    texture.needsUpdate = true
  }, [texture])
  return texture
}
