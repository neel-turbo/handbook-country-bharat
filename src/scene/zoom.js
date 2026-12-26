import * as THREE from 'three'
import { rig, hurry } from './rig'
import { get, put } from '../store'
import { NAMES } from '../data/names'

/**
 * One zoom for wheel, trackpad and pinch, on the whole page.
 * - It glides, and the point under the pointer stays where it is.
 * - Over buttons and labels it still zooms the map, not the browser page.
 * - At the closest or widest view a fresh push carries on to the next place, so zooming never hits a wall.
 */
const Z = { left: 0, x: 0, y: 0, over: 0, wall: 0, last: 0, idle: 0, armed: false, hold: false }
const GATE = 520
let actions = {}
export const onZoomGate = (a) => { actions = a }

const reads = (t) => t?.closest?.('.sheet, .modal .body, .drawer, .layers ul')
function wheel(e) {
  if (window.visualViewport?.scale > 1.01) return // the page itself is magnified: let the browser undo it
  const pinch = e.ctrlKey
  if (!pinch && reads(e.target)) return // scrolling text
  e.preventDefault(); e.stopPropagation()
  if (get().refsOpen || (pinch && reads(e.target))) return
  let d = e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? innerHeight : 1)
  if (pinch) d *= 7
  d = Math.max(-160, Math.min(160, d))
  const t = performance.now()
  if (Z.hold) { // just travelled: wait until the hand has stopped, so one long swipe moves one level only
    if (Z.idle < 0.3 || !rig.free) { Z.last = t; Z.idle = 0; Z.left = 0; hurry(); return }
    Z.hold = false
  }
  if (t - Z.last > 170 && Z.idle > 0.12) Z.armed = Z.wall !== 0 // only a new gesture may push through, never leftover momentum
  Z.last = t; Z.idle = 0; Z.x = e.clientX; Z.y = e.clientY
  if (Math.sign(d) !== Math.sign(Z.left)) Z.left = 0
  Z.left = Math.max(-1.1, Math.min(1.1, Z.left + d * 0.0017))
  if (!rig.free) return hurry()
  if (Z.wall && Math.sign(d) === Z.wall && Z.armed) push(Math.abs(d)); else if (Math.sign(d) === -Z.wall) release()
}
export function listen() {
  const o = { passive: false, capture: true }, stop = (e) => { if (!reads(e.target)) e.preventDefault() }
  addEventListener('wheel', wheel, o); document.addEventListener('gesturestart', stop, o); document.addEventListener('gesturechange', stop, o)
  return () => { removeEventListener('wheel', wheel, o); document.removeEventListener('gesturestart', stop, o); document.removeEventListener('gesturechange', stop, o) }
}

/** What lies beyond the current view. */
function next(dir) {
  const { stage, hoverState, focus } = get()
  if (stage === 'state' && dir > 0) return ['Keep zooming out to return to Bharat', actions.closeState]
  if (stage === 'india' && dir > 0) return ['Keep zooming out to reach the planets', actions.backToSolar]
  if (stage === 'india' && dir < 0 && hoverState) return [`Keep zooming in to enter ${NAMES[hoverState]}`, () => actions.openState(hoverState)]
  if (stage === 'solar' && dir < 0 && !focus) return ['Keep zooming in to fly to Earth', actions.goEarth]
}
function push(d) {
  const n = next(Z.wall); if (!n) return
  Z.over += d
  if (Z.over >= GATE) { release(); Z.left = 0; Z.wall = 0; Z.hold = true; n[1](); return }
  put({ gate: { text: n[0], k: Math.min(1, Z.over / GATE) } })
}
function release() { Z.over = 0; Z.armed = false; if (get().gate) put({ gate: null }) }

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6), A = new THREE.Vector3(), off = new THREE.Vector3(), home = new THREE.Vector3()
/** Called once per frame while the visitor holds the camera. */
export function glide(camera, target, size, dt) {
  Z.idle += dt; if (Z.over && Z.idle > 0.65) release()
  const L = rig.limits; if (!L) return
  let dist = off.subVectors(camera.position, target).length()
  if (L.drift && dist < L.drift) { const f = Math.exp(dt * 0.034 * Math.min(1, (L.drift - dist) / 8)); camera.position.sub(target).multiplyScalar(f).add(target); dist *= f } // the Sun pulls ahead
  if (Math.abs(Z.left) > 0.0004) {
    L.drift = 0
    const step = Z.left * (1 - Math.exp(-dt * 11)); Z.left -= step
    const want = dist * Math.exp(step), to = Math.max(L.min, Math.min(L.max, want)), f = to / dist
    if (want < L.min * 0.999 || want > L.max * 1.001) { Z.wall = want < L.min ? -1 : 1; Z.left = 0 } else Z.wall = 0
    let hit = null
    if (L.map && step < 0) { ndc.set((Z.x / size.width) * 2 - 1, 1 - (Z.y / size.height) * 2); ray.setFromCamera(ndc, camera); hit = ray.ray.intersectPlane(plane, A) }
    if (!hit || hit.distanceTo(target) > dist * 1.5) hit = A.copy(target)
    camera.position.sub(hit).multiplyScalar(f).add(hit); target.sub(hit).multiplyScalar(f).add(hit)
    if (f > 1 && L.home) { home.set(...L.home).sub(target).multiplyScalar(Math.min(1, (to - dist) / (L.max - dist + 0.001))); target.add(home); camera.position.add(home) } // widest view = whole map, centred
    dist = to
  }
  if (L.box) { // never lose the map
    const [x0, x1, z0, z1] = L.box; off.set(Math.max(x0, Math.min(x1, target.x)) - target.x, 0, Math.max(z0, Math.min(z1, target.z)) - target.z)
    if (off.lengthSq() > 1e-8) { target.add(off); camera.position.add(off) }
  }
}
export const calm = () => { Z.left = 0; Z.wall = 0; Z.over = 0; Z.armed = false; if (get().gate) put({ gate: null }) }
export const zoomState = Z
