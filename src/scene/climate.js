import * as THREE from 'three'
import { get, reducedMotion } from '../store'

/** Uniforms shared by every map material, eased toward the chosen season and time of day. */
export const climate = { uTime: { value: 0 }, uNight: { value: 0 }, uSnow: { value: 0.5 }, uGreen: { value: 0 }, uBg: { value: new THREE.Color('#0a2f39') } }
export const bgTarget = new THREE.Color('#0a2f39')
export const SEA = '#0a2f39'

const S = {
  winter: { snow: 0.45, green: 0.05, sun: '#ffe2bd', si: 3.0, hemi: 0.75, dir: [-9, 9, 7], cloud: 0.12, rain: 0 },
  summer: { snow: 0.6, green: -0.85, sun: '#fff3dc', si: 3.7, hemi: 0.8, dir: [-5, 14, 5], cloud: 0.05, rain: 0 },
  monsoon: { snow: 0.62, green: 1, sun: '#d5e2ea', si: 2.1, hemi: 1.15, dir: [-6, 12, 3], cloud: 0.62, rain: 1 },
  autumn: { snow: 0.54, green: 0.5, sun: '#ffd9a0', si: 3.3, hemi: 0.75, dir: [-11, 8, 5], cloud: 0.2, rain: 0 },
}
export const now = { sun: new THREE.Color('#ffe2bd'), si: 3, hemi: 0.75, dir: new THREE.Vector3(-9, 9, 7), cloud: 0.12, rain: 0 }
const c = new THREE.Color(), v = new THREE.Vector3(), MOON = new THREE.Color('#7f9fd6')

/** Returns true while the light direction is still moving, so that shadows are refreshed only then. */
export function stepClimate(dt) {
  const { season, night } = get(), t = S[season], k = reducedMotion ? 1 : 1 - Math.exp(-dt * 2.2)
  climate.uTime.value += dt
  climate.uNight.value += ((night ? 1 : 0) - climate.uNight.value) * k
  climate.uSnow.value += (t.snow - climate.uSnow.value) * k
  climate.uGreen.value += (t.green - climate.uGreen.value) * k
  climate.uBg.value.lerp(c.copy(bgTarget).multiplyScalar(night ? 0.35 : 1), k)
  now.sun.lerp(c.set(night ? MOON : t.sun), k)
  now.si += ((night ? 0.42 : t.si) - now.si) * k
  now.hemi += ((night ? 0.13 : t.hemi) - now.hemi) * k
  now.cloud += (t.cloud - now.cloud) * k
  now.rain += (t.rain - now.rain) * k
  const d = v.set(...t.dir).distanceTo(now.dir)
  now.dir.lerp(v, k)
  return d > 0.02
}
