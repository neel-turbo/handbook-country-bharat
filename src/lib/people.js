/** Are there people in this photo? The answer comes from a small model that runs in this browser; no photo is sent anywhere. */
import { asset } from '../store'

let worker, off = false, n = 0, plain = false
const wait = new Map()
const stop = () => { off = true; for (const f of wait.values()) f({ error: 'worker' }); wait.clear() }
function ask(pic) {
  if (!worker) {
    worker = new Worker(new URL('./people.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => { wait.get(data.id)?.(data); wait.delete(data.id) }
    worker.onerror = stop
  }
  return new Promise((r) => { const id = ++n; wait.set(id, r); worker.postMessage({ id, pic, url: new URL(asset('models/people.onnx'), document.baseURI).href }, [pic]) })
}

/** 0: nobody. 1: a few small visitors, as at the foot of a tower. 2: people are part of the picture. */
export function level(boxes) {
  let area = 0, tall = 0
  for (const b of boxes) { area += b.w * b.h; tall = Math.max(tall, b.h) }
  return !boxes.length ? 0 : tall > 0.24 || area > 0.045 || boxes.length > 5 ? 2 : 1
}

/** The same picture on Wikimedia's older address, for the case that the new one does not let a page read it. */
const old = (src) => src.replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/').replace(/\?.*$/, '')
/** Looks at one photo and counts the people, `n`. `level` is null where the picture could not be read, and 0 in browsers that cannot check at all. */
export async function look(src) {
  if (off || typeof OffscreenCanvas === 'undefined') return { src, level: 0, n: 0 }
  for (const s of plain ? [old(src)] : [...new Set([src, old(src)])]) {
    try {
      const r = await fetch(s, { signal: AbortSignal.timeout(15000) }); if (!r.ok) continue
      const a = await ask(await createImageBitmap(await r.blob()))
      if (a.error) { console.warn('People check is off:', a.error); stop(); return { src: s, level: 0, n: 0 } }
      if (s !== src) plain = true
      return { src: s, level: level(a.boxes), n: a.boxes.length }
    } catch { /* try the other address */ }
  }
  return { src, level: null, n: 0 }
}
