import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { fetchAll, loadCountry, loadState, heightAt, uvOf, lcc, EXT } from '../lib/geo'
import { liftTexture, paintTexture, solidMaterial, depthMaterial, lineMaterial, seaMaterial, padUniform, level as levelled, DW } from './mapMaterial'
import { grain } from './grain'
import { warmUp } from './warm'
import { plinth, STAND } from './models/stand'
import { climate, bgTarget, SEA } from './climate'
import { shadow } from './World'
import { usePick } from './usePick'
import { modelGeometry } from './models'
import { toyMaterial } from './models/kit'
import { openState, refitIndia } from './journey'
import { setShift } from './rig'
import { asset, centre, get, put, reducedMotion, useStore } from '../store'
import { STATES } from '../data'
import { ERAS } from '../data/life'

export const BASE = 0.42, AMP = 1.55
const TEX = 40 / 1536
/** country data for other modules (labels, state list) */
export const country = { data: null, lift: null, pads: [], at: {} }

export function useMapTextures() {
  return useTexture([asset('tex/land.webp'), asset('tex/masks.webp'), asset('tex/height.png')], ([l, m, h]) => {
    l.colorSpace = THREE.SRGBColorSpace; l.anisotropy = 4; m.anisotropy = 1
    h.colorSpace = m.colorSpace = THREE.NoColorSpace
  })
}

export default function IndiaStage() {
  const [d, setD] = useState(null)
  useEffect(() => { loadCountry().then(setD).catch((e) => { console.error(e); put({ error: 'The map data did not load. Check your connection and reload the page.' }) }) }, [])
  return d ? <India d={d} /> : null
}

// one landmark per state, placed on the country map
const ICONS = ['up', 'rj', 'gj', 'pb', 'jk', 'la', 'uk', 'br', 'wb', 'as', 'ar', 'od', 'cg', 'mp', 'mh', 'tg', 'ka', 'kl', 'tn', 'ap']
const PICK = { rj: 2, gj: 0, uk: 0, wb: 1, ar: 1, od: 0, cg: 0, mp: 1, mh: 1, ka: 0, ap: 1, jk: 2 }

function India({ d }) {
  const gl = useThree((s) => s.gl), size = useThree((s) => s.size)
  const [land, mask, height] = useMapTextures()
  const root = useRef(), group = useRef()
  const stage = useStore((s) => s.stage)
  const { meta } = d

  const M = useMemo(() => {
    const data = liftTexture(d.n), paint = paintTexture(d.n)
    const U = {
      ...climate, uData: { value: data }, uPaint: { value: paint }, uLand: { value: land }, uMask: { value: mask }, uHeight: { value: height }, uGrain: { value: grain() }, uPads: padUniform(),
      uBase: { value: BASE }, uAmp: { value: AMP }, uH0: { value: 0 }, uOff: { value: 0 }, uGrad: { value: new THREE.Vector4((AMP / (2 * TEX)) * 0.8, 0, 0.06, 0) },
      uWall: { value: new THREE.Color('#6d4a34') }, uHot: { value: new THREE.Color('#ffc21a') }, uDetail: { value: 5 }, uPaintK: { value: 0 },
    }
    const solid = solidMaterial(U), sea = seaMaterial({ ...U, uAmp: { value: AMP } })
    return { U, data, paint, solid, sea, depth: depthMaterial(U), lines: lineMaterial(U, '#1b2a2c', 0.34), ribbon: lineMaterial(U, '#fff6e6', 0.62, { ribbon: true }) }
  }, [d, land, mask, height])

  // small landmarks that ride on top of their state, each on a stand and on level ground inside its own borders
  const toys = useMemo(() => {
    const parts = [], pads = [], at = {}, owner = (x, y) => { const i = d.pick(x, y); return i < 0 ? -1 : meta.states.findIndex((s) => i >= s.d[0] && i < s.d[1]) }
    for (const id of ICONS) {
      const si = meta.states.findIndex((x) => x.id === id), s = meta.states[si], m = STATES[id].m[PICK[id] ?? 0]
      let [x, y] = lcc(m[1], m[2]), k = id === 'up' ? 0.95 : 0.8
      const src = modelGeometry(m[0], m[5]), b = src.boundingBox, r0 = Math.hypot(b.max.x, b.max.z)
      // slide away from the border, then shrink a little if the state is narrow
      for (let t = 0; t < 70; t++) { let dx = 0, dy = 0, out = 0; for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.283, c = Math.cos(a), e = Math.sin(a); if (owner(x + c * r0 * k, y + e * r0 * k) !== si) { dx -= c; dy -= e; out++ } } if (!out) break; x += dx * 0.03; y += dy * 0.03; if (t > 22 && k > 0.5) k -= 0.008 }
      let z = 0; for (let j = 0; j < 13; j++) { const a = (j / 12) * 6.283, q = j === 12 ? 0 : r0 * k * 0.8; z += (heightAt(...uvOf(x + Math.cos(a) * q, y + Math.sin(a) * q)) * AMP) / 13 }
      pads.push([x, y, r0 * k + 0.05, z]); at[id] = [x, y, r0 * k]
      const g = mergeGeometries([src.clone(), plinth(b, STATES[id].pal)]); g.scale(k, k, k).rotateX(Math.PI / 2).translate(x, y, z + STAND * k)
      const n = g.attributes.position.count, i = new Uint16Array(n).fill(Math.max(s.d[0], d.pick(x, y)))
      g.setAttribute('aId', new THREE.BufferAttribute(i, 1)); parts.push(g)
    }
    M.U.uPads.value = padUniform(pads).value; country.pads = pads; country.at = at
    const g = mergeGeometries(parts); parts.forEach((p) => p.dispose())
    const mk = (m, key) => { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.(s, r); Object.assign(s.uniforms, { uData: M.U.uData })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aId; uniform sampler2D uData;').replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.z+=${BASE}+texelFetch(uData,ivec2(int(aId+.5)%${DW},int(aId+.5)/${DW}),0).r;`) }; m.customProgramCacheKey = () => key; return m }
    const mat = toyMaterial().clone(); mat.onBeforeCompile = toyMaterial().onBeforeCompile
    return { g, mat: mk(mat, 'toy-country'), depth: mk(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'toy-depth') }
  }, [d, M, meta])

  useEffect(() => {
    country.data = d; country.lift = M.data
    for (const s of meta.states) centre[s.id] = s.l
    // build every shader and send every texture while the intro is still playing, so the dive to India never stalls
    const box = (g, m, depth, cast) => { const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; if (depth) o.customDepthMaterial = depth; o.castShadow = !!cast; o.receiveShadow = true; return o }
    M.solid.userData.maps = { land, mask, height, g: grain() }
    if (toys) { toys.mat.envMap = toyMaterial().envMap }
    const lines = new THREE.LineSegments(d.lines, M.lines); lines.rotation.x = -Math.PI / 2
    const parts = [box(d.solid, M.solid, M.depth, true), box(new THREE.PlaneGeometry(4, 4), M.sea), box(d.ribbon, M.ribbon), lines]
    if (toys) parts.push(box(toys.g, toys.mat, toys.depth, true))
    let live = true
    warmUp(gl, parts).catch((e) => console.warn(e)).then(() => { shadow.dirty = 3; if (!live) return; put({ mapReady: true }); fetchAll([...ICONS, ...meta.states.map((s) => s.id).filter((x) => !ICONS.includes(x))]) })
    return () => { live = false }
  }, [d, M, gl]) // eslint-disable-line react-hooks/exhaustive-deps

  // --- paint: the reach of a historic power
  const era = useStore((s) => (s.theme === 'rule' ? s.era : null))
  useEffect(() => {
    const e = ERAS.find((x) => x.id === era); if (!e) return
    const a = M.paint.image.data, c = new THREE.Color(e.c)
    for (const s of meta.states) { const v = e.on.includes(s.id) ? 0.52 : e.near.includes(s.id) ? 0.25 : 0; for (let i = s.d[0]; i < s.d[1]; i++) a.set([c.r * 1.05, c.g * 1.05, c.b * 1.05, v], i * 4) }
    M.paint.needsUpdate = true
  }, [era, M, meta])

  // make room for the time strip
  const strip = useStore((s) => s.theme === 'rule')
  useEffect(() => { if (stage === 'india') setShift(0, strip ? 0.045 : 0, 0.7) }, [strip, stage])

  // --- lifting: ease every district toward its target
  const goal = useMemo(() => new Float32Array(d.n * 3), [d])
  const hoverState = useStore((s) => s.hoverState), hoverDistrict = useStore((s) => s.hoverDistrict), level = useStore((s) => s.level), sel = useStore((s) => s.state)
  useEffect(() => {
    goal.fill(0)
    const id = sel || hoverState, s = id && meta.states.find((x) => x.id === id)
    if (s) for (let i = s.d[0]; i < s.d[1]; i++) { goal[i * 3] = level === 'district' && !sel ? 0.16 : 0.95; goal[i * 3 + 1] = level === 'district' && !sel ? 0 : 0.85 }
    if (level === 'district' && hoverDistrict != null && !sel) { goal[hoverDistrict * 3] = 1.15; goal[hoverDistrict * 3 + 1] = 1 }
    if (sel) for (let i = 0; i < d.n; i++) if (i < s.d[0] || i >= s.d[1]) goal[i * 3 + 2] = 1
    const e = !sel && ERAS.find((x) => x.id === era)
    if (e) for (const q of meta.states) { const on = e.on.includes(q.id), near = e.near.includes(q.id); for (let i = q.d[0]; i < q.d[1]; i++) { goal[i * 3 + 2] = on ? 0 : near ? 0.1 : 0.62; if (on) goal[i * 3] = Math.max(goal[i * 3], 0.22) } }
  }, [goal, meta, d, hoverState, hoverDistrict, level, sel, era])

  const hot = useMemo(() => new THREE.Color('#ffc21a'), [])
  useEffect(() => { const s = STATES[sel || hoverState]; if (s) { const c = new THREE.Color(s.pal[2]), h = {}; c.getHSL(h); hot.set(h.s < 0.35 || h.l > 0.85 ? s.pal[0] : s.pal[2]) } }, [hot, hoverState, sel])

  // hovering is a strong hint: fetch that state and build its objects in idle time, so opening it is instant
  useEffect(() => {
    if (!hoverState || sel) return
    let live = true
    const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 30))
    const t = setTimeout(() => loadState(hoverState).then(() => {
      const q = STATES[hoverState].m.slice(), next = () => { const m = live && q.shift(); if (m) { modelGeometry(m[0], m[5]); idle(next) } }
      idle(next)
    }).catch(() => {}), 60)
    return () => { live = false; clearTimeout(t) }
  }, [hoverState, sel])

  // --- the country steps aside while a state is open
  const step = useRef({ v: 0 })
  // it waits for the state's own map, so the screen is never empty
  const ready = useStore((s) => !!s.state && s.ready === s.state)
  useEffect(() => {
    if (stage === 'state' && !ready) return
    gsap.killTweensOf(step.current)
    if (stage === 'state') gsap.to(step.current, { v: 1, duration: reducedMotion ? 0.01 : 1, ease: 'power2.in' })
    else { gsap.to(step.current, { v: 0, duration: reducedMotion ? 0.01 : 1.2, ease: 'power2.out', delay: 0.25 }); if (stage === 'india') bgTarget.set(SEA) }
  }, [stage, ready])

  useFrame((_, dt) => {
    const on = stage === 'india' || (stage === 'state' && step.current.v < 0.995)
    root.current.visible = on
    if (!on) return
    root.current.position.y = -step.current.v * 5
    if (toys) { const b = toyMaterial(); toys.mat.envMapIntensity = b.envMapIntensity; if (toys.mat.envMap !== b.envMap) { toys.mat.envMap = b.envMap; toys.mat.needsUpdate = true } }
    M.U.uHot.value.lerp(hot, Math.min(1, dt * 14)); M.U.uPaintK.value += ((era ? 1 : 0) - M.U.uPaintK.value) * Math.min(1, dt * 6)
    const a = M.data.image.data, k = reducedMotion ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 9)
    let moved = 0
    for (let i = 0; i < d.n; i++) for (let c = 0; c < 3; c++) { const q = i * 4 + c, e = goal[i * 3 + c] - a[q]; if (Math.abs(e) > 0.0012) { a[q] += e * k; moved = 1 } else if (e) { a[q] = goal[i * 3 + c]; moved = 1 } }
    if (moved) { M.data.needsUpdate = true; shadow.dirty = Math.max(shadow.dirty, 1) }
  })

  // the window was resized or the browser zoomed: frame the country again
  const shape = useRef(null)
  useEffect(() => { const a = [size.width, size.height], b = shape.current; shape.current = a; if (b && (Math.abs(a[0] - b[0]) > 8 || Math.abs(a[1] / b[1] - 1) > 0.16)) refitIndia() }, [size.width, size.height])

  const ground = useCallback((x, y) => levelled(x, y, heightAt(...uvOf(x, y)) * AMP, country.pads), [])
  const stateOf = useCallback((i) => meta.states.find((s) => i >= s.d[0] && i < s.d[1]), [meta])
  const near = useCallback((x, y) => { // tiny territories get a generous target
    let b = null, q = 0.3
    for (const s of meta.states) if (s.r < 0.35) { const g = Math.hypot(s.l[0] - x, s.l[1] - y); if (g < q || (s.id === 'ld' && x > s.b[0] - 0.3 && x < s.b[2] + 0.3 && y > s.b[1] - 0.3 && y < s.b[3] + 0.3) || (s.id === 'an' && x > s.b[0] - 0.3 && x < s.b[2] + 0.3 && y > s.b[1] && y < s.b[3])) { q = Math.min(q, g); b = s } }
    return b
  }, [meta])
  const onMove = useCallback(({ d: i, x, y }) => {
    let s = i >= 0 ? stateOf(i) : null
    const t = near(x, y); if (t && (!s || t.r < 0.12)) s = t
    const id = s?.id ?? null, di = i >= 0 ? i : s ? s.d[0] : null
    const g = get()
    if (g.hoverState !== id || g.hoverDistrict !== di) put({ hoverState: id, hoverDistrict: di })
    document.body.style.cursor = id ? 'pointer' : ''
  }, [stateOf, near])
  const onTap = useCallback(({ d: i, x, y }) => {
    let s = i >= 0 ? stateOf(i) : null
    const t = near(x, y); if (t && (!s || t.r < 0.12)) s = t
    if (s) { document.body.style.cursor = ''; openState(s.id) }
  }, [stateOf, near])
  usePick({ enabled: stage === 'india', group, pick: d.pick, ground, base: BASE, onMove, onTap })

  return (
    <group ref={root} visible={false}>
      <group ref={group} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh material={M.sea} receiveShadow position={[(EXT.x0 + EXT.x1) / 2, (EXT.y0 + EXT.y1) / 2, 0]} frustumCulled={false}><SeaPlane /></mesh>
        <mesh geometry={d.solid} material={M.solid} customDepthMaterial={M.depth} castShadow receiveShadow frustumCulled={false} />
        <lineSegments geometry={d.lines} material={M.lines} frustumCulled={false} renderOrder={3} />
        <mesh geometry={d.ribbon} material={M.ribbon} frustumCulled={false} renderOrder={4} />
        {toys && <mesh geometry={toys.g} material={toys.mat} customDepthMaterial={toys.depth} castShadow frustumCulled={false} />}
      </group>
    </group>
  )
}

/** Plane whose local coordinates match map coordinates after centring. */
function SeaPlane() {
  const g = useMemo(() => new THREE.PlaneGeometry(40, 40, 200, 200), [])
  return <primitive object={g} attach="geometry" />
}
