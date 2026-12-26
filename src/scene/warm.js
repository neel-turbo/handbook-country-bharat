import * as THREE from 'three'

/**
 * Builds shaders and uploads textures before a scene is first seen.
 * A shader is only reusable when it was built for the same lights and the same kind of target,
 * so everything is drawn once into a tiny hidden target under a copy of the map's lights.
 */
const queue = []
/** Register [object factory] parts that should be ready before the maps open. */
export const prewarm = (fn) => { queue.push(fn) }

export async function warmUp(gl, extra) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 1, 220)
  cam.position.set(2, 50, 45); cam.lookAt(2, 0, 3); cam.updateMatrixWorld()
  const sun = new THREE.DirectionalLight('#fff', 1); sun.position.set(-9, 20, 7); sun.castShadow = true; sun.shadow.mapSize.set(64, 64)
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 70 })
  scene.add(sun, new THREE.HemisphereLight('#fff', '#444', 1), ...extra, ...queue.flatMap((f) => f()))
  const images = new Set()
  scene.traverse((o) => {
    o.frustumCulled = false
    const m = o.material; if (!m) return
    if (m.map) images.add(m.map)
    for (const u of Object.values(m.userData.maps ?? {})) images.add(u)
  })
  for (const t of images) await t.image?.decode?.().catch(() => {})
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType })
  const inTarget = (fn) => { const was = gl.getRenderTarget(), auto = gl.autoClear; gl.setRenderTarget(rt); try { return fn() } finally { gl.setRenderTarget(was); gl.autoClear = auto } }
  await Promise.race([inTarget(() => gl.compileAsync(scene, cam)), new Promise((r) => setTimeout(r, 12000))]).catch(() => {})
  // one texture per frame, then one real draw, so that no single frame is long
  for (const t of images) { gl.initTexture(t); await new Promise((r) => requestAnimationFrame(r)) }
  inTarget(() => { gl.shadowMap.needsUpdate = true; gl.render(scene, cam) })
  rt.dispose()
  sun.shadow.map?.dispose(); sun.dispose()
}
