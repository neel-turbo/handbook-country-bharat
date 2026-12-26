import * as THREE from 'three'

/** DOM labels that follow 3D points. One loop moves them all; React never re-renders for it. */
const items = new Set(), v = new THREE.Vector3()
export function track(el, point, opts = {}) {
  const it = { el, point, opts, on: null, x: -1e4, y: -1e4 }
  items.add(it)
  return () => items.delete(it)
}
const STEPS = [-27, 27, -54, 54]
let shut = [], tick = 0 // boxes of text that names must not cross
export function project(camera, w, h) {
  const tags = []
  if (tick++ % 20 === 0) shut = [...document.querySelectorAll('.caption > div, .controls, h1.title, .tools .toggle, .cast, .legend, .state .back')].map((e) => e.getBoundingClientRect())
  for (const it of items) {
    const p = it.point(v)
    let on = !!p
    if (on) {
      v.project(camera)
      on = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15
    }
    if (on && it.opts.shy) { const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h; on = !shut.some((b) => x > b.left - 34 && x < b.right + 34 && y > b.top - 30 && y < b.bottom + 6) }
    if (on !== it.on) { it.el.style.visibility = on ? 'visible' : 'hidden'; it.on = on }
    if (!on) continue
    const x = Math.round((v.x * 0.5 + 0.5) * w * 10) / 10, y = Math.round((-v.y * 0.5 + 0.5) * h * 10) / 10
    if (it.opts.tag) { it.nx = x; it.ny = y; it.w ??= it.el.firstChild.offsetWidth; tags.push(it) } else place(it, x, y)
  }
  // Name tags never cover each other or a control. Each takes the first free place: its own, a step up, a step down.
  // Names stay on the map's side of the controls.
  tags.sort((a, b) => b.ny - a.ny)
  const free = (t, y, n) => {
    if (shut.some((b) => t.nx + t.w / 2 > b.left - 2 && t.nx - t.w / 2 < b.right + 2 && (b.top < h / 2 ? y - 26 < b.bottom : y > b.top))) return false
    for (let k = 0; k < n; k++) { const o = tags[k]; if (!o.away && Math.abs(o.nx - t.nx) < (o.w + t.w) / 2 + 4 && Math.abs(o.ny - y) < 27) return false }
    return true
  }
  tags.forEach((t, i) => {
    const step = free(t, t.ny, i) ? 0 : STEPS.find((d) => free(t, t.ny + d, i))
    const away = step === undefined
    if (away !== t.away) { t.el.style.opacity = away ? 0 : ''; t.el.style.animation = away ? 'none' : ''; t.away = away }
    place(t, t.nx, t.ny += step || 0)
  })
}

function place(it, x, y) {
  if (x === it.x && y === it.y) return
  it.el.style.transform = `translate3d(${x}px,${y}px,0)`; it.x = x; it.y = y
}
