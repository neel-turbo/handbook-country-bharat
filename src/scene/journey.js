import gsap from 'gsap'
import * as THREE from 'three'
import { cosmos, veil, rig, flyTo, killFlight, setShift } from './rig'
import { SUN_FAR } from './BigBang'
import { live } from './Solar'
import { EARTH, PLANETS, angular, phase } from './planets'
import { centre, get, put, reducedMotion } from '../store'

const SUN = [0, 0, SUN_FAR]
// The camera follows behind and above the Sun. It starts close, then the Sun slowly pulls ahead into the screen.
const FAR = 128
const aside = (t = 2) => setShift(innerWidth > 900 ? -0.075 : 0, innerWidth > 900 ? 0 : 0.1, t)
const OVERVIEW = () => { const d = 90 * Math.max(1, Math.min(1.35, 1.15 * innerHeight / innerWidth)); return [0.12 * d, 0.62 * d, SUN_FAR + 0.775 * d] }
const SOLAR_LIMITS = () => ({ min: 13, max: 170, polar: [0.12, Math.PI * 0.86], pan: false, drift: FAR })
let intro, autoTimer, seq
/** False until the first journey starts, so a visitor who skips early is not pulled back into the intro. */
export const begun = { now: false }

export function playIntro() {
  stopAll()
  Object.assign(cosmos, { t: 0, gather: 0, stars: 0, sun: 0, spread: 0, speed: 1, orbits: 0, plasma: 0, outline: 0, spin: 1, wake: 0 })
  Object.assign(veil, { flash: 0, cloud: 0, fade: 1 }); live.t = 0
  setShift(0, 0, 0.01)
  rig.free = false; rig.follow = null; rig.fov = 50; rig.up.set(0, 1, 0)
  rig.pos.set(0, 0, 30); rig.tgt.set(0, 0, 0)
  put({ stage: 'bang', state: null, planet: null, autoEarth: true, caption: null })
  const say = (h, p) => () => put({ caption: { h, p } })
  intro = gsap.timeline()
    .to(veil, { fade: 0, duration: 1.4 }, 0)
    .call(say('Before time', 'Everything that will ever exist is packed into a single point.'), null, 0.3)
    .to(rig.pos, { z: 24, duration: 3, ease: 'power1.in' }, 0)
    // bang
    .to(veil, { flash: 1, duration: 0.14, ease: 'power4.in' }, 3)
    .to(veil, { flash: 0, duration: 2.4, ease: 'power2.out' }, 3.16)
    .to(cosmos, { t: 11, duration: 11, ease: 'none' }, 3.1)
    .to(cosmos, { plasma: 1, duration: 0.4 }, 3.1)
    .to(cosmos, { plasma: 0, duration: 5, ease: 'power1.in' }, 4.4)
    .to(rig.pos, { z: 34, duration: 7, ease: 'power2.out' }, 3.1)
    .call(say('13.8 billion years ago', 'Space itself begins to expand. Matter cools as it flies apart.'), null, 4.2)
    .to(cosmos, { stars: 1, duration: 5 }, 7.6)
    .call(say('The first stars', 'Gravity pulls gas into threads, then into galaxies.'), null, 7.8)
    .to(cosmos, { gather: 1, duration: 4, ease: 'power1.inOut' }, 8.6)
    .call(say('4.6 billion years ago', 'In one arm of the Milky Way, a cloud collapses and our Sun lights up.'), null, 10.8)
    .to(veil, { flash: 0.34, duration: 0.5, ease: 'power2.in' }, 11.6)
    .to(veil, { flash: 0, duration: 1.4 }, 12.1)
    // the Sun falls back along -Z and the planets open out around it
    .to(cosmos, { sun: 1, duration: 5.4, ease: 'power2.inOut' }, 12.6)
    .to(cosmos, { spread: 1, duration: 5.2, ease: 'power2.out' }, 13.6)
    .to(cosmos, { orbits: 1, duration: 2.5 }, 16)
    .to(cosmos, { wake: 1, duration: 4.5, ease: 'power1.inOut' }, 14.2)
    .call(say('Eight planets', 'Dust left over from the Sun settles into worlds. Its gravity holds them as it races on.'), null, 15)
    .call(() => aside(5), null, 13.6)
    .call(() => flyTo(OVERVIEW(), SUN, { duration: 5.2, limits: SOLAR_LIMITS() }), null, 13.6)
    .call(() => enterSolar(true), null, 18.9)
  if (reducedMotion) intro.timeScale(3)
  return intro
}

function enterSolar(auto) {
  if (live.tiltGroup && live.tiltGroup.quaternion.angleTo(AXIS) > 0.01) leanTo(AXIS, 1.5)
  Object.assign(cosmos, { t: 12, gather: 1, stars: 1, sun: 1, spread: 1, orbits: 1, plasma: 0, speed: 1, spin: 1 })
  gsap.to(cosmos, { wake: 1, duration: 2.5, overwrite: false })
  put({ stage: 'solar', caption: null, autoEarth: auto })
  clearTimeout(autoTimer)
  if (auto) autoTimer = setTimeout(() => get().stage === 'solar' && get().autoEarth && goEarth(), 11000)
}
/** Stops the automatic flight, for people who want to look around first. */
export function stay() { clearTimeout(autoTimer); put({ autoEarth: false }) }

export function pickPlanet(id) {
  if (get().stage !== 'solar') return
  if (id === 'earth') return goEarth()
  stay()
  const p = PLANETS.find((x) => x.id === id)
  cosmos.speed = 0.02; gsap.to(cosmos, { wake: 0.3, duration: 1.5 })
  const c = live.p[id], out = c.clone().sub(live.sun).normalize(), side = new THREE.Vector3(-out.z, 0.35, out.x).normalize()
  const from = c.clone().addScaledVector(side, p.r * 4.4).addScaledVector(out, -p.r * 2.6)
  put({ focus: id })
  flyTo(from.toArray(), c.toArray(), { duration: 2.8, limits: { ...SOLAR_LIMITS(), drift: 0, min: p.r * 1.8 } })
}
export function wholeSystem() {
  cosmos.speed = 1; gsap.to(cosmos, { wake: 1, duration: 2 })
  put({ focus: null }); aside()
  flyTo(OVERVIEW(), SUN, { duration: 2.6, limits: SOLAR_LIMITS() })
}

const lonlat = (lon, lat) => {
  const a = THREE.MathUtils.degToRad(lon), b = THREE.MathUtils.degToRad(lat)
  return new THREE.Vector3(Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a))
}
const indiaNormal = () => (live.earth.updateWorldMatrix(true, false), lonlat(80, 21)).applyMatrix3(new THREE.Matrix3().setFromMatrix4(live.earth.matrixWorld)).normalize()

/** How the globe has to stand, and how far to turn, so that India looks along `n`, upright and in the middle. */
const Y = new THREE.Vector3(0, 1, 0), LAT = THREE.MathUtils.degToRad(21), AXIS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), EARTH.tilt)
function facing(n) {
  const up = n.clone().cross(new THREE.Vector3().crossVectors(Y, n).normalize())
  const q = new THREE.Quaternion().setFromUnitVectors(Y, up.multiplyScalar(Math.cos(LAT)).addScaledVector(n, Math.sin(LAT)).normalize())
  const nl = n.clone().applyQuaternion(q.clone().invert())
  return { q, y: Math.atan2(-nl.z, nl.x) - THREE.MathUtils.degToRad(80) }
}
const lean = { k: 0 }
function leanTo(q, duration) {
  const from = live.tiltGroup.quaternion.clone(); lean.k = 0
  return gsap.to(lean, { k: 1, duration, ease: 'power2.inOut', overwrite: true, onUpdate: () => live.tiltGroup.quaternion.slerpQuaternions(from, q, lean.k) })
}

export function goEarth() {
  if (!live.tiltGroup) return setTimeout(goEarth, 200) // the globe is still loading
  stopAll(); aside(2.5) // beside its caption, not under it
  put({ stage: 'earth', planet: null, focus: null, caption: { h: 'Third from the Sun', p: 'One small wet planet, the only one we know with life.' } })
  gsap.to(cosmos, { spin: 0, duration: 0.5 }); gsap.to(cosmos, { wake: 0, duration: 1.4 })
  // Earth swings along its orbit to the far side of the Sun as seen from here. Its sunlit face then looks
  // straight at the camera, which flies directly toward it, whatever direction the visitor was looking from.
  cosmos.speed = 0
  const view = rig.pos.clone().sub(live.sun), a0 = phase.earth + live.t * angular(EARTH), off = view.length() < 36 ? 1.55 : 0.88
  const far = Math.atan2(view.z, -view.x), turn = (x) => Math.atan2(Math.sin(x), Math.cos(x)), da = [far - off, far + off].map((x) => turn(x - a0)).sort((x, y) => Math.abs(x) - Math.abs(y))[0]
  const c = live.sun.clone().add(new THREE.Vector3(Math.cos(a0 + da) * EARTH.o, 0, -Math.sin(a0 + da) * EARTH.o))
  gsap.to(phase, { earth: phase.earth + da, duration: 3.1, ease: 'power2.inOut' })
  const n = rig.pos.clone().sub(c).normalize(), flat = Math.hypot(n.x, n.z), lift = Math.max(-0.2, Math.min(0.5, Math.atan2(n.y, flat)))
  n.set((n.x / flat) * Math.cos(lift), Math.sin(lift), (n.z / flat) * Math.cos(lift))
  const s = live.earth
  gsap.to(live, { moon: live.moon + turn(Math.atan2(n.z, n.x) + 2.5 - live.moon), duration: 2.6, ease: 'power2.inOut' }) // keep the Moon out of the shot
  // turn the globe so that India faces the camera
  const f = facing(n); let goal = f.y
  while (goal < s.rotation.y) goal += Math.PI * 2
  leanTo(f.q, 4.2)
  const R = EARTH.r, d1 = c.clone().addScaledVector(n, R * 4.4)
  gsap.to(cosmos, { orbits: 0.15, duration: 2 })
  seq = gsap.timeline()
    .call(() => flyTo(d1.toArray(), c.toArray(), { duration: 4.2, free: false }), null, 0)
    .to(s.rotation, { y: goal, duration: 4.4, ease: 'power2.inOut' }, 0)
    .to(cosmos, { outline: 1, duration: 2.6, ease: 'power1.inOut' }, 4.4)
    .call(() => put({ caption: { h: 'Bharat', p: 'Mountains to the north, ocean on three sides, 1.4 billion people.' } }), null, 4.4)
    .call(() => {
      setShift(0, 0, 2.6)
      const m = indiaNormal()
      flyTo(c.clone().addScaledVector(m, R * 1.72).toArray(), c.clone().addScaledVector(m, R * 0.9).toArray(), { duration: 3.4, free: false, ease: 'power2.inOut' })
    }, null, 4.6)
    .call(() => {
      const m = indiaNormal()
      flyTo(c.clone().addScaledVector(m, R * 1.12).toArray(), c.clone().addScaledVector(m, R * 0.9).toArray(), { duration: 1.7, free: false, ease: 'power2.in' })
    }, null, 8.2)
    .to(veil, { cloud: 1, duration: 1.5, ease: 'power2.in' }, 8.4)
    .call(() => enterIndia(), null, 9.95)
}

const INDIA_VIEW = () => {
  // keep the whole country in frame, from Ladakh to Indira Point, on any screen shape
  const a = innerWidth / innerHeight, k = Math.max(1, 1.18 / a), t = [1.9, 0, a < 0.9 ? 4.6 : 3.4]
  return { p: [1.9, 41 * k, 3.4 + 36 * k], t }
}
const INDIA_LIMITS = () => { const v = INDIA_VIEW(), d = Math.hypot(v.p[1], v.p[2] - v.t[2]); return { min: 7.5, max: d * 1.22, polar: [0.02, 1.2], pan: true, azimuth: 0.95, map: true, home: v.t, box: [-13, 17, -15, 17] } }
/** The window changed shape: frame the country again. */
export function refitIndia() { const g = get(); if (g.stage !== 'india' || g.busy) return; const v = INDIA_VIEW(); flyTo(v.p, v.t, { duration: 0.5, limits: INDIA_LIMITS(), fov: 34 }) }

/** Waits for the map geometry if the network is slow, then clears the clouds. */
export function enterIndia() {
  stopAll()
  veil.cloud = 1; veil.fade = 0; veil.flash = 0
  put({ stage: 'india', caption: null, state: null, focus: null, planet: null })
  const go = () => {
    if (get().stage !== 'india') return gsap.to(veil, { cloud: 0, duration: 0.8 }) // a state was opened while the map was loading
    if (!get().mapReady) return setTimeout(go, 80)
    const v = INDIA_VIEW()
    rig.up.set(0, 1, 0); setShift(0, 0, 0.01)
    rig.pos.set(1.9, 84, 10); rig.tgt.set(1.9, 0, 2); rig.fov = 34
    gsap.to(veil, { cloud: 0, duration: 1.8, ease: 'power1.out', delay: 0.15 })
    flyTo(v.p, v.t, { duration: 3.2, ease: 'power3.out', limits: INDIA_LIMITS() })
  }
  go()
}

export function openState(id) {
  if (get().busy && get().stage !== 'india') return
  killFlight()
  put({ stage: 'state', state: id, hoverState: null, hoverDistrict: null, district: null, section: null, layer: 'terrain', hoverModel: null, ready: null })
  if (veil.cloud > 0.9) { rig.up.set(0, 1, 0); rig.pos.set(1.9, 84, 10); rig.tgt.set(1.9, 0, 2); rig.fov = 34 } // chosen from the list while the clouds were still closed
  const m = centre[id]
  if (m) flyTo([m[0] + 0.5, 21, 17 - m[1]], [m[0] + 0.5, 0, 0.5 - m[1]], { duration: 1.6, free: false, ease: 'power2.out' }) // the state's own map takes over as soon as it is built
}
export function closeState() {
  put({ stage: 'india', state: null, hoverDistrict: null, district: null, hoverModel: null, ready: null })
  const v = INDIA_VIEW()
  setShift(0, 0)
  flyTo(v.p, v.t, { duration: 2, limits: INDIA_LIMITS(), fov: 34 })
}

/** From the map back out to the planets. */
export function backToSolar() {
  stopAll()
  setShift(0, 0)
  put({ busy: true, hoverState: null })
  flyTo([1.9, 76, 10], [1.9, 0, 2], { duration: 1.1, ease: 'power2.in', free: false })
  seq = gsap.timeline()
    .to(veil, { cloud: 1, duration: 1, ease: 'power2.in' }, 0)
    .call(() => {
      Object.assign(cosmos, { t: 12, gather: 1, stars: 1, sun: 1, spread: 1, plasma: 0, outline: 1, speed: 0, spin: 0, orbits: 0.15, wake: 0 })
      put({ stage: 'earth', caption: null, state: null })
    }, null, 1.02)
    .call(() => {
      const c = live.p.earth.clone(), m = live.sun.clone().sub(c).setY(0).normalize().applyAxisAngle(Y, -0.6).setY(0.2).normalize() // India on the sunlit side, facing us
      if (live.earth) { const f = facing(m); live.tiltGroup.quaternion.copy(f.q); live.earth.rotation.y = f.y }
      rig.fov = 50; rig.pos.copy(c).addScaledVector(m, EARTH.r * 1.25); rig.tgt.copy(c)
      flyTo(c.clone().addScaledVector(m, EARTH.r * 3.6).toArray(), c.toArray(), { duration: 2.2, free: false, ease: 'power2.out' })
      gsap.to(veil, { cloud: 0, duration: 1.4 })
      gsap.to(cosmos, { outline: 0, duration: 1.6, delay: 0.8 })
    }, null, 1.2)
    .call(() => { if (live.earth) leanTo(AXIS, 3); aside(3); flyTo(OVERVIEW(), SUN, { duration: 3.4, limits: SOLAR_LIMITS() }); gsap.to(cosmos, { orbits: 1, speed: 1, spin: 1, wake: 1, duration: 2.5 }) }, null, 3.1)
    .call(() => enterSolar(false), null, 6.4)
}

export function skipToSolar() {
  stopAll()
  veil.flash = 0; veil.cloud = 0; veil.fade = 1
  Object.assign(cosmos, { outline: 0 })
  enterSolar(false)
  rig.up.set(0, 1, 0); rig.fov = 50; rig.pos.set(0, 110, 60); rig.tgt.set(...SUN)
  gsap.to(veil, { fade: 0, duration: 0.8 })
  aside(0.01); flyTo(OVERVIEW(), SUN, { duration: 2, limits: SOLAR_LIMITS() })
}
export function skipToIndia() {
  stopAll()
  Object.assign(cosmos, { t: 12, gather: 1, stars: 1, sun: 1, spread: 1, orbits: 1, plasma: 0, outline: 0, wake: 0 })
  veil.flash = 0
  seq = gsap.timeline().to(veil, { cloud: 1, duration: 0.6 }).call(enterIndia)
}

function stopAll() {
  begun.now = true
  intro?.kill(); seq?.kill(); clearTimeout(autoTimer); killFlight()
  gsap.killTweensOf(cosmos); gsap.killTweensOf(phase); gsap.killTweensOf(lean); gsap.killTweensOf(live); gsap.killTweensOf(veil); gsap.killTweensOf(rig.pos)
  rig.follow = null
}
