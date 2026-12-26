import * as THREE from 'three'

const C = new THREE.Color()
/** Height of the stand: models are raised by this much above the ground. */
export const STAND = 0.1
/** Rounded turned-wood stand sized to a model, with a skirt that closes any gap to the ground. */
export function plinth(b, pal, m = 0.05) {
  const w = b.max.x - b.min.x + m * 2, d = b.max.z - b.min.z + m * 2, r = Math.min(w, d) * 0.32
  const slab = (grow, h0, h1, hex) => {
    const x = w / 2 + grow, z = d / 2 + grow, q = r + grow, s = new THREE.Shape()
    s.moveTo(-x + q, -z).lineTo(x - q, -z).quadraticCurveTo(x, -z, x, -z + q).lineTo(x, z - q).quadraticCurveTo(x, z, x - q, z).lineTo(-x + q, z).quadraticCurveTo(-x, z, -x, z - q).lineTo(-x, -z + q).quadraticCurveTo(-x, -z, -x + q, -z)
    const g = new THREE.ExtrudeGeometry(s, { depth: h1 - h0, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, h0, 0)
    g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new Float32Array(n * 3); C.set(hex); for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aMetal', new THREE.BufferAttribute(new Float32Array(n), 1)); return g
  }
  // tops sit just under the model's feet, so the two never flicker against each other
  return join([slab(0, -0.045, -0.006, '#6b4527'), slab(0.03, -0.09, -0.045, pal[2]), slab(0.05, -0.42, -0.09, '#4a2f1c')])
}
function join(list) {
  const out = new THREE.BufferGeometry()
  for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aMetal', 1]]) { const a = new Float32Array(list.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length } out.setAttribute(k, new THREE.BufferAttribute(a, n)) }
  return out
}
