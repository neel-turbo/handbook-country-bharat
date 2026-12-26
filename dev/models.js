import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { modelGeometry } from '../src/scene/models/index.js'
import { toyMaterial } from '../src/scene/models/kit.js'
import { LIFE } from '../src/data/life/index.js'
const mods = import.meta.glob('../src/data/states/*.js', { eager: true })
const all = Object.assign({}, ...Object.values(mods).map((m) => m.default)), seen = new Map()
for (const [id, s] of Object.entries(all)) for (const [n, , , l, , o] of s.m) { const k = n + JSON.stringify({ ...o, at: undefined }); if (!seen.has(k)) seen.set(k, [n, o, id + ' ' + l]) }
for (const [id, s] of Object.entries(LIFE)) for (const [n, , , l, , o] of s.m) { const k = n + JSON.stringify({ ...o, at: undefined }); if (!seen.has(k)) seen.set(k, [n, o, id + ' ' + l]) }
const only = new URLSearchParams(location.search).get('names')?.split(',')
let list = [...seen.values()]; if (only) list = list.filter(([n], i, a) => only.includes(n) && a.findIndex((q) => q[0] === n) === i || only.includes(n + '*'))
const page = +(new URLSearchParams(location.search).get('p') || 0), per = 35; if (!only) list = list.slice(page * per, page * per + per)
const cols = 7, cw = 250, ch = 235, rows = Math.ceil(list.length / cols)
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); r.setSize(cols * cw, rows * ch); r.toneMapping = THREE.ACESFilmicToneMapping; r.setScissorTest(true)
const sc = new THREE.Scene(); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.45; sc.background = new THREE.Color('#24505a')
const d = new THREE.DirectionalLight('#fff1dc', 2.6); d.position.set(-3, 5, 4); sc.add(d, new THREE.HemisphereLight('#bfe0ff', '#4a3a2a', 0.7))
const cam = new THREE.PerspectiveCamera(30, cw / ch, 0.1, 50), t = performance.now()
list.forEach(([n, o, l], i) => {
  const g = modelGeometry(n, o), m = new THREE.Mesh(g, toyMaterial()); sc.add(m); const R = g.boundingSphere.radius, c = g.boundingSphere.center
  cam.position.set(c.x + R * 1.1, c.y + R * 1.5, c.z + R * 3.6); cam.lookAt(c); const x = (i % cols) * cw, y = (rows - 1 - Math.floor(i / cols)) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(sc, cam); sc.remove(m)
  const e = document.createElement('div'); e.textContent = l; e.style.cssText = `position:absolute;left:${x + 5}px;top:${Math.floor(i / cols) * ch + 3}px;color:#fff;font:12px sans-serif`; document.body.append(e)
})
console.log('ms', performance.now() - t); document.title = 'ready'
