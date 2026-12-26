import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), r = new THREE.Ray()

/**
 * Finds the district under the pointer without a mesh raycast: the ray meets the
 * map plane, then slides to the real terrain height in a few steps.
 * Lifting is ignored on purpose, so a raised district never flickers.
 */
export function usePick({ enabled, group, pick, ground, base, onMove, onTap }) {
  const { gl, camera } = useThree()
  useEffect(() => {
    if (!enabled || !pick) return
    const el = gl.domElement
    let down = null, raf = 0, last = null
    const locate = (e) => {
      const b = el.getBoundingClientRect()
      ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      group.current.updateWorldMatrix(true, false)
      r.copy(ray.ray).applyMatrix4(inv.copy(group.current.matrixWorld).invert())
      let h = base, x = 0, y = 0
      for (let i = 0; i < 5; i++) {
        const t = (h - r.origin.z) / r.direction.z
        x = r.origin.x + r.direction.x * t; y = r.origin.y + r.direction.y * t
        h = base + ground(x, y)
      }
      return { d: pick(x, y), x, y }
    }
    const move = (e) => {
      last = e
      if (e.pointerType === 'touch' || raf) return
      raf = requestAnimationFrame(() => { raf = 0; if (!last.buttons) onMove(locate(last), last) })
    }
    const pd = (e) => { down = [e.clientX, e.clientY, performance.now()] }
    const pu = (e) => {
      if (!down || e.button > 0) return
      const far = Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7
      if (!far && performance.now() - down[2] < 600) onTap(locate(e), e)
      down = null
    }
    const out = () => onMove({ d: -1, x: 0, y: 0 }, null)
    el.addEventListener('pointermove', move); el.addEventListener('pointerdown', pd); el.addEventListener('pointerup', pu); el.addEventListener('pointerleave', out)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerdown', pd); el.removeEventListener('pointerup', pu); el.removeEventListener('pointerleave', out) }
  }, [enabled, pick, ground, base, onMove, onTap, gl, camera, group])
}
