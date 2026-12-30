/**
 * Finds the people in a photo. Runs beside the page and on the processor, so the map never stutters.
 * Model: YOLOX-Nano by Megvii (Apache 2.0), trained on COCO. It knows 80 kinds of things; the first is a person.
 */
import * as ort from 'onnxruntime-web/wasm'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href }
ort.env.wasm.numThreads = 1
const S = 416, SURE = 0.3, CELLS = [8, 16, 32]
let model
const load = (url) => (model ??= ort.InferenceSession.create(url, { executionProviders: ['wasm'] }))

const canvas = new OffscreenCanvas(S, S), ctx = canvas.getContext('2d', { willReadFrequently: true })
/** The photo on a grey square, as three planes of blue, green and red. */
function planes(pic, r) {
  ctx.fillStyle = 'rgb(114,114,114)'; ctx.fillRect(0, 0, S, S); ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(pic, 0, 0, Math.round(pic.width * r), Math.round(pic.height * r))
  const d = ctx.getImageData(0, 0, S, S).data, n = S * S, out = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) { out[i] = d[i * 4 + 2]; out[n + i] = d[i * 4 + 1]; out[2 * n + i] = d[i * 4] }
  return out
}
const over = (a, b) => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return w > 0 && h > 0 ? (w * h) / (a.w * a.h + b.w * b.h - w * h) : 0
}
/** Boxes as shares of the photo's width and height, the surest first, without doubles. */
function people(out, W, H) {
  const all = []; let k = 0
  for (const c of CELLS) for (let y = 0; y < S / c; y++) for (let x = 0; x < S / c; x++, k += 85) {
    const s = out[k + 4] * out[k + 5]; if (s < SURE) continue
    const w = Math.exp(out[k + 2]) * c, h = Math.exp(out[k + 3]) * c
    all.push({ s, x: ((out[k] + x) * c - w / 2) / W, y: ((out[k + 1] + y) * c - h / 2) / H, w: w / W, h: h / H })
  }
  const keep = []; for (const b of all.sort((a, b) => b.s - a.s)) if (keep.every((o) => over(o, b) < 0.5)) keep.push(b)
  return keep
}

onmessage = async ({ data: { id, url, pic } }) => {
  try {
    const m = await load(url), r = Math.min(S / pic.width, S / pic.height)
    const { output } = await m.run({ images: new ort.Tensor('float32', planes(pic, r), [1, 3, S, S]) })
    postMessage({ id, boxes: people(output.data, pic.width * r, pic.height * r) })
  } catch (e) { postMessage({ id, error: String(e?.message ?? e) }) }
  pic.close?.()
}
