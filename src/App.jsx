import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import Experience from './scene/Experience'
import { backToSolar, closeState } from './scene/journey'
import { get, put, useStore } from './store'
import { SpaceHud, Title } from './ui/Space'
import Gate, { Opening } from './ui/Gate'

const indiaUi = () => import('./ui/India').then((m) => m.IndiaHud), stateUi = () => import('./ui/State').then((m) => m.StateHud), refsUi = () => import('./ui/References').then((m) => m.default)

/** Loads a part of the interface ahead of time. Once it is there it shows in the very frame it is asked for. */
function usePart(load, want) {
  const [Part, setPart] = useState(null)
  useEffect(() => {
    if (!want || Part) return
    let live = true
    const go = (tries) => load().then((c) => live && setPart(() => c)).catch(() => { if (live) { if (tries) setTimeout(() => live && go(tries - 1), 900); else put({ error: 'Part of the page did not load. Check your connection, then reload.' }) } })
    go(3)
    return () => { live = false }
  }, [load, want, Part])
  return Part
}

function webgl() {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

export default function App() {
  const stage = useStore((s) => s.stage), refs = useStore((s) => s.refsOpen), error = useStore((s) => s.error)
  const [ok] = useState(webgl), map = useStore((s) => s.mapReady)
  const IndiaHud = usePart(indiaUi, map || stage === 'earth' || stage === 'india'), StateHud = usePart(stateUi, map || stage === 'state'), References = usePart(refsUi, map || refs)
  useEffect(() => {
    const key = (e) => {
      if (e.key !== 'Escape') return
      const g = get()
      if (g.refsOpen) return put({ refsOpen: false })
      if (g.photos) return put({ photos: null })
      if (g.stage === 'state') return g.district != null ? put({ district: null }) : closeState()
      if (g.stage === 'india' && !g.busy) backToSolar()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  if (!ok) return <p className="nogl">This page draws in 3D and needs WebGL 2. Turn on hardware acceleration in your browser settings, or open it in a current version of Chrome, Edge, Firefox or Safari.</p>
  return (
    <MotionConfig reducedMotion="user">
      <Experience />
      <Title />
      {stage !== 'india' && stage !== 'state' && <SpaceHud />}
      {stage === 'india' && IndiaHud && <IndiaHud />}
      <AnimatePresence>{stage === 'state' && StateHud && <StateHud key="state" />}</AnimatePresence>
      <AnimatePresence>{refs && References && <References key="refs" />}</AnimatePresence>
      <Opening />
      <Gate />
      {error && <div className="toast" role="alert">{error}<button onClick={() => put({ error: null })}>Close</button></div>}
    </MotionConfig>
  )
}
