/** Live summary from Wikipedia (text CC BY-SA 4.0). Returns null when offline or blocked. */
const cache = new Map()
const FIX = { 'Bengaluru South': 'Ramanagara', 'S.A.S. Nagar': 'Sahibzada Ajit Singh Nagar' }
export const clean = (n) => n.replace(/\s*\(.*\)/, '')
export function districtTitle(name) { const n = clean(name); return `${FIX[n] || n} district` }
export async function summary(title) {
  if (cache.has(title)) return cache.get(title)
  const p = (async () => {
    try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 6000)
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`, { signal: c.signal }); clearTimeout(t)
      if (!r.ok) return null
      const j = await r.json()
      return j.type === 'disambiguation' ? null : { text: j.extract, img: j.thumbnail?.source, url: j.content_urls?.desktop?.page }
    } catch { return null }
  })()
  cache.set(title, p); return p
}
export const wikiUrl = (t) => `https://en.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`
