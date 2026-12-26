import * as THREE from 'three'

/**
 * Tiling noise baked once into a texture, so that map pixels cost a few lookups instead of
 * hundreds of hash steps. r = layered noise (32 cells), g = fine noise (64 cells), b,a = slope of g.
 */
const N = 512
let tex
export function grain() {
  if (tex) return tex
  const rnd = new Float32Array(65536); let s = 7
  for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; rnd[i] = s / 4294967296 }
  const layer = (cells, seed) => {
    const out = new Float32Array(N * N), at = (x, y) => rnd[((((y + cells) % cells) * 131 + ((x + cells) % cells)) * 17 + seed * 977) & 65535], q = cells / N
    for (let j = 0; j < N; j++) {
      const y = j * q, y0 = y | 0, fy = y - y0, v = fy * fy * (3 - 2 * fy)
      for (let i = 0; i < N; i++) { const x = i * q, x0 = x | 0, fx = x - x0, u = fx * fx * (3 - 2 * fx), a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1); out[j * N + i] = a + (b - a) * u + (c - a + (a - b - c + d) * u) * v }
    }
    return out
  }
  const f = [32, 64, 128, 256].map((c, i) => layer(c, i + 1)), g = layer(64, 9), px = new Uint8Array(N * N * 4), byte = (x) => Math.max(0, Math.min(255, x * 255 + 0.5))
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, w = (a) => (a + N) % N
    px[k * 4] = byte(0.5 * f[0][k] + 0.25 * f[1][k] + 0.125 * f[2][k] + 0.0625 * f[3][k])
    px[k * 4 + 1] = byte(g[k])
    px[k * 4 + 2] = byte(0.5 + 0.5 * (g[j * N + w(i + 1)] - g[j * N + w(i - 1)])); px[k * 4 + 3] = byte(0.5 + 0.5 * (g[w(j + 1) * N + i] - g[w(j - 1) * N + i]))
  }
  tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat, THREE.UnsignedByteType)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 1; tex.needsUpdate = true
  return tex
}
