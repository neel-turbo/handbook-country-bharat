import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { loadState } from '../lib/geo'
import { liftTexture, paintTexture, solidMaterial, depthMaterial, lineMaterial, padUniform, level, FALL } from './mapMaterial'
import { grain } from './grain'
import { prewarm } from './warm'
import { plinth, STAND } from './models/stand'
import { climate, bgTarget } from './climate'
import { shadow, precip } from './World'
import { usePick } from './usePick'
import { useMapTextures, BASE as CBASE } from './IndiaStage'
import { modelGeometry } from './models'
import { toyMaterial } from './models/kit'
import { flyTo, setShift } from './rig'
import { patternCanvas } from '../lib/pattern'
import { get, put, reducedMotion, useStore } from '../store'
import { STATES, LAYERS } from '../data'
import { LIFE } from '../data/life'

const BASE = 0.55
/** Chapters of the panel that bring out the second cast. */
const EMPTY = { spots: [], pads: [] }, LIFE_PADS = 12
const LIVING = new Set(['dance', 'martial', 'crops'])
/** The open state, for labels and the panel. */
export const open = { d: null, points: [], anchor: null }

/** Light to dark ramp built from the state's textile colours. */
function ramp(pal) {
  const lum = (x) => { const c = new THREE.Color(x); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b }
  const [a, b] = pal.filter((x) => lum(x) < 0.62).sort((x, y) => lum(y) - lum(x)).concat('#7a1f3d'), lo = new THREE.Color('#fff3d6')
  const mid = new THREE.Color(a), hi = new THREE.Color(b)
  if (lum(b) > 0.12) hi.multiplyScalar(0.45)
  return [lo, mid, hi]
}

function clothMaterial(S) {
  const t = new THREE.CanvasTexture(patternCanvas(S, 2)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(15, 15); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, transparent: true })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', 'vQ=position.xy; vec3 transformed=position; float w=smoothstep(6.,20.,length(position.xy)); transformed.z+=(sin(position.x*.55+position.y*.2)*.35+sin(position.y*.8-position.x*.3)*.22)*w;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;')
      .replace('#include <opaque_fragment>', 'outgoingLight*=.5; diffuseColor.a*=1.-smoothstep(7.,19.,length(vQ));\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => 'cloth'
  return m
}
// one cloth and one toy, so that the first state opens without a stall
let sample
prewarm(() => { sample = clothMaterial(STATES.rj); const toy = new THREE.Mesh(plinth(new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1)), STATES.rj.pal), toyMaterial()); toy.castShadow = toy.receiveShadow = true; const c = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), sample); c.receiveShadow = true; return [c, toy] })

export const panelWidth = () => (innerWidth > 900 ? Math.min(500, Math.max(400, innerWidth * 0.36)) : innerHeight <= 560 && innerWidth >= innerHeight * 1.25 ? innerWidth * 0.46 : 0) // the last case is a phone held sideways
/** Fits the open state, with room for its 3D objects, into the part of the screen the panel leaves free. */
export function frameState(d, duration = 1.9) {
  const pw = panelWidth(), tall = !pw, aspect = tall ? innerWidth / (innerHeight * 0.5) : (innerWidth - pw) / innerHeight
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0
  for (const { b } of d.meta.d) { x0 = Math.min(x0, b[0]); x1 = Math.max(x1, b[2]); y0 = Math.min(y0, b[1]); y1 = Math.max(y1, b[3]) }
  const half = 7.06 * (tall ? 0.5 : 1), k = Math.max(((x1 - x0) / 2 + 1.5) / (half * aspect * 0.94), ((y1 - y0) * 0.39 + 1.5) / (half * 0.94), 0.8) * (tall ? 1 : 1.05)
  const cx = (x0 + x1) / 2, cz = -(y0 + y1) / 2 + 0.2
  setShift(pw / 2 / innerWidth, tall ? 0.2 : -0.05, duration) // sits a little low, to leave the top to the controls
  flyTo([cx, 14.2 * k, cz + 11.6 * k], [cx, 0, cz], { duration, fov: 42, limits: { min: 4.5, max: 25 * k, polar: [0.05, 1.3], pan: true, map: true, home: [cx, 0, cz], box: [x0, x1, -y1, -y0] } })
}

export default function StateStage() {
  const id = useStore((s) => s.state)
  const [d, setD] = useState(null)
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    if (id) {
      let live = true
      setLeaving(false)
      const go = (tries) => loadState(id).then((x) => { if (live) setD(x) }).catch((e) => { if (!live) return; if (tries) return setTimeout(() => live && go(tries - 1), 700); console.error(e); put({ error: 'This state did not load. Check your connection, then try again.' }) })
      go(2)
      return () => { live = false }
    }
    setLeaving(true)
  }, [id])
  const done = useCallback(() => { if (!get().state) { setD(null); open.d = null } }, [])
  return d ? <Territory key={d.id} d={d} leaving={leaving || id !== d.id} onGone={done} /> : null
}

function Territory({ d, leaving, onGone }) {
  const [land, mask, height] = useMapTextures()
  const S = STATES[d.id], root = useRef(), map = useRef(), cloth = useRef()
  const [toysIn, setToysIn] = useState(false)
  const layer = useStore((s) => s.layer), hover = useStore((s) => s.hoverDistrict), sel = useStore((s) => s.district)

  // two casts share the stage: landmarks, and the dancers, fighters and harvest that belong to those chapters
  const [land1, setLand] = useState(EMPTY), [life, setLife] = useState(null)
  useEffect(() => { // the map comes first; its objects are modelled one by one while it is still growing
    let live = true
    const q = S.m.slice(), later = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 70 }) : setTimeout(f, 16))
    const next = () => { if (!live) return; const m = q.shift(); if (m) { modelGeometry(m[0], m[5]); later(next) } else setLand(arrange(d, S.m)) }
    later(next); return () => { live = false }
  }, [d, S])
  const wantLife = useStore((s) => LIVING.has(s.viewing)), [lively, setLively] = useState(false)
  useEffect(() => { const t = setTimeout(() => setLively(wantLife), 260); return () => clearTimeout(t) }, [wantLife]) // not while someone scrolls past
  useEffect(() => { // build the second cast in idle time
    if (!toysIn) return
    let live = true
    const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 250 }) : setTimeout(f, 30)), q = LIFE[d.id].m.slice()
    const next = () => { if (!live) return; const m = q.shift(); if (m) { modelGeometry(m[0], m[5]); idle(next) } else setLife(arrange(d, LIFE[d.id].m, 100)) }
    idle(next); return () => { live = false }
  }, [toysIn, d])
  const shown = lively && life ? life : land1, pads = shown.pads
  const M = useMemo(() => {
    const data = liftTexture(d.n), paint = paintTexture(d.n), px = (40 / 1536) * d.k
    const hot = new THREE.Color(S.pal[2])
    const U = {
      ...climate, uData: { value: data }, uPaint: { value: paint }, uLand: { value: land }, uMask: { value: mask }, uHeight: { value: height }, uGrain: { value: grain() }, uPads: padUniform(Array(LIFE_PADS + 4).fill([0, 0, -FALL, 0])),
      uBase: { value: BASE }, uAmp: { value: d.amp }, uH0: { value: d.lo }, uOff: { value: 0 }, uGrad: { value: new THREE.Vector4((d.amp / (2 * px)) * 0.8, 0, 0.1, 0) },
      uWall: { value: new THREE.Color(S.pal[0]).lerp(new THREE.Color('#7a5236'), 0.45) }, uHot: { value: hot }, uDetail: { value: 3.2 }, uPaintK: { value: 1 },
    }
    return { U, data, paint, solid: solidMaterial(U), depth: depthMaterial(U), lines: lineMaterial(U, '#fff8ea', 0.5), ribbon: lineMaterial(U, S.pal[2], 0.95, { ribbon: true }) }
  }, [d, land, mask, height, S])

  // the state stands on its own textile
  const clothMat = useMemo(() => clothMaterial(S), [S])
  useEffect(() => () => { clothMat.map.dispose(); clothMat.dispose(); M.data.dispose(); M.paint.dispose(); for (const k of ['solid', 'depth', 'lines', 'ribbon']) M[k].dispose() }, [clothMat, M])

  // --- enter: the state is plucked from the country map and grows to fill the table
  const tr = useRef({ v: 0 })
  useEffect(() => {
    if (leaving) return
    open.d = d; put({ ready: d.id })
    const c = new THREE.Color(S.pal[0]), hsl = {}; c.getHSL(hsl); bgTarget.setHSL(hsl.h, Math.min(hsl.s, 0.55), Math.min(hsl.l * 0.42, 0.16))
    const cl = S.cl; precip.mode = cl[1][0] < 4 ? 'snow' : 'rain'; precip.k = Math.min(1, 0.25 + cl[3][2] / 1500)
    frameState(d, 1.6)
    gsap.killTweensOf(tr.current)
    gsap.to(tr.current, { v: 1, duration: reducedMotion ? 0.01 : 1.45, ease: 'power3.inOut' })
    const t = setTimeout(() => setToysIn(true), reducedMotion ? 0 : 950)
    return () => clearTimeout(t)
  }, [d, S, leaving])
  useEffect(() => {
    if (!leaving) return
    setToysIn(false)
    gsap.killTweensOf(tr.current)
    gsap.to(tr.current, { v: 0, duration: reducedMotion ? 0.01 : 1.25, ease: 'power3.inOut', onComplete: onGone })
  }, [leaving, onGone])

  // the window was resized or the browser zoomed: fit the state into the new space
  const size = useThree((q) => q.size), shape = useRef(null)
  useEffect(() => { const a = [size.width, size.height], b = shape.current; shape.current = a; if (b && !leaving && (Math.abs(a[0] - b[0]) > 8 || Math.abs(a[1] / b[1] - 1) > 0.16)) frameState(d, 0.5) }, [size.width, size.height]) // eslint-disable-line react-hooks/exhaustive-deps

  // --- paint: subtle tint per district, or a data layer
  useEffect(() => {
    const a = M.paint.image.data, L = LAYERS.find((l) => l.id === layer), c = new THREE.Color(), [lo, mid, hi] = ramp(S.pal)
    const tint = [S.pal[2], S.pal[0], '#d9b679', '#7fa06a', '#8fb1b8', '#c98a6a'].map((x) => new THREE.Color(x))
    const vals = L.i == null ? [] : d.meta.d.filter((x) => x.c).map((x) => x.c[L.i]).sort((p, q) => p - q), mn = vals[0], mx = vals[vals.length - 1]
    d.meta.d.forEach((x, i) => {
      if (L.i == null) { c.copy(tint[(i * 5 + (i >> 2)) % tint.length]); a.set([c.r, c.g, c.b, Math.min(0.34, 0.12 + d.k * 0.02)], i * 4) } else if (!x.c) a.set([0.3, 0.3, 0.3, 0.9], i * 4)
      else { const t = vals.length > 1 ? vals.indexOf(x.c[L.i]) / (vals.length - 1) : 0.5; t < 0.5 ? c.lerpColors(lo, mid, t * 2) : c.lerpColors(mid, hi, t * 2 - 1); a.set([c.r, c.g, c.b, 0.95], i * 4) }
    })
    M.paint.needsUpdate = true
    put({ range: L.i == null || mn == null ? null : [mn, mx, `#${lo.getHexString()}`, `#${mid.getHexString()}`, `#${hi.getHexString()}`] })
  }, [layer, M, d, S])

  // ease each cast's level ground in and out
  const lay = (list, from) => list?.pads.forEach((p, i) => M.U.uPads.value[from + i]?.set(p[0], p[1], -FALL, p[3]))
  useEffect(() => lay(land1, 0), [land1, M]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => lay(life, LIFE_PADS), [life, M]) // eslint-disable-line react-hooks/exhaustive-deps
  const settle = (list, from, on, k) => { let moved = 0; list.forEach((p, i) => { const v = M.U.uPads.value[from + i]; if (!v) return; const e = (on ? p[2] : -FALL) - v.z; if (Math.abs(e) > 0.002) { v.z += e * k; moved = 1 } }); return moved }

  useFrame((_, dt) => {
    const kp = reducedMotion ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 7)
    if (settle(land1.pads, 0, shown === land1, kp) + (life ? settle(life.pads, LIFE_PADS, shown === life, kp) : 0)) shadow.dirty = Math.max(shadow.dirty, 1)
    const t = tr.current.v, k0 = 1 / d.k, k = k0 + (1 - k0) * t, g = root.current
    g.position.set(d.c[0] * (1 - t), (CBASE + 0.7) * (1 - t) * 1, -d.c[1] * (1 - t)); g.scale.setScalar(k)
    g.visible = t > 0.02
    cloth.current.material.opacity = THREE.MathUtils.smoothstep(t, 0.04, 0.5); cloth.current.visible = t > 0.04
    if (t > 0 && t < 1) shadow.dirty = 2
    const a = M.data.image.data, e = 1 - Math.exp(-Math.min(dt, 0.05) * 10); let moved = 0
    for (let i = 0; i < d.n; i++) {
      const h = i === hover, s = i === sel, G = [h ? 0.75 : s ? 0.5 : 0, h || s ? 1 : 0, sel != null && !s && !h ? 0.28 : 0]
      for (let c = 0; c < 3; c++) { const q = i * 4 + c, z = G[c] - a[q]; if (Math.abs(z) > 0.0012) { a[q] += z * (reducedMotion ? 1 : e); moved = 1 } else if (z) { a[q] = G[c]; moved = 1 } }
    }
    if (moved) { M.data.needsUpdate = true; shadow.dirty = Math.max(shadow.dirty, 1) }
  })

  const onMove = useCallback(({ d: i }, e) => {
    if (get().hoverModel != null) i = -1
    const v = i >= 0 ? i : null
    if (get().hoverDistrict !== v) put({ hoverDistrict: v })
    if (e) put({ pointer: [e.clientX, e.clientY] })
    if (get().hoverModel == null) document.body.style.cursor = v != null ? 'pointer' : ''
  }, [])
  const onTap = useCallback(({ d: i }) => { if (get().hoverModel != null) return; put({ district: i >= 0 ? i : null }) }, [])
  const ground = useCallback((x, y) => level(x, y, d.ground(x, y), pads), [d, pads])
  usePick({ enabled: !leaving, group: map, pick: d.pick, ground, base: BASE, onMove, onTap })

  return (
    <>
      <mesh ref={cloth} material={clothMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><planeGeometry args={[46, 46, 60, 60]} /></mesh>
      <group ref={root} visible={false}>
        <group ref={map} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh geometry={d.solid} material={M.solid} customDepthMaterial={M.depth} castShadow receiveShadow frustumCulled={false} />
          <lineSegments geometry={d.lines} material={M.lines} frustumCulled={false} renderOrder={3} />
          <mesh geometry={d.ribbon} material={M.ribbon} frustumCulled={false} renderOrder={4} />
        </group>
        <Toys d={d} spots={land1.spots} show={toysIn && land1 !== EMPTY && !leaving && shown === land1} data={M.data} />
        {life && <Toys d={d} spots={life.spots} show={!leaving && shown === life} data={M.data} />}
      </group>
    </>
  )
}

const ring = (r, n, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; fn(Math.cos(a) * r, Math.sin(a) * r) } }
/**
 * Places a state's 3D objects near their real location, apart from each other, and levels the
 * ground under each one. Also notes every district a stand touches, so that it rides on the highest.
 */
function arrange(d, list, base = 0) {
  const foot = (g) => Math.hypot(g.boundingBox.max.x, g.boundingBox.max.z) * 0.9 + 0.08
  // objects cover at most a third of the land, so narrow states such as Keralam stay visible
  const land = d.split ? 40 : d.meta.d.reduce((a, x) => a + (x.a || 0), 0) / 1e4 * d.k * d.k, need = list.reduce((a, m) => a + Math.PI * foot(modelGeometry(m[0], m[5] ?? {})) ** 2, 0)
  const crowd = Math.max(0.56, Math.min(list.length < 6 ? 1.28 : 1, Math.sqrt((0.33 * land) / need)))
  const out = list.map(([name, lon, lat, label, section, o = {}], i) => {
    const [x, y] = o.at ? o.at : d.place(lon, lat), g = modelGeometry(name, o), b = g.boundingBox, k = crowd
    return { i: base + i, n: i, name, label, section, g, b, k, x, y, x0: x, y0: y, r: foot(g) * k, h: b.max.y * k + STAND }
  })
  for (let it = 0; it < 160; it++) for (const a of out) {
    for (const b of out) if (a !== b) { const dx = a.x - b.x || 0.01, dy = a.y - b.y, q = Math.hypot(dx, dy) || 0.01, m = a.r + b.r + 0.1 - q; if (m > 0) { const f = (m / q) * 0.25; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f } }
    if (it % 4 === 0 && !d.split) { let dx = 0, dy = 0, off = 0; ring(a.r * 0.8, 8, (x, y) => { if (d.pick(a.x + x, a.y + y) < 0) { dx -= x; dy -= y; off++ } }); if (off && off < 8) { a.x += dx * 0.05; a.y += dy * 0.05 } } // lean toward the land
    if (it < 120) { a.x += (a.x0 - a.x) * 0.03; a.y += (a.y0 - a.y) * 0.03 }
  }
  const pads = []
  for (const a of out) {
    a.dist = d.pick(a.x, a.y)
    const on = new Set(a.dist >= 0 ? [a.dist] : []); let h = 0, n = 0, inside = 0
    const see = (x, y) => { const i = d.pick(a.x + x, a.y + y); n++; if (i >= 0) { on.add(i); h += d.ground(a.x + x, a.y + y); inside++ } }
    see(0, 0); ring(a.r * 0.5, 8, see); ring(a.r, 16, see)
    a.on = [...on]; a.land = inside > 0; a.g0 = inside ? h / inside : 0
    a.z = a.land ? BASE + a.g0 : 0
    if (a.land) pads.push([a.x, a.y, a.r + 0.04, a.g0])
  }
  return { spots: out, pads }
}

/** The 3D objects of a state. */
function Toys({ d, spots, show, data }) {
  useEffect(() => { if (show) { open.points = spots; put({ toys: `${d.id}${Date.now()}`, hoverModel: null }) } }, [spots, d, show])
  return spots.map((s) => <Toy key={s.i} s={s} show={show} data={data} pal={STATES[d.id].pal} />)
}

const none = () => null
function Toy({ s, show, data, pal }) {
  const ref = useRef(), turn = useRef(), st = useRef({ k: 0, b: 0 })
  const stand = useMemo(() => plinth(s.b, pal), [s, pal])
  useEffect(() => () => stand.dispose(), [stand])
  const hot = useStore((q) => q.hoverModel === s.i)
  const here = useStore((q) => q.section?.key === s.section || q.viewing === s.section)
  useEffect(() => {
    const t = gsap.to(st.current, { k: show ? 1 : 0, duration: reducedMotion ? 0.01 : show ? 0.6 : 0.3, ease: show ? 'power3.out' : 'power2.in', delay: show ? 0.12 + s.n * 0.05 : 0, onUpdate: () => { shadow.dirty = 2 } })
    return () => t.kill()
  }, [show, s.i])
  useEffect(() => { const t = gsap.to(st.current, { b: hot ? 1 : here ? 0.4 : 0, duration: 0.3, ease: 'power2.out', onUpdate: () => { shadow.dirty = 2 } }); return () => t.kill() }, [hot, here])
  useFrame((_, dt) => {
    const m = ref.current, { k, b } = st.current
    m.visible = k > 0.01; m.scale.setScalar(Math.max(0.001, k * s.k * (1 + b * 0.1)))
    // stand on the highest of the districts under the base, so that no district rises through it
    let L = 0; for (const i of s.on) L = Math.max(L, data.image.data[i * 4])
    s.lift = L; m.position.y = s.z + L + STAND * s.k * k
    const r = turn.current
    if (hot && !reducedMotion) { r.rotation.y += dt * 0.9; shadow.dirty = 1 } else if (r.rotation.y) { const q = ((r.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI; r.rotation.y = Math.abs(q) < 0.01 ? 0 : q * 0.9; shadow.dirty = 1 }
  })
  // the pointer meets a plain, unmoving cylinder: cheap to test, and nothing jitters when a district rises
  return (
    <group position={[s.x, 0, -s.y]}>
      <group ref={ref} visible={false}>
        <mesh geometry={stand} material={toyMaterial()} castShadow receiveShadow raycast={none} />
        <mesh ref={turn} geometry={s.g} material={toyMaterial()} castShadow receiveShadow raycast={none} />
      </group>
      {show && <mesh visible={false} position={[0, s.z + s.h / 2, 0]}
        onPointerOver={(e) => { e.stopPropagation(); put({ hoverModel: s.i, hoverDistrict: null }); document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { if (get().hoverModel === s.i) put({ hoverModel: null }); document.body.style.cursor = '' }}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 8) put({ district: null, section: { key: s.section, n: Date.now() } }) }}>
        <cylinderGeometry args={[s.r * 0.72, s.r * 0.82, s.h, 10]} />
      </mesh>}
    </group>
  )
}
