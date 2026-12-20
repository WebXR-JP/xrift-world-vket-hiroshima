/**
 * 見た目確認用の入口（開発専用）。preview.html から読む
 * 本番の remoteEntry には入らない（vite build の入口は index.html と federation の exposes だけ）
 *
 * ?view=overview | camera | booth | blank | board | tier で固定カメラを切り替える。?stats=0 で数値を消す
 * ?clock=<ms> でサーバー時刻を、?select=<番号> で広場のブースを固定する（preview/overrides.ts）
 */

import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { XRiftProvider } from '@xrift/world-components'
import { type CSSProperties, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { World } from './World'
import { EXHIBIT_BOOTHS } from './components/Booths/layout'
import { CameraAim } from './preview/CameraAim'
import { StatsProbe } from './preview/StatsProbe'
import { fixedClock, parseNonNegativeInt, parseSelect, selectedState } from './preview/overrides'
import { resolvePreviewView } from './preview/views'

const params = new URLSearchParams(window.location.search)
const view = resolvePreviewView(params.get('view'))
const showStats = params.get('stats') !== '0'
const clockMs = parseNonNegativeInt(params.get('clock'))
const select = parseSelect(params.get('select'), EXHIBIT_BOOTHS.length)
const serverClock = clockMs === null ? undefined : fixedClock(clockMs)
const instanceState = select === null ? undefined : selectedState(select, clockMs ?? Date.now())

const frameStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  margin: 'auto',
  width: `min(100vw, calc(100vh * ${view.aspect}))`,
  height: `min(100vh, calc(100vw / ${view.aspect}))`,
}

const statsStyle: CSSProperties = {
  position: 'absolute',
  left: 8,
  top: 8,
  margin: 0,
  padding: '6px 8px',
  font: '12px/1.4 ui-monospace, monospace',
  color: '#fff',
  background: 'rgba(0, 0, 0, 0.55)',
  pointerEvents: 'none',
}

const cameraConfig = { position: view.position, fov: view.fov, near: 0.1, far: 1000 }

const Preview = () => {
  const statsRef = useRef<HTMLPreElement>(null)
  return (
    <div style={frameStyle}>
      <Canvas camera={cameraConfig}>
        <CameraAim target={view.target} />
        <XRiftProvider
          baseUrl="/"
          serverClockImplementation={serverClock}
          instanceStateImplementation={instanceState}
        >
          <Physics>
            <World />
          </Physics>
        </XRiftProvider>
        {showStats && <StatsProbe outputRef={statsRef} />}
      </Canvas>
      {showStats && <pre ref={statsRef} style={statsStyle} data-testid="render-stats" />}
    </div>
  )
}

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element not found')
createRoot(rootElement).render(<Preview />)
