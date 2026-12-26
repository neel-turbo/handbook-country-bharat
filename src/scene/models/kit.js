import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color()
export const GOLD = ['#d9a122', 1], BRASS = ['#b9822b', 0.9], SILVER = ['#c9ccd2', 0.9]
export const dark = (c, k = 0.7) => { const [a, m] = [].concat(c); return ['#' + C.set(a).multiplyScalar(k).getHexString(), m || 0] }

/**
 * Small modelling kit. Every call adds a primitive with its own colour;
 * build() merges them into one geometry, so a whole monument is a single draw call.
 * y is up, the ground is y = 0 and models face +z.
 */
export class Kit {
  static Cyl = THREE.CylinderGeometry
  parts = []
  stack = [new THREE.Matrix4()]
  get top() { return this.stack[this.stack.length - 1] }
  /** Run fn inside a moved / turned / scaled frame. */
  at(x, y, z, fn, { ry = 0, rx = 0, rz = 0, s = 1 } = {}) {
    const m = new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.setScalar(1).multiply(Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)))
    this.stack.push(this.top.clone().multiply(m)); fn(this); this.stack.pop(); return this
  }
  around(n, r, fn, a0 = 0) { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2; this.at(Math.sin(a) * r, 0, Math.cos(a) * r, () => fn(i, a), { ry: a }) } return this }
  add(g, c, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = [1, 1, 1], q } = {}) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv'); g.deleteAttribute('uv1'); g.deleteAttribute('uv2')
    M.compose(P.set(x, y, z), q ?? Q.setFromEuler(E.set(rx, ry, rz)), S.set(...(Array.isArray(s) ? s : [s, s, s])))
    g.applyMatrix4(M).applyMatrix4(this.top)
    const [hex, metal = 0] = [].concat(c); C.set(hex)
    const n = g.attributes.position.count, col = new Float32Array(n * 3), me = new Float32Array(n)
    for (let i = 0; i < n; i++) { col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b; me[i] = metal }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMetal', new THREE.BufferAttribute(me, 1))
    this.parts.push(g); return this
  }
  /** box standing on y */
  box(w, h, d, x, y, z, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o) }
  cyl(r1, r2, h, x, y, z, c, n = 14, o) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), c, x, y + h / 2, z, o) }
  cone(r, h, x, y, z, c, n = 12, o) { return this.cyl(0, r, h, x, y, z, c, n, o) }
  sph(r, x, y, z, c, s = [1, 1, 1], n = 14, o = {}) { return this.add(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), c, x, y, z, { ...o, s }) }
  half(r, x, y, z, c, s = [1, 1, 1], n = 16) { return this.add(new THREE.SphereGeometry(r, n, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, { s }) }
  lathe(pts, x, y, z, c, n = 18, o) { return this.add(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), n), c, x, y, z, o) }
  tor(r, t, x, y, z, c, o, arc = Math.PI * 2, n = 18) { return this.add(new THREE.TorusGeometry(r, t, 7, n, arc), c, x, y, z, o) }
  /** round limb between two points */
  limb(a, b, r1, r2, c, n = 8) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length()
    const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), m = A.clone().add(B).multiplyScalar(0.5)
    this.add(new THREE.CylinderGeometry(r2, r1, l, n, 1), c, m.x, m.y, m.z, { q })
    return this.sph(r2, ...b, c, [1, 1, 1], n)
  }
  path(pts, r, c, n = 7) { for (let i = 0; i + 1 < pts.length; i++) { const k = (j) => (Array.isArray(r) ? r[0] + ((r[1] - r[0]) * j) / (pts.length - 1) : r); this.limb(pts[i], pts[i + 1], k(i), k(i + 1), c, n) } return this }
  poly(pts, depth, x, y, z, c, o) {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))
    return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), c, x, y, z, o)
  }
  /** pointed arch panel, facing +z */
  arch(w, h, x, y, z, c, depth = 0.02, o) {
    const p = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.55]]
    for (let i = 1; i < 6; i++) { const t = i / 6; p.push([(w / 2) * Math.cos((t * Math.PI) / 2) ** 0.8, h * (0.55 + 0.45 * Math.sin((t * Math.PI) / 2))]) }
    p.push([0, h]); for (let i = 5; i > 0; i--) { const t = i / 6; p.push([(-w / 2) * Math.cos((t * Math.PI) / 2) ** 0.8, h * (0.55 + 0.45 * Math.sin((t * Math.PI) / 2))]) }
    p.push([-w / 2, h * 0.55]); return this.poly(p, depth, x, y, z, c, o)
  }
  /** gable roof along x */
  gable(w, h, d, x, y, z, c, o) { return this.add(new THREE.ExtrudeGeometry(new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, h]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), c, x, y, z, o) }
  pyr(w, h, d, x, y, z, c, k = 0, o) { const g = new THREE.CylinderGeometry(k * Math.SQRT1_2, Math.SQRT1_2, h, 4, 1).rotateY(Math.PI / 4); return this.add(g.toNonIndexed(), c, x, y + h / 2, z, { ...o, s: [w, 1, d] }) }
  onion(r, x, y, z, c, h = 1.5, n = 20) {
    const p = [[0.78, 0], [0.95, 0.16], [1, 0.36], [0.94, 0.6], [0.74, 0.85], [0.45, 1.06], [0.2, 1.22], [0.06, 1.36], [0, 1.5]].map(([a, b]) => [a * r, (b / 1.5) * h * r])
    this.lathe(p, x, y, z, c, n); return this
  }
  finial(x, y, z, s = 0.1, c = GOLD) { return this.lathe([[0.02, 0], [0.5, 0.15], [0.62, 0.4], [0.3, 0.7], [0.12, 0.85], [0.32, 1.05], [0.1, 1.3], [0, 1.9]].map(([a, b]) => [a * s, b * s]), x, y, z, c, 10) }
  chhatri(r, h, x, y, z, c, dc = c, n = 6) {
    this.cyl(r * 1.15, r * 1.15, h * 0.08, x, y, z, c, n)
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; this.cyl(r * 0.09, r * 0.09, h * 0.5, x + Math.sin(a) * r * 0.9, y + h * 0.08, z + Math.cos(a) * r * 0.9, c, 6) }
    this.cyl(r * 1.25, r * 1.35, h * 0.07, x, y + h * 0.57, z, c, n * 2); this.half(r * 0.95, x, y + h * 0.63, z, dc, [1, 0.9, 1], 14); return this.finial(x, y + h * 0.63 + r * 0.82, z, r * 0.25)
  }
  crenel(w, d, x, y, z, c, s = 0.07) {
    const nx = Math.round(w / (s * 2)), nz = Math.round(d / (s * 2))
    for (let i = 0; i <= nx; i++) for (const k of [-1, 1]) this.box(s, s * 1.3, s * 0.7, x - w / 2 + (i * w) / nx, y, z + (k * d) / 2, c)
    for (let i = 1; i < nz; i++) for (const k of [-1, 1]) this.box(s * 0.7, s * 1.3, s, x + (k * w) / 2, y, z - d / 2 + (i * d) / nz, c)
    return this
  }
  build(size = 2) {
    const g = mergeGeometries(this.parts); this.parts.forEach((p) => p.dispose())
    g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z, k = size / Math.max(w, h, d)
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(k, k, k)
    // contact shading baked into the vertex colours: darker near the ground and on undersides
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, H = h * k
    for (let i = 0; i < p.count; i++) { const s = (0.74 + 0.26 * Math.min(1, p.getY(i) / (H * 0.35))) * (0.86 + 0.14 * n.getY(i)); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s) }
    g.computeBoundingBox(); g.computeBoundingSphere(); return g
  }
}

let mat
/** Lacquered painted wood, like Kondapalli and Channapatna toys; metal where aMetal says so. */
export function toyMaterial() {
  if (mat) return mat
  mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0, envMapIntensity: 0.75 })
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMetal; varying float vMe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMe=aMetal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMe;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.26,vMe);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMe;')
  }
  return mat
}
