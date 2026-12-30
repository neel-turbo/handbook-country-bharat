/**
 * Photos of a state, a district or a place.
 * Google does not let other sites show Google Images inside their pages, so Google gets a link, opened beside this window.
 * The photos shown inside the panel come from Wikimedia Commons, where they are free to use with credit. They are chosen by
 * source, not by name: see data/articles.js. Photos with people in them are left out, by their words here and by sight in people.js.
 */
import { NAMES, STATES } from '../data'
import { ARTICLES, subject } from '../data/articles'
import { put } from '../store'
import { look } from './people'
import { clean, districtTitle } from './wiki'

/** For Google: places whose name in the list is a description, or two sites in one. */
const LOOK = {
  'Shalimar and Nishat Bagh': ['Shalimar Bagh Srinagar', 'Nishat Bagh'], 'Hemis and Thiksey': ['Hemis Monastery', 'Thiksey Monastery'], 'Masrur': ['Masrur Temples'], 'Harappan finds of Sector 17': ['Harappan pottery'], 'Dudhni': ['Dudhni Silvassa'], 'Khanvel': ['Khanvel Silvassa'],
  'Amber and the hill forts': ['Amber Fort', 'Kumbhalgarh', 'Chittorgarh Fort'], 'Maratha military landscapes': ['Raigad Fort', 'Shivneri', 'Pratapgad'], 'Ajanta': ['Ajanta Caves'], 'Ellora': ['Ellora Caves'], 'Elephanta': ['Elephanta Caves'], 'Daulatabad (Devagiri)': ['Daulatabad Fort'],
  'Churches of Old Goa': ['Old Goa church'], 'Shantadurga and Mangeshi': ['Shanta Durga Temple', 'Mangeshi Temple'], 'Kanha and Bandhavgarh': ['Kanha National Park', 'Bandhavgarh'], 'Betla and Palamau': ['Betla National Park', 'Palamu Fort'], 'Parasnath (Shikharji)': ['Shikharji'],
  'Hundru and Dassam Falls': ['Hundru Falls', 'Dassam Falls'], 'Sun Temple, Konark': ['Konark Sun Temple'], 'Udayagiri and Dhauli': ['Udayagiri Caves', 'Dhauli'], 'Gaur and Pandua': ['Gour Malda', 'Adina Mosque'], 'Ross and Smith Islands': ['Ross and Smith Island'],
  'Araku and Borra Caves': ['Araku Valley', 'Borra Caves'], 'Kaziranga': ['Kaziranga National Park'], 'Manas': ['Manas National Park'], 'Charaideo Moidams': ['Charaideo'], 'Namdapha': ['Namdapha National Park'], 'Dimapur ruins': ['Kachari Ruins Dimapur'], 'Doyang': ['Doyang Reservoir'],
  'Phawngpui (Blue Mountain)': ['Phawngpui'], 'Old Udaipur': ['Bhubaneswari Temple Udaipur'],
}
const parts = (n) => LOOK[n] ?? (/ and /.test(n) ? n.split(/, | and /) : [clean(n).replace(/,/g, '').replace(/’/g, "'")])
/** The state as Google finds it best next to a place. */
const near = (id) => ({ kl: 'Kerala', dn: 'India' })[id] ?? NAMES[id]
const google = (q) => `https://www.google.com/search?udm=2&q=${encodeURIComponent(q)}`

/** What to show. `from` lists the sources, one group for each place, and `url` is the same subject on Google Images. */
export const ofState = (id) => ({ key: id, title: NAMES[id], from: ARTICLES[id].map((l) => l.map(subject)), each: 4, url: google(`${id === 'kl' ? 'Kerala' : NAMES[id]} places to visit`) })
export const ofPlace = (id, n) => ({ key: `${id}/${n}`, title: n, from: [ARTICLES[id][STATES[id].places.findIndex((p) => p[0] === n)].map(subject)], each: MAX, url: google(`${parts(n).join(' and ')} ${near(id)}`) })
export const ofDistrict = (id, d) => {
  const n = clean(d.n), s = d.x ? '' : near(id)
  return d.i ? { key: `${id}/${n}`, title: d.n, from: [[{ page: `${n} Island`, cat: `${n} Island` }, { words: [n, 'Lakshadweep'] }]], each: MAX, url: google(`${n} island Lakshadweep`) }
    : { key: `${id}/${n} district`, title: `${d.n} district`, district: districtTitle(d.n), state: id === 'kl' ? 'Kerala' : NAMES[id], each: MAX, url: google(`${n} district ${s} places to visit`.replace(/ +/g, ' ')) }
}

const MAX = 24
const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php', COMMONS = 'https://commons.wikimedia.org/w/api.php'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/* Two questions to Wikimedia at a time, and every question only once. */
const queue = [], known = new Map(); let busy = 0
const next = () => { if (busy < 2 && queue.length) { busy++; queue.shift()() } }
const turn = (f, first) => new Promise((ok, no) => { queue[first ? 'unshift' : 'push'](() => f().then(ok, no).finally(() => { busy--; next() })); next() })
async function get(url, tries = 3) {
  let why
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) }), j = r.ok ? await r.json() : null
    if (j && !j.error) return j.query ?? {}
    why = j?.error.code ?? r.status // a busy search answers with an error, often only for a moment
  } catch (e) { why = e.name }
  if (tries < 2) throw new Error(why)
  await wait(why === 429 ? 5000 : 1500); return get(url, tries - 1)
}
function ask(base, q, first) {
  const url = `${base}?format=json&formatversion=2&origin=*&action=query&${new URLSearchParams(q)}`
  if (!known.has(url)) { const p = turn(() => get(url), first); known.set(url, p); p.catch(() => known.delete(url)) }
  return known.get(url)
}

/** Things named after a place that are not the place: maps and papers, offices and events, and what is newer than this project looks at. */
const NOT = /\b(map|locator|location|logo|emblem|state seal|coat of arms|diagram|chart|stamps?|plan|flag|signature|census|pdf|sub-district|poster|banner|hoarding|signboard|sign ?board|notice|ticket|timetable|screenshot|minister|governor|president|admiral|air force|army|collector|commissioner|inaugurat\w*|laying|addressing|unveiling|meeting|ceremony|campaign|conference|workshop|edit-?a-?thon|wiki\w* (?:meetup|academy)|hospital|school|college|university|institute|classroom|office|collectorate|police|bus shelter|waiting shed|bus stand|bus stop|bus|train|locomotive|railways?|railway station|junction|airport|airstrip|aircraft|flyover|highway|expressway|elevated|toll|metro|ropeway|cable car|hotel|resort|mall|stadium|power plant|power station|pyres?|cremat\w*|funeral|corpse|dead body|food|dish|recipe|biryani|nh ?\d+)\b/i
/** People as the subject, and festivals, which are crowds. The photo itself is looked at as well; this only saves loading it. */
const WHO = /\b(girls?|boys?|m[ae]n|wom[ae]n|lad(?:y|ies)|child(?:ren)?|kids?|bab(?:y|ies)|people|persons?|tribals?|villagers?|tourists?|visitors?|devotees?|pilgrims?|worshippers?|crowds?|famil(?:y|ies)|friends?|couples?|brides?|selfie|portraits?|musicians?|artists?|artisans?|dancers?|dancing|singers?|actors?|actress|priests?|sadhus?|headhunters?|warriors?|vendors?|sellers?|shopkeepers?|farmers?|fisherm[ae]n|boatm[ae]n|soldiers?|students?|teachers?|teams?|procession|rally|parade|politicians?|wedding|festivals?|mela|utsav|aa?rti|puja|pooja|yatra|jayanti|purnima|kumbh|bath(?:e|ing)|holi|(?:dev ?)?d(?:ee|i)[pw]a[wv]al[iy]|celebrations?|prepar\w+)\b/i
const FILED = /\b(people|men|women|girls|boys|children|tourists|pilgrims|devotees|crowds|portraits?|sadhus|priests|dancers|musicians|politicians|processions?|selfies|weddings|maps of|railway stations|trains|locomotives|airports|buses|automobiles|events in|colleges|schools|hospitals)\b/i
/** Stone, bronze or painted figures look like people to a computer. */
const ART = /\b(sculptures?|statues?|reliefs?|bas-relief|carvings?|carved|idols?|murtis?|figur(?:e|ine)s?|terracotta|friezes?|panels?|murals?|frescos?|frescoes|paintings?|rock art|petroglyphs?|buddha|bahubali|gomm?ateshwara?|tirthankaras?|avalokiteshvara|maitreya|bodhisattva|nataraja|deit(?:y|ies)|gods?|goddess(?:es)?)\b/i

/** For the one picture on a district page: does its file name speak of the place? */
export const plain = (url) => { const n = decodeURIComponent(url.split('?')[0].split('/').pop()).replace(/^\d+px-/, '').replace(/_/g, ' '); return !/\.svg|\.png/i.test(n) && !NOT.test(n) && (ART.test(n) || !WHO.test(n)) }

const text = (h) => (h ? new DOMParser().parseFromString(h, 'text/html').body.textContent.trim().replace(/\s+/g, ' ') : '')
const has = (t, w) => new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu').test(t)
const INFO = { prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: 500, iiextmetadatafilter: 'Artist|LicenseShortName|Categories|ImageDescription|Assessments' }

/** Files from Wikimedia as photos, without those whose name or categories already say that they show something else. */
function photos(q, words) {
  return (q.pages ?? []).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).flatMap((p) => {
    const i = p.imageinfo?.[0], m = i?.extmetadata ?? {}, name = p.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/_/g, ' ')
    if (!i?.thumburl || !/\.(jpe?g|webp|tiff?)$/i.test(p.title) || i.width < 640 || i.width / i.height > 3 || i.width / i.height < 0.45 || name.length > 160) return []
    const cats = (m.Categories?.value ?? '').replace(/\|/g, ' | '), about = text(m.ImageDescription?.value), art = ART.test(name)
    if (NOT.test(name) || (!art && (WHO.test(name) || FILED.test(cats)))) return []
    if (words && !words.every((w) => has(`${name} ${cats} ${about}`, w))) return []
    return [{ id: p.title, name, art, good: /quality|featured|valued/i.test(m.Assessments?.value ?? ''), src: i.thumburl, big: i.responsiveUrls?.[2] ?? i.url, w: i.thumbwidth, h: i.thumbheight, page: i.descriptionurl, by: text(m.Artist?.value).slice(0, 80), lic: m.LicenseShortName?.value ?? '' }]
  })
}
const search = async (q, words) => photos(await ask(COMMONS, { generator: 'search', gsrnamespace: 6, gsrlimit: 40, gsrsearch: `${q} filetype:bitmap`, ...INFO }), words)
const files = async (names) => (names.length ? photos(await ask(COMMONS, { titles: names.slice(0, 50).map((n) => `File:${n}`).join('|'), ...INFO }, true)) : [])
/** Everything filed under a category and the ones below it, the best photos first. */
const under = async (cat, more = '') => (await search(`deepcat:"${cat}"${more}`)).sort((a, b) => b.good - a.good)
const source = (s) => (s.words ? search(s.words.map((w) => (/ /.test(w) ? `"${w}"` : w)).join(' '), s.words) : s.cat ? under(s.cat, s.not ? ` -${s.not}` : '') : Promise.resolve([]))

/** The picture at the head of each Wikipedia article, in the order asked for. */
async function heads(pages) {
  const q = await ask(WIKIPEDIA, { redirects: 1, prop: 'pageimages|pageprops', piprop: 'name', pilimit: 50, ppprop: 'disambiguation', titles: pages.join('|') }, true)
  const to = Object.fromEntries([...(q.normalized ?? []), ...(q.redirects ?? [])].map((r) => [r.from, r.to])), end = (t) => (to[t] ? end(to[t]) : t)
  return pages.map((t) => { const p = q.pages?.find((x) => x.title === end(t)); return p && !p.missing && !p.pageprops ? { title: p.title, img: p.pageimage?.replace(/_/g, ' ') } : null })
}
/** Every picture used in these articles. */
async function used(pages) {
  const q = await ask(WIKIPEDIA, { redirects: 1, prop: 'images', imlimit: 'max', titles: pages.join('|') })
  return files([...new Set((q.pages ?? []).flatMap((p) => p.images ?? []).map((i) => i.title.replace(/^File:/, '')).filter((n) => /\.(jpe?g|webp|tiff?)$/i.test(n)))])
}

/** One from each list in turn, and at most three of a series such as "Temple - 13", "Temple - 14". */
function mix(L) {
  const out = [], seen = new Set(), series = {}
  for (let i = 0; i < 40; i++) for (const l of L) {
    const p = l?.[i]; if (!p || seen.has(p.id)) continue
    seen.add(p.id)
    const k = p.name.toLowerCase().replace(/[^\p{L}\p{M}]+/gu, '').slice(0, 26)
    if ((series[k] = (series[k] ?? 0) + 1) <= 3) out.push(p)
  }
  return out
}

const done = new Map()
/**
 * Photos for a subject: first the picture of its Wikipedia article, then its own category on Wikimedia Commons, then the rest of the article.
 * Each one is looked at before it is shown. `part` gets the photos as they pass. Rejects only if nothing at all could be reached.
 */
export async function find(of, part, signal) {
  if (done.has(of.key)) return done.get(of.key)
  const out = [], spare = [], seen = new Set(), count = {}; let failed = 0, asked = 0
  const soft = async (p) => { asked++; try { return await p } catch { failed++; return [] } }
  const full = (p) => out.length >= MAX || (count[p.g] ?? 0) >= of.each

  /** Looks at the photos four at a time and passes them on in their order. */
  async function sift(list) {
    list = list.filter((p) => !seen.has(p.id) && seen.add(p.id)).slice(0, 60)
    const said = []; let i = 0, at = 0
    const work = async () => {
      while (i < list.length && !signal?.aborted) {
        const k = i++, p = list[k]
        if (full(p)) said[k] = 2
        else { const a = await look(p.src); p.src = a.src; said[k] = p.art && a.n < 4 ? 0 : a.level ?? 1 } // a statue or two is no crowd
        const was = out.length
        for (; said[at] != null; at++) { const q = list[at]; if (said[at] === 1) spare.push(q); else if (!said[at] && !full(q)) { count[q.g] = (count[q.g] ?? 0) + 1; out.push(q) } }
        if (out.length > was) part?.([...out])
      }
    }
    await Promise.all([work(), work(), work(), work()])
  }

  let from = of.from
  if (of.district) { // "Bilaspur district" is in two states, so the name with the state is tried first
    const [a, b] = await soft(heads([`${of.district}, ${of.state}`, of.district])), page = (a ?? b)?.title ?? of.district
    from = [[{ page, cat: page }]]
  }
  const all = from.flatMap((l, g) => l.map((s) => ({ ...s, g }))), pages = all.filter((s) => s.page)
  const tag = (l, g) => l.map((p) => ({ ...p, g }))

  // the pictures of the articles go first; the searches wait their turn, while those photos are already being looked at
  const lead = pages.length ? soft(heads(pages.map((s) => s.page))) : null
  const jobs = of.district ? [' fort', ' temple', ''].map((w) => soft(under(all[0].cat, w)).then((l) => tag(l, 0)))
    : (of.each === MAX ? all : all.filter((s, i) => all.findIndex((x) => x.g === s.g) === i)).map((s) => soft(source(s)).then((l) => tag(l, s.g)))
  if (lead) {
    const h = await lead, names = [...new Set(h.map((x) => x?.img).filter(Boolean))], by = names.length ? await soft(files(names)) : []
    await sift(pages.flatMap((s, i) => tag(by.filter((p) => p.id === `File:${h[i]?.img}`), s.g)))
  }
  await sift(mix(await Promise.all(jobs)))
  if (out.length < 12 && pages.length && of.each === MAX && !signal?.aborted) await sift(tag(await soft(used(pages.map((s) => s.page))), 0))
  if (out.length < 12 && of.district && !signal?.aborted) await sift(tag(await soft(search(`"${of.district}"`, [of.district.replace(/ district$/, ''), of.state])), 0))
  if (signal?.aborted) return out
  if (failed === asked) throw new Error('photos')
  for (const p of spare) if (out.length < 12) out.push(p) // too few without anyone: then also those with a small visitor or two
  if (!failed) done.set(of.key, out)
  return out
}

/** Can this page load photos at all? Some hosts block them, and then every photo link goes straight to Google Images. */
let asked
export const probe = () => (asked ??= fetch(`${COMMONS}?format=json&origin=*&action=query&meta=siteinfo&siprop=`, { signal: AbortSignal.timeout(8000) }).then((r) => put({ inside: r.ok })).catch(() => { asked = null }))

/** Google Images in a window along the right side of the screen. Without one the plain link opens a tab. */
export function beside(e, url) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || innerWidth < 900 || !matchMedia('(pointer: fine)').matches) return
  const w = Math.min(920, Math.round(screen.availWidth * 0.46)), left = (screen.availLeft ?? 0) + screen.availWidth - w
  let win = null; try { win = window.open(url, 'bharat-photos', `popup=yes,width=${w},height=${screen.availHeight},left=${left},top=${screen.availTop ?? 0}`) } catch { /* the link does it */ }
  if (win) { e.preventDefault(); win.focus?.() }
}
