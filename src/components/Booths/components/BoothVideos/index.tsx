import { useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useMemo, useState } from 'react'
import { type Group, SRGBColorSpace, Vector3, VideoTexture } from 'three'
import type { BoothDress } from '../../dressing'
import type { BoothPlacement } from '../../layout'
import { boothVideoTargets } from '../../media'
import { containSize, screenPlacement } from '../../screen'
import { pickAudibleBooth } from '../../videoAudio'

const PLACEMENT = screenPlacement()
/** 動画の面を、黒い下地よりわずかに手前に置く */
const VIDEO_Z = 0.003

type ScreenState = { texture: VideoTexture; width: number; height: number }

type ScreenProps = {
  videoUrl: string
  /** ブースの並びの番号（音を出す 1 つを選ぶため） */
  boothIndex: number
  /** 再生中のブースの GainNode。音量は親の useFrame で毎フレーム直接書き換える */
  gains: Map<number, GainNode>
}

/**
 * 1 つのブースの右の翼に、黒い 16:9 の下地と、縦横比を保って収めた動画の面を重ねて再生する。
 * 動画の準備ができるまでは何も重ねない（パネルのポスターが見えている）。
 * 音は音声の出口（ワールド用の AudioContext）へ MediaElementSource → GainNode → destination でつなぐ。
 * 自動再生で音が止められたときは最初は無音で再生し、最初のユーザー操作で音を出す
 */
const VideoScreen = ({ videoUrl, boothIndex, gains }: ScreenProps) => {
  const invalidate = useThree((s) => s.invalidate)
  const [screen, setScreen] = useState<ScreenState | null>(null)

  useEffect(() => {
    let alive = true
    setScreen(null)
    const video = document.createElement('video')
    video.loop = true
    video.playsInline = true
    video.crossOrigin = 'anonymous'
    video.preload = 'auto'

    const texture = new VideoTexture(video)
    texture.colorSpace = SRGBColorSpace

    let context: AudioContext | null = null
    let source: MediaElementAudioSourceNode | null = null
    let gain: GainNode | null = null
    try {
      // XRift の差し替えにより、ワールド用の共有 context が返る。閉じない・止めない
      context = new AudioContext()
      source = context.createMediaElementSource(video)
      gain = context.createGain()
      gain.gain.value = 0
      source.connect(gain)
      gain.connect(context.destination)
    } catch {
      context = null
      source = null
      gain = null
    }

    let needsUnmute = false
    let gestureArmed = false
    const onGesture = () => {
      disarm()
      if (!alive) return
      if (needsUnmute) {
        video.muted = false
        needsUnmute = false
      }
      if (context?.state === 'suspended') void context.resume().catch(() => undefined)
    }
    const arm = () => {
      if (gestureArmed) return
      gestureArmed = true
      document.addEventListener('pointerdown', onGesture)
      document.addEventListener('keydown', onGesture)
    }
    const disarm = () => {
      if (!gestureArmed) return
      gestureArmed = false
      document.removeEventListener('pointerdown', onGesture)
      document.removeEventListener('keydown', onGesture)
    }

    let hasSize = false
    const updateSize = () => {
      if (!alive || hasSize || video.videoWidth <= 0 || video.videoHeight <= 0) return
      hasSize = true
      const size = containSize(video.videoWidth, video.videoHeight, PLACEMENT.width, PLACEMENT.height)
      setScreen({ texture, width: size.width, height: size.height })
    }

    const onPlaying = () => {
      if (alive && gain) gains.set(boothIndex, gain)
    }

    // 動画のコマが来るたびにテクスチャを更新する（VideoTexture も内部で rVFC を使う）
    let frameHandle = 0
    const onFrame = () => {
      if (!alive) return
      texture.needsUpdate = true
      invalidate()
      if ('requestVideoFrameCallback' in video) frameHandle = video.requestVideoFrameCallback(onFrame)
    }

    video.addEventListener('loadedmetadata', updateSize)
    video.addEventListener('playing', onPlaying)
    video.src = videoUrl
    if (video.readyState >= 1) updateSize()
    if ('requestVideoFrameCallback' in video) frameHandle = video.requestVideoFrameCallback(onFrame)

    // 再生を始める。音ありで自動再生できなければ無音で始め、最初のユーザー操作で音を出す
    if (context) {
      video.muted = false
      if (context.state === 'suspended') arm()
    } else {
      video.muted = true
    }
    const started = video.play()
    if (started) {
      started
        .then(() => {
          if (alive && context?.state === 'suspended') arm()
        })
        .catch(() => {
          if (!alive) return
          needsUnmute = true
          video.muted = true
          arm()
          void video.play().catch(() => undefined)
        })
    }

    return () => {
      alive = false
      disarm()
      video.removeEventListener('loadedmetadata', updateSize)
      video.removeEventListener('playing', onPlaying)
      if (frameHandle && 'cancelVideoFrameCallback' in video) video.cancelVideoFrameCallback(frameHandle)
      if (gain && gains.get(boothIndex) === gain) gains.delete(boothIndex)
      texture.dispose()
      video.pause()
      video.src = ''
      video.load()
      source?.disconnect()
      gain?.disconnect()
    }
  }, [videoUrl, boothIndex, gains, invalidate])

  if (!screen) return null
  return (
    <group position={PLACEMENT.position} rotation={[0, PLACEMENT.rotationY, 0]}>
      <mesh>
        <planeGeometry args={[PLACEMENT.width, PLACEMENT.height]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh position={[0, 0, VIDEO_Z]}>
        <planeGeometry args={[screen.width, screen.height]} />
        <meshBasicMaterial map={screen.texture} toneMapped={false} />
      </mesh>
    </group>
  )
}

type Props = {
  placements: readonly BoothPlacement[]
  dresses: readonly BoothDress[]
  /** 近い段のブースの番号と広場のブースの番号 */
  near: readonly number[]
  /** Booths の group（World の position・scale を外して、ブースの座標で距離を測るため） */
  group: RefObject<Group | null>
}

/**
 * 近いブースと広場のブースのうち、紹介動画がある出展者の右の翼で動画を再生する。
 * 音を出すのは再生中のブースのうち、いまのカメラの目にいちばん近い 1 つだけ。
 * 音量は React の state を更新せず、GainNode の gain.value を毎フレーム直接更新する
 */
export const BoothVideos = ({ placements, dresses, near, group }: Props) => {
  const targets = useMemo(() => boothVideoTargets(placements, dresses, near), [placements, dresses, near])
  const gains = useMemo(() => new Map<number, GainNode>(), [])
  const positions = useMemo(() => placements.map((p) => new Vector3(...p.position)), [placements])
  const eye = useMemo(() => new Vector3(), [])

  useFrame((state) => {
    if (gains.size === 0) return
    const root = group.current
    if (!root) return
    state.camera.getWorldPosition(eye)
    root.worldToLocal(eye)
    const entries = [...gains]
    const distances = entries.map(([index]) => {
      const p = positions[index]
      return p ? eye.distanceTo(p) : Number.POSITIVE_INFINITY
    })
    const audible = pickAudibleBooth(distances)
    entries.forEach(([, gain], i) => {
      gain.gain.value = audible && i === audible.index ? audible.volume : 0
    })
  })

  return (
    <>
      {targets.map(({ index, videoUrl, placement }) => (
        <group key={index} position={placement.position} rotation={[0, placement.rotationY, 0]}>
          <VideoScreen videoUrl={videoUrl} boothIndex={index} gains={gains} />
        </group>
      ))}
    </>
  )
}
