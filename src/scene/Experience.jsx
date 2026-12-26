import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useStore as useRoot, useThree } from '@react-three/fiber'
import { OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Bloom, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import gsap from 'gsap'
import * as THREE from 'three'
import { rig } from './rig'
import { calm, glide, listen, onZoomGate } from './zoom'
import { project } from './labels'
import Veil from './Veil'
import { Matter, Singularity, Sky } from './BigBang'
import Solar from './Solar'
import Wake from './Wake'
import { backToSolar, begun, closeState, goEarth, openState, pickPlanet, playIntro, skipToIndia, skipToSolar } from './journey'
import { get, params, useStore, put } from '../store'

onZoomGate({ backToSolar, closeState, goEarth, openState })
const Maps = lazy(() => import('./Maps'))

function Rig() {
  const { camera, size } = useThree()
  const ctl = useRef(), seen = useRef(-1)
  const map = useStore((s) => s.stage === 'india' || s.stage === 'state')
  useEffect(listen, [])
  useFrame((_, dt) => {
    const c = ctl.current
    if (seen.current !== rig.version) {
      seen.current = rig.version
      const L = rig.limits; calm()
      if (L) { c.minDistance = L.min; c.maxDistance = L.max; [c.minPolarAngle, c.maxPolarAngle] = L.polar; c.enablePan = !!L.pan; c.minAzimuthAngle = L.azimuth ? -L.azimuth : -Infinity; c.maxAzimuthAngle = L.azimuth ?? Infinity }
      c.target.copy(rig.tgt); camera.position.copy(rig.pos)
    }
    c.enabled = rig.free
    if (rig.free) { glide(camera, c.target, size, Math.min(dt, 0.05)); c.update(); rig.pos.copy(camera.position); rig.tgt.copy(c.target) } else { camera.position.copy(rig.pos); camera.up.copy(rig.up); camera.lookAt(rig.tgt); c.target.copy(rig.tgt) }
    // a tight depth range on the maps keeps borders and bases from flickering
    const near = map ? 1 : 0.05, far = map ? 220 : 600
    if (camera.fov !== rig.fov || camera.near !== near) { camera.fov = rig.fov; camera.near = near; camera.far = far; camera.updateProjectionMatrix() }
    const { x, y } = rig.shift, w = size.width, h = size.height
    if (Math.abs(x) + Math.abs(y) > 0.0005) camera.setViewOffset(w, h, x * w, y * h, w, h)
    else if (camera.view?.enabled) camera.clearViewOffset()
    camera.updateMatrixWorld()
    project(camera, w, h)
  }, -0.5)
  return <OrbitControls ref={ctl} makeDefault onStart={() => { if (rig.limits) rig.limits.drift = 0 }} enableDamping dampingFactor={0.09} zoomSpeed={0.7} rotateSpeed={0.55} screenSpacePanning={false} mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }} />
}

function Space() {
  // kept in memory while the maps are open, so that flying back out is instant
  const map = useStore((s) => s.stage === 'india' || s.stage === 'state')
  return (
    <group visible={!map}>
      <Sky />
      <Singularity />
      <Matter />
      <Solar onPick={pickPlanet} />
      <Wake />
    </group>
  )
}

/** One invalid pixel must not spread over the screen: the glow reads it as black. */
function guard(bloom) {
  const m = bloom?.luminancePass?.fullscreenMaterial, was = 'texture2D(inputBuffer,vUv);'
  if (m && !m.userData.safe) { m.fragmentShader = m.fragmentShader.replace(was, `${was}if(!(texel.r+texel.g+texel.b<4096.))texel=vec4(0.);`); m.userData.safe = m.needsUpdate = true }
}

/**
 * Every quality level draws through the same pipeline. Switching the pipeline itself would rebuild
 * all shaders in the middle of a visit, which is the very stall the switch is meant to prevent.
 */
function Effects() {
  const map = useStore((s) => s.stage === 'india' || s.stage === 'state'), q = useStore((s) => s.quality)
  const glow = useRef(), frame = useRef()
  const lit = useCallback((b) => { glow.current = b; guard(b) }, [])
  useEffect(() => { // changed in place, since new props would rebuild the effect, and gradually, since a step shows as a blink in the clouds
    const g = glow.current, v = frame.current; if (!g || !v) return
    const a = { i: g.intensity, t: g.luminanceMaterial.threshold, d: v.darkness }
    const t = gsap.to(a, { i: map ? 0.18 : 0.7, t: map ? 0.92 : 0.7, d: map ? 0.42 : 0.5, duration: 1.2, ease: 'power1.inOut', onUpdate() { g.intensity = a.i; g.luminanceMaterial.threshold = a.t; v.darkness = a.d } })
    return () => t.kill()
  }, [map, q])
  if (q === 'low') return <EffectComposer key="low" multisampling={0} enableNormalPass={false}><ToneMapping mode={ToneMappingMode.ACES_FILMIC} /></EffectComposer>
  return (
    <EffectComposer key="full" multisampling={4} enableNormalPass={false}>
      <Bloom ref={lit} mipmapBlur intensity={0.7} luminanceThreshold={0.7} luminanceSmoothing={0.25} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette ref={frame} offset={0.28} darkness={0.5} />
    </EffectComposer>
  )
}

/** A canvas goes blank when its resolution changes. Draw again in the same moment, before the screen can show that. */
function Steady() {
  const root = useRoot()
  useEffect(() => root.subscribe((s, was) => {
    if (s.frameloop !== 'never' && (s.viewport.dpr !== was.viewport.dpr || s.size.width !== was.size.width || s.size.height !== was.size.height)) s.advance(performance.now())
  }), [root])
  return null
}

function Start() {
  useEffect(() => {
    const go = params.get('start')
    const t = setTimeout(() => !begun.now && (go === 'india' ? skipToIndia() : go === 'solar' ? skipToSolar() : playIntro()), 60)
    return () => clearTimeout(t)
  }, [])
  return null
}

export default function Experience() {
  const still = params.has('still') // tests step the clock by hand
  const q = useStore((s) => s.quality), [watch, setWatch] = useState(false)
  useEffect(() => { const t = setTimeout(() => setWatch(true), 6000); return () => clearTimeout(t) }, [])
  // slow device: first drop to one pixel per pixel, then switch off glow and smoothing. Camera flights are not judged,
  // nor the short rests between the legs of one (`rig.free` stays false until the camera has landed).
  const slower = () => { if (!get().busy && !document.hidden && (rig.free || get().stage === 'bang')) put({ quality: get().quality === 'high' ? 'mid' : 'low' }) }
  return (
    <Canvas className="stage" shadows="percentage" dpr={q === 'high' ? [1, 1.6] : 1} resize={{ scroll: false, debounce: { scroll: 0, resize: 140 } }} frameloop={still ? 'never' : 'always'}
      camera={{ fov: 50, near: 0.05, far: 600, position: [0, 0, 30] }}
      gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: still }}
      onCreated={(s) => { if (params.has('still') || params.has('debug')) window.__three = s }}>
      {watch && !still && !params.has('q') && <PerformanceMonitor bounds={() => [30, 57]} onDecline={slower} />}
      <Steady />
      <Rig />
      <Suspense fallback={null}>
        <Space />
        <Start />
      </Suspense>
      <Suspense fallback={null}>
        <Maps />
      </Suspense>
      <Veil />
      <Effects />
    </Canvas>
  )
}

// ?still or ?debug: handles for automated screenshots and profiling
if (params.has('still') || params.has('debug')) {
  Promise.all([import('gsap'), import('./rig'), import('./journey'), import('../store'), import('./Solar'), import('./climate')]).then(([g, r, j, s, l, c]) => { window.__dev = { gsap: g.default, ...r, ...j, ...s, live: l.live, climate: c.climate } })
}
