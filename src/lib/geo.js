import * as THREE from 'three'
import { asset } from '../store'

/** Region covered by the satellite, height and mask textures, in map units (1 unit = 100 km). */
export const EXT = { x0: -19, x1: 21, y0: -22, y1: 18 }
export const uvOf = (x, y) => [(x - EXT.x0) / (EXT.x1 - EXT.x0), (y - EXT.y0) / (EXT.y1 - EXT.y0)]

/** Lambert conformal conic used by the Survey of India (WGS84 ellipsoid), output in map units. */
const { sin, cos, tan, log, pow, sqrt, PI } = Math
const a = 6378137, f = 1 / 298.257223563, e = sqrt(2 * f - f * f), rad = PI / 180
const mf = (p) => cos(p) / sqrt(1 - e * e * sin(p) ** 2)
const tf = (p) => tan(PI / 4 - p / 2) / pow((1 - e * sin(p)) / (1 + e * sin(p)), e / 2)
const p1 = 12.472944 * rad, p2 = 35.172806 * rad, p0 = 24 * rad, l0 = 80 * rad
const n = (log(mf(p1)) - log(mf(p2))) / (log(tf(p1)) - log(tf(p2))), F = mf(p1) / (n * pow(tf(p1), n)), r0 = a * F * pow(tf(p0), n)
export function lcc(lon, lat) {
  const r = a * F * pow(tf(lat * rad), n), th = n * (lon * rad - l0)
  return [(r * sin(th)) / 1e5, (r0 - r * cos(th)) / 1e5]
}

/** CPU copy of the height map, for placing objects and picking. */
let H = null
const S = 768
export function loadHeights() {
  if (H) return Promise.resolve(H)
  return new Promise((ok, no) => {
    const im = new Image()
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = S
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, S, S)
      const d = g.getImageData(0, 0, S, S).data; H = new Float32Array(S * S)
      for (let i = 0; i < S * S; i++) H[i] = d[i * 4] / 255
      ok(H)
    }
    im.onerror = no
    im.src = asset('tex/height.png')
  })
}
export function heightAt(u, v) {
  if (!H) return 0
  const x = Math.min(S - 1.001, Math.max(0, u * S - 0.5)), y = Math.min(S - 1.001, Math.max(0, (1 - v) * S - 0.5))
  const i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * S + i
  return (H[k] * (1 - fx) + H[k + 1] * fx) * (1 - fy) + (H[k + S] * (1 - fx) + H[k + S + 1] * fx) * fy
}

/** Loads one baked map. Its geometry is a base64 string in the same file as its facts. */
async function load(path) {
  const r = await fetch(asset(path))
  if (!r.ok) throw new Error(`${path}: ${r.status}`)
  const { bin, ...meta } = await r.json(), t = atob(bin), b = new Uint8Array(t.length)
  for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i)
  return [meta, b.buffer]
}

/** Unpacks a baked map: see tools/geo.py for the writer. */
function parse(b, q) {
  const dv = new DataView(b), [nP, nR, nT, nD] = [0, 4, 8, 12].map((o) => dv.getUint32(o, true))
  let o = 16; const pad = (k) => (k + 3) & ~3
  const xy = new Int16Array(b, o, nP * 2); o += pad(nP * 4)
  const rings = []
  for (let i = 0; i < nR; i++, o += 8) rings.push([dv.getUint32(o, true), dv.getUint16(o + 4, true), dv.getUint16(o + 6, true)])
  const flag = new Uint8Array(b, o, nP); o += pad(nP)
  const dist = new Uint16Array(b, o, nP); o += pad(nP * 2)
  const tris = new Uint32Array(b, o, nT * 3)
  const x = new Float32Array(nP), y = new Float32Array(nP)
  for (let i = 0; i < nP; i++) { x[i] = xy[i * 2] / q; y[i] = xy[i * 2 + 1] / q }
  return { nP, nT, nD, x, y, rings, flag, dist, tris }
}

/**
 * Turns polygons into three GPU objects that share one lift texture:
 *  solid  - tops and side walls, one draw call for every district
 *  lines  - thin district borders
 *  ribbon - thick state (outer) borders
 */
function build(m, uvFn, w) {
  let nRing = 0; for (const r of m.rings) nRing += r[1]
  const V = m.nP + nRing * 2, pos = new Float32Array(V * 3), uv = new Float32Array(V * 2), nor = new Int8Array(V * 4), id = new Uint16Array(V)
  const idx = new Uint32Array(m.nT * 3 + nRing * 6)
  for (let i = 0; i < m.nP; i++) {
    const [u, v] = uvFn(m.x[i], m.y[i], m.dist[i])
    pos[i * 3] = m.x[i]; pos[i * 3 + 1] = m.y[i]; pos[i * 3 + 2] = 1; uv[i * 2] = u; uv[i * 2 + 1] = v; id[i] = m.dist[i]
  }
  idx.set(m.tris)
  let o = m.nP, k = m.nT * 3
  const lp = [], lu = [], li = [], rp = [], ru = [], ri = [], rx = []
  for (const [s, c, d] of m.rings) {
    const nx = new Float32Array(c), ny = new Float32Array(c)
    for (let i = 0; i < c; i++) {
      const j = s + i, a = s + ((i + c - 1) % c), b = s + ((i + 1) % c)
      let ax = m.y[j] - m.y[a], ay = m.x[a] - m.x[j], bx = m.y[b] - m.y[j], by = m.x[j] - m.x[b]
      const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1
      let vx = ax / la + bx / lb, vy = ay / la + by / lb; const l = Math.hypot(vx, vy) || 1
      nx[i] = vx / l; ny[i] = vy / l
      const p = o + i * 2
      for (let t = 0; t < 2; t++) {
        pos[(p + t) * 3] = m.x[j]; pos[(p + t) * 3 + 1] = m.y[j]; pos[(p + t) * 3 + 2] = t
        uv[(p + t) * 2] = uv[j * 2]; uv[(p + t) * 2 + 1] = uv[j * 2 + 1]; id[p + t] = d
        nor[(p + t) * 4] = nx[i] * 127; nor[(p + t) * 4 + 1] = ny[i] * 127; nor[(p + t) * 4 + 2] = 127
      }
      const q = o + ((i + 1) % c) * 2
      idx[k++] = p; idx[k++] = q; idx[k++] = p + 1; idx[k++] = p + 1; idx[k++] = q; idx[k++] = q + 1
    }
    // small islands get a thinner border, or the line would cover them
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = s; i < s + c; i++) { x0 = Math.min(x0, m.x[i]); x1 = Math.max(x1, m.x[i]); y0 = Math.min(y0, m.y[i]); y1 = Math.max(y1, m.y[i]) }
    const wr = w * Math.max(0.28, Math.min(1, Math.hypot(x1 - x0, y1 - y0) / 1.6))
    for (let i = 0; i < c; i++) {
      const j = s + i, i2 = (i + 1) % c, j2 = s + i2
      if (m.flag[j]) {
        const b = rp.length / 3
        for (const [jj, ii] of [[j, i], [j2, i2]]) for (const g of [0.004, -wr]) {
          rp.push(m.x[jj] + nx[ii] * g, m.y[jj] + ny[ii] * g, 1); ru.push(uv[jj * 2], uv[jj * 2 + 1]); ri.push(d)
        }
        rx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
      } else {
        lp.push(m.x[j], m.y[j], 1, m.x[j2], m.y[j2], 1); lu.push(uv[j * 2], uv[j * 2 + 1], uv[j2 * 2], uv[j2 * 2 + 1]); li.push(d, d)
      }
    }
    o += c * 2
  }
  const mk = (p, u, i, x, n) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2))
    g.setAttribute('aId', new THREE.BufferAttribute(i, 1))
    if (n) g.setAttribute('aN', new THREE.BufferAttribute(n, 4, true))
    if (x) g.setIndex(new THREE.BufferAttribute(x, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60)
    return g
  }
  return {
    solid: mk(pos, uv, id, idx, nor),
    lines: mk(new Float32Array(lp), new Float32Array(lu), new Uint16Array(li)),
    ribbon: mk(new Float32Array(rp), new Float32Array(ru), new Uint16Array(ri), new Uint32Array(rx)),
  }
}

/** Point-in-polygon lookup with bounding boxes. Cheap enough for every pointer move. */
function picker(m) {
  const R = m.rings.map(([s, c, d]) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
    for (let i = s; i < s + c; i++) { x0 = Math.min(x0, m.x[i]); x1 = Math.max(x1, m.x[i]); y0 = Math.min(y0, m.y[i]); y1 = Math.max(y1, m.y[i]) }
    return { s, c, d, x0, x1, y0, y1 }
  })
  return (px, py) => {
    const hit = {}
    for (const r of R) {
      if (px < r.x0 || px > r.x1 || py < r.y0 || py > r.y1) continue
      let inside = false
      for (let i = r.s, j = r.s + r.c - 1; i < r.s + r.c; j = i++) {
        const yi = m.y[i], yj = m.y[j]
        if (yi > py !== yj > py && px < ((m.x[j] - m.x[i]) * (py - yi)) / (yj - yi) + m.x[i]) inside = !inside
      }
      if (inside) hit[r.d] = !hit[r.d] // holes cancel out
    }
    for (const d in hit) if (hit[d]) return +d
    return -1
  }
}

let countryP
export function loadCountry() {
  countryP ??= Promise.all([load('geo/country.json'), loadHeights()]).then(([[meta, b]]) => {
    const m = parse(b, meta.q)
    return { meta, ...build(m, (x, y) => uvOf(x, y), 0.032), pick: picker(m), n: m.nD }
  })
  return countryP
}

/** Downloads a state's file without building it. */
const files = new Map()
function fetchState(id) {
  if (!files.has(id)) { const p = load(`geo/states/${id}.json`); p.catch(() => files.delete(id)); files.set(id, p) }
  return files.get(id)
}
/** Brings in every state in the background, two at a time, so that the first click finds it waiting. */
export function fetchAll(ids) {
  if (navigator.connection?.saveData) return
  const q = ids.slice(), next = () => { const id = q.shift(); if (id) fetchState(id).catch(() => {}).then(() => setTimeout(next, 30)) }
  next(); next()
}

const cache = new Map()
export function loadState(id) {
  if (!cache.has(id)) {
    const p = Promise.all([fetchState(id), loadHeights()]).then(([[meta, b]]) => {
      const m = parse(b, meta.q), X = meta.x, tr = (d) => X[d] ?? X[0]
      const toUv = (x, y, d) => { const [k, cx, cy, ox, oy] = tr(d); return uvOf((x - ox) / k + cx, (y - oy) / k + cy) }
      let lo = 1, hi = 0
      for (let i = 0; i < m.nP; i += 3) { const h = heightAt(...toUv(m.x[i], m.y[i], m.dist[i])); lo = Math.min(lo, h); hi = Math.max(hi, h) }
      const [k, cx, cy] = X[0], split = X.length > 1
      // flat states stay gently rolling, mountain states get real relief
      const range = Math.max(hi - lo, 0.02), amp = (0.42 + 0.95 * Math.min(1, range / 0.4) ** 0.7) / range
      return {
        id, meta, ...build(m, toUv, 0.03), pick: picker(m), n: m.nD, k, c: [cx, cy], split, lo, amp,
        toUv,
        /** lon/lat -> position on this state's own map */
        place: (lon, lat) => { const [x, y] = lcc(lon, lat); return [(x - cx) * k, (y - cy) * k] },
        /** terrain height above the slab at a map position */
        ground: (x, y) => { const d = Math.max(0, m2(x, y)); return (heightAt(...toUv(x, y, d)) - lo) * amp },
      }
      function m2(x, y) { return split ? nearest(meta.d, x, y) : 0 }
    })
    p.catch(() => cache.delete(id))
    cache.set(id, p)
  }
  return cache.get(id)
}
const nearest = (ds, x, y) => { let b = 0, q = 1e9; ds.forEach((d, i) => { const g = (d.l[0] - x) ** 2 + (d.l[1] - y) ** 2; if (g < q) { q = g; b = i } }); return b }
