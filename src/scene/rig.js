import * as THREE from 'three'
import gsap from 'gsap'
import { put, reducedMotion } from '../store'

/**
 * One camera for the whole journey. Flights tween `pos` and `tgt`;
 * between flights the orbit controls own the camera.
 */
export const rig = {
  pos: new THREE.Vector3(0, 0, 30),
  tgt: new THREE.Vector3(0, 0, 0),
  up: new THREE.Vector3(0, 1, 0),
  fov: 50,
  shift: { x: 0, y: 0 }, // screen offset (fraction) that makes room for the panel
  free: false, // true while the user may orbit
  limits: null, // { min, max, polar:[a,b], pan, map, home, box }
  version: 0,
  follow: null, // function that writes pos/tgt every frame
}

let tween
export function flyTo(pos, tgt, { duration = 2.4, ease = 'power3.inOut', limits = null, free = true, fov, onDone } = {}) {
  tween?.kill()
  rig.free = false
  rig.follow = null
  put({ busy: true })
  const a = { x: rig.pos.x, y: rig.pos.y, z: rig.pos.z, tx: rig.tgt.x, ty: rig.tgt.y, tz: rig.tgt.z, f: rig.fov }
  tween = gsap.to(a, {
    x: pos[0], y: pos[1], z: pos[2], tx: tgt[0], ty: tgt[1], tz: tgt[2], f: fov ?? rig.fov,
    duration: reducedMotion ? 0.01 : duration, ease, data: free ? 'lands' : 'passes',
    onUpdate() {
      rig.pos.set(a.x, a.y, a.z)
      rig.tgt.set(a.tx, a.ty, a.tz)
      rig.fov = a.f
    },
    onComplete() {
      rig.limits = limits
      rig.free = free
      rig.version++
      put({ busy: false })
      onDone?.()
    },
  })
  return tween
}
export const killFlight = () => tween?.kill()
/** Someone is zooming while the camera is still landing: finish the landing quickly instead of ignoring them. */
export const hurry = () => { if (tween?.isActive() && tween.data === 'lands') tween.timeScale(3.2) }

export function setShift(x, y, duration = 1.2) {
  gsap.to(rig.shift, { x, y, duration: reducedMotion ? 0.01 : duration, ease: 'power3.inOut' })
}

/** Full-screen veil shared by all scenes: flash (Big Bang), cloud (dive to Earth), fade (cuts). */
export const veil = { flash: 0, cloud: 0, fade: 1 }
/** Cosmic clock driven by the intro timeline. */
export const cosmos = { t: 0, gather: 0, stars: 0, sun: 0, spread: 0, speed: 1, orbits: 0, plasma: 0, outline: 0, spin: 1, wake: 0 }
