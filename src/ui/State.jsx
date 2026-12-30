import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { get, put, useStore } from '../store'
import { closeState } from '../scene/journey'
import { open } from '../scene/StateStage'
import { track } from '../scene/labels'
import { STATES, NAMES, CENSUS, SEASONS, LAYERS, textOn } from '../data'
import { LIFE } from '../data/life'
import { HOMES, ORIGINS } from '../data/homes'
import { patternUrl } from '../lib/pattern'
import { clean, districtTitle, summary, wikiUrl } from '../lib/wiki'
import { Arrow } from './India'
import { ofDistrict, ofPlace, ofState, plain, probe } from '../lib/photos'
import Photos, { PhotoLink } from './Photos'
import SeasonBar from './SeasonBar'
import Native from './Native'

const fmt = (n) => n.toLocaleString('en-IN')
const SECTIONS = [['about', 'About'], ['people', 'People'], ['food', 'Food'], ['places', 'Places'], ['dance', 'Dance'], ['martial', 'Martial arts'], ['crops', 'Fruit and crops'], ['rule', 'Kingdoms'], ['dress', 'Dress'], ['build', 'Buildings'], ['wild', 'Wildlife'], ['season', 'Seasons'], ['arts', 'Arts'], ['past', 'History'], ['districts', 'Districts']]

export function StateHud() {
  const id = useStore((s) => s.state), [last, setLast] = useState(id)
  useEffect(() => { if (id) setLast(id) }, [id])
  const key = id || last, S = STATES[key], di = useStore((s) => s.district), pics = useStore((s) => s.photos)
  useEffect(() => { probe(); return () => put({ photos: null }) }, [id])
  const style = { '--g': S.pal[0], '--i': S.pal[1], '--a': S.pal[2], '--on': textOn(S.pal[2]), '--weave': `url(${patternUrl(key, S)})` }
  return (
    <div className="hud state" style={style}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.3 }}>
        <button className="back" onClick={closeState}><Arrow /><span><i>Back to </i>Bharat</span></button>
        <div className="tools"><Layers /><Cast /></div>
        <Legend />
        <div className="foot"><SeasonBar /></div>
        <Toys />
        <Tip />
      </motion.div>
      <motion.aside className="panel" aria-label={`${NAMES[key]}: information`} initial={{ x: '105%' }} animate={{ x: 0 }} exit={{ x: '105%' }} transition={{ type: 'tween', duration: 0.75, ease: [0.22, 0.8, 0.2, 1], delay: 0.35 }}>
        <div className="selvedge" aria-hidden="true" />
        <div inert={!!pics}>
          <AnimatePresence mode="wait" initial={false}>
            {di != null ? <District key={`d${di}`} id={key} i={di} /> : <Sheet key={key} id={key} S={S} />}
          </AnimatePresence>
        </div>
        <AnimatePresence>{pics && <Photos key="photos" of={pics} />}</AnimatePresence>
      </motion.aside>
    </div>
  )
}

function Sheet({ id, S }) {
  const box = useRef(), view = useStore((s) => s.viewing), go = useStore((s) => s.section)
  const c = CENSUS[id], X = LIFE[id]
  useEffect(() => { box.current.scrollTop = 0; put({ viewing: 'about' }); return () => put({ viewing: null }) }, [id])
  useEffect(() => { // which section is being read: its 3D objects step forward on the map
    const el = box.current
    const on = () => { let k = 'about'; for (const [s] of SECTIONS) { const n = el.querySelector(`#s-${s}`); if (n && n.offsetTop - el.scrollTop < 190) k = s } if (el.scrollTop + el.clientHeight > el.scrollHeight - 8) k = 'districts'; if (get().viewing !== k) put({ viewing: k }) }
    el.addEventListener('scroll', on, { passive: true }); return () => el.removeEventListener('scroll', on)
  }, [id])
  const jump = (k) => { const n = box.current.querySelector(`#s-${k}`); if (n) box.current.scrollTo({ top: n.offsetTop - 62, behavior: 'smooth' }) }
  useEffect(() => { if (go) jump(go.key === 'dress' ? 'dress' : go.key) }, [go])
  const nav = useRef()
  useEffect(() => { const b = nav.current?.querySelector('[aria-current=true]'); if (b) nav.current.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }) }, [view])
  return (
    <motion.div ref={box} className="sheet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      <header>
        {S.native[1] !== 'latn' && <Native text={S.native[0]} lang={S.native[1]} />}
        <h2>{NAMES[id]}</h2>
        <p className="line">{S.line}</p>
        <PhotoLink of={ofState(id)} />
      </header>
      <nav ref={nav} className="tabs" aria-label="Sections">{SECTIONS.map(([k, n]) => <button key={k} aria-current={view === k} onClick={() => jump(k)}>{n}</button>)}</nav>

      <section id="s-about">
        <dl className="key">
          <div><dt>Capital</dt><dd>{S.cap}</dd></div>
          <div><dt>Area</dt><dd>{fmt(S.area)} km²{(id === 'jk' || id === 'la') && <small> under Indian administration</small>}</dd></div>
          <div><dt>People (2011)</dt><dd>{fmt(c.pop)}</dd></div>
          <div><dt>Literacy (2011)</dt><dd>{S.lit}%{id === 'jk' && <small> with Ladakh</small>}</dd></div>
          <div><dt>Women per 1,000 men</dt><dd>{fmt(c.sr)}</dd></div>
        </dl>
        <p><b>Known of old as</b> {ORIGINS[id][0]}.</p>
        <p><b>First people.</b> {ORIGINS[id][1]}.</p>
        <p><b>The name.</b> {S.mean}</p>
        <p><b>Rivers and heights.</b> {X.w}</p>
        <p><b>The cloth under the map.</b> {S.cloth}.</p>
      </section>

      <section id="s-people"><h3>People and languages</h3>
        <p>{S.ppl}</p>
        <h4>Communities and peoples</h4>
        <ul className="run">{S.com.map((x) => <li key={x}>{x}</li>)}</ul>
        <div className="bars">
          <Bar n="Scheduled Castes" v={c.sc} /><Bar n="Scheduled Tribes" v={c.st} />
          <small>Share of population, Census 2011. It published no count for other castes.</small>
        </div>
        <div className="hello"><Native as="span" text={S.lang.hi[0]} lang={S.native[1]} /><small>{S.lang.hi[1]}</small></div>
        <dl className="rows">
          <div><dt>Official</dt><dd>{S.lang.off.join(', ')}</dd></div>
          <div><dt>Also spoken</dt><dd>{S.lang.also.join(', ')}</dd></div>
          <div><dt>Written in</dt><dd>{S.lang.script}</dd></div>
        </dl>
      </section>

      <Items id="food" h="Food" list={S.food} />
      <Items id="places" h="Places to visit" list={S.places} pic={(n) => <PhotoLink of={ofPlace(id, n)} />} />

      <Items id="dance" h="Dance" list={X.d}><h4>Instruments</h4><ul className="run">{X.i.map((x) => <li key={x}>{x}</li>)}</ul></Items>
      <Items id="martial" h="Martial arts and traditional sports" list={X.a} />
      <Items id="crops" h="Fruit, vegetables and where they grow" list={X.c} lead={X.g} />

      <section id="s-rule"><h3>Kingdoms and rulers</h3>
        <ol className="realm">{X.r.map(([n, y, who, seat]) => <li key={n}><b>{n}</b><i>{y}</i><span>{who}</span><small>{seat}</small></li>)}</ol>
      </section>

      <section id="s-dress"><h3>Clothes and ornaments</h3>
        <dl className="rows"><div><dt>Women</dt><dd>{S.dress.w}</dd></div><div><dt>Men</dt><dd>{S.dress.m}</dd></div></dl>
        <h4>Ornaments and accessories</h4><ul className="run">{S.dress.o.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <Homes H={HOMES[id]} />

      <section id="s-wild"><h3>Animals and biodiversity</h3>
        <dl className="key"><div><dt>State animal</dt><dd>{S.wild.a}</dd></div><div><dt>State bird</dt><dd>{S.wild.b}</dd></div><div><dt>State flower</dt><dd>{S.wild.f}</dd></div><div><dt>State tree</dt><dd>{S.wild.t}</dd></div></dl>
        <p>{S.wild.note}</p><h4>Protected areas</h4><ul className="run">{S.wild.parks.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <Climate S={S} />

      <section id="s-arts"><h3>Arts, crafts and festivals</h3>
        <dl className="items">{S.arts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        <h4>Festivals and fairs</h4><ul className="run">{S.fest.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section id="s-past"><h3>History</h3><ol className="past">{S.hist.map(([a, b]) => <li key={a + b}><b>{a}</b><span>{b}</span></li>)}</ol>
        <h4>People to know</h4><dl className="rows">{X.p.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>

      <DistrictList />
      <footer><a href={wikiUrl(NAMES[id])} target="_blank" rel="noreferrer noopener">Read about {NAMES[id]} on Wikipedia</a><button onClick={() => put({ refsOpen: true })}>See all references</button></footer>
    </motion.div>
  )
}

/** Buildings and materials: how people used to make their homes. */
const Homes = ({ H }) => (
  <section id="s-build"><h3>Buildings and materials</h3>
    <h4>Old homes</h4><dl className="items">{H.h.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    <h4>How they were built</h4><ol className="steps">{H.how.map((x) => <li key={x}>{x}</li>)}</ol>
    <h4>What they used</h4><dl className="rows mats">{H.mat.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    <p><b>Why it worked.</b> {H.why}</p>
    <p><b>Great buildings of old.</b> {H.old}</p>
  </section>
)
const Items = ({ id, h, list, lead, pic, children }) => (
  <section id={`s-${id}`}><h3>{h}</h3>{lead && <p>{lead}</p>}<dl className="items">{list.map(([a, b, u]) => <div key={a} className={pic && 'has-pic'}><dt>{a}{u ? <em>World Heritage</em> : null}</dt><dd>{b}</dd>{pic && <dd className="act">{pic(a)}</dd>}</div>)}</dl>{children}</section>
)
const Bar = ({ n, v, max = 100, u = '%', avg }) => (
  <div className="bar"><span>{n}</span><b>{typeof v === 'number' ? fmt(v) : v}{u}</b><i><u style={{ width: `${Math.max(0.5, Math.min(100, (v / max) * 100))}%` }} />{avg != null && <s style={{ left: `${Math.min(100, (avg / max) * 100)}%` }} />}</i></div>
)

function Climate({ S }) {
  const season = useStore((s) => s.season), [place, ...q] = S.cl
  const lo = -15, hi = 45, x = (t) => ((t - lo) / (hi - lo)) * 100, mx = Math.max(...q.map((r) => r[2]))
  return (
    <section id="s-season"><h3>Weather through the year</h3>
      <p>Typical days in {place}. Choose a season to see it on the map.</p>
      <div className="clim">
        {SEASONS.map((s, i) => { const [a, b, r] = q[i]; return (
          <button key={s.id} aria-pressed={season === s.id} onClick={() => put({ season: s.id })}>
            <span><b>{s.n}</b><small>{s.m}</small></span>
            <i className="temp"><u style={{ left: `${x(a)}%`, width: `${x(b) - x(a)}%` }} /><em style={{ left: `${x(a)}%` }} className="lo">{a}°</em><em style={{ left: `${x(b)}%` }}>{b}°</em></i>
            <i className="wet"><u style={{ width: `${Math.max(1, (r / mx) * 100)}%` }} /><em>{fmt(r)} mm</em></i>
          </button>) })}
        <small>Average night low to day high in °C, and total rain for the season. Rounded normals.</small>
      </div>
    </section>
  )
}

/** All districts, with the product each one is known for. Two-way link with the map. */
function DistrictList() {
  const sid = useStore((s) => s.state), n = useStore((s) => s.toys), hover = useStore((s) => s.hoverDistrict), [q, setQ] = useState('')
  const list = useMemo(() => (open.d ? open.d.meta.d.map((d, i) => ({ ...d, i })).sort((a, b) => a.n.localeCompare(b.n)) : []), [n, open.d?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const hits = list.filter((d) => d.n.toLowerCase().includes(q.trim().toLowerCase())), isl = list[0]?.i != null && open.d?.meta.d[0].i === 1
  return (
    <section id="s-districts"><h3>{isl ? 'Islands' : 'Districts'}</h3>
      <p>{isl ? 'All islands form one district. They are drawn larger than life so that they can be seen.' : `${list.length} on this map, each with a product from the national One District One Product list. Choose one for its census figures, or the picture beside it for photos.`}</p>
      {list.length > 12 && <input type="search" id="find-district" placeholder="Find a district" aria-label="Find a district" value={q} onChange={(e) => setQ(e.target.value)} />}
      <ul className="dlist">{hits.map((d) => <li key={d.i}><button className={hover === d.i ? 'hot' : ''} onPointerEnter={() => put({ hoverDistrict: d.i })} onPointerLeave={() => put({ hoverDistrict: null })} onClick={() => put({ district: d.i })}><b>{clean(d.n)}</b><span>{d.o?.[0] ?? ''}</span></button><PhotoLink of={ofDistrict(sid, open.d.meta.d[d.i])} small /></li>)}</ul>
      {!hits.length && list.length > 0 && <p>No district matches “{q}”.</p>}
    </section>
  )
}

function District({ id, i }) {
  const d = open.d?.meta.d[i], [w, setW] = useState(undefined), c = CENSUS[id]
  const title = d ? (d.i ? `${d.n} Lakshadweep` : districtTitle(d.n)) : ''
  useEffect(() => { let on = true; setW(undefined); if (title) summary(title).then((x) => on && setW(x)); return () => { on = false } }, [title])
  const all = useMemo(() => (open.d ? open.d.meta.d.filter((x) => x.c) : []), [i]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null
  const avg = (k) => { const p = all.reduce((a, x) => a + x.c[0], 0); return all.reduce((a, x) => a + x.c[k] * x.c[0], 0) / p }
  return (
    <motion.div className="sheet" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
      <header><button className="up" onClick={() => put({ district: null })}><Arrow />All of {NAMES[id]}</button><h2>{d.n}</h2><p className="line">{d.i ? 'Island' : 'District'} in {NAMES[id]}{d.a ? `, ${fmt(d.a)} km² on this map` : ''}</p><PhotoLink of={ofDistrict(id, d)} /></header>
      {d.o && <section><h3>Known for</h3><ul className="known">{d.o.map((x) => <li key={x}>{x}</li>)}</ul><small>One District One Product list, August 2025</small></section>}
      {d.c ? (
        <section><h3>Census 2011</h3>
          {d.p && <p className="note">This district was created after 2011. The figures are for {d.p}, the district it was mostly carved from.</p>}
          {d.w && <p className="note">New districts were later carved out of it. The figures cover its larger 2011 area.</p>}
          <dl className="key"><div><dt>People</dt><dd>{fmt(d.c[0])}</dd></div><div><dt>People per km²</dt><dd>{fmt(d.c[1])}</dd></div><div><dt>Women per 1,000 men</dt><dd>{fmt(d.c[2])}</dd></div></dl>
          <div className="bars">
            <Bar n="Literate, all ages" v={d.c[3]} avg={avg(3)} /><Bar n="Urban households" v={d.c[6]} avg={avg(6)} /><Bar n="Scheduled Castes" v={d.c[4]} avg={avg(4)} /><Bar n="Scheduled Tribes" v={d.c[5]} avg={avg(5)} />
            <small>The thin mark is the average for {NAMES[id]}.</small>
          </div>
          <p>{rank(all, d)}</p>
        </section>
      ) : d.x ? <section><p>No Indian census has been taken here. The area is claimed by India and administered by Pakistan.</p></section> : d.i ? <section><p>{fmt(c.pop)} people lived on all the islands together in 2011.</p></section> : null}
      <section><h3>From Wikipedia</h3>
        {w === undefined && <p>Loading the summary…</p>}
        {w && <>{w.img && plain(w.img) && <img src={w.img} alt="" loading="lazy" />}<p>{w.text}</p></>}
        <p><a href={w?.url || wikiUrl(title)} target="_blank" rel="noreferrer noopener">{w ? 'Read the full article' : `Open the Wikipedia article on ${clean(d.n)}`}</a></p>
      </section>
    </motion.div>
  )
  function rank(a, x) {
    if (a.length < 4) return null
    const r = (k) => a.filter((z) => z.c[k] > x.c[k]).length + 1, o = (n) => (n === 1 ? '' : n === 2 ? 'second ' : n === 3 ? 'third ' : `${n}th `)
    return `By 2011 figures it is the ${o(r(1))}most densely populated of ${a.length} districts on this map, and the ${o(r(3))}most literate.`
  }
}

function Layers() {
  const layer = useStore((s) => s.layer), [on, setOn] = useState(false), L = LAYERS.find((l) => l.id === layer)
  return (
    <div className={`layers ${on ? 'on' : ''}`}>
      <button className="toggle" aria-expanded={on} onClick={() => setOn(!on)}>Colour districts by: <b>{L.n}</b></button>
      {on && <ul>{LAYERS.map((l) => <li key={l.id}><button aria-pressed={l.id === layer} onClick={() => { put({ layer: l.id }); setOn(false) }}>{l.n}</button></li>)}</ul>}
    </div>
  )
}

/** Colour scale of the chosen data, top right under the heading. */
function Legend() {
  const layer = useStore((s) => s.layer), r = useStore((s) => s.range), L = LAYERS.find((l) => l.id === layer)
  if (L.i == null) return null
  if (!r) return <div className="legend"><b>{L.n}</b><small>No separate figures here. The 2011 census counts these islands as one district.</small></div>
  return (
    <motion.div key={layer} className="legend" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      <b>{L.n}</b>
      {r[0] === r[1] ? <><i style={{ background: r[3] }} /><span>{fmt(r[0])}{L.u}</span><small>One figure for the whole territory, Census 2011</small></>
        : <><i style={{ background: `linear-gradient(90deg,${r[2]},${r[3]} 55%,${r[4]})` }} /><span>{fmt(r[0])}{L.u}</span><span>{fmt(r[1])}{L.u}</span><small>Districts shaded by rank, Census 2011</small></>}
    </motion.div>
  )
}

/** Which 3D objects stand on the map. It moves the panel to the matching chapter, and the panel moves it. */
function Cast() {
  const life = useStore((s) => s.viewing === 'dance' || s.viewing === 'martial' || s.viewing === 'crops')
  const go = (key) => put({ district: null, section: { key, n: Date.now() } })
  return (
    <div className="seg cast" role="group" aria-label="3D objects on the map">
      <button aria-pressed={!life} onClick={() => go('about')}>Landmarks</button><button aria-pressed={life} onClick={() => go('dance')}>Folk dance, crops and fighting styles</button>
    </div>
  )
}

/** Name tags of the 3D objects. */
function Toys() {
  const n = useStore((s) => s.toys), id = useStore((s) => s.state)
  return n && id && n.startsWith(id) ? open.points.map((p) => <Tag key={n + p.i} p={p} />) : null
}
function Tag({ p }) {
  const ref = useRef(), hot = useStore((s) => s.hoverModel === p.i), here = useStore((s) => s.viewing === p.section)
  useEffect(() => track(ref.current, (v) => v.set(p.x, p.z + p.h + (p.lift ?? 0) + 0.16, -p.y), { tag: true }), [p])
  return <span ref={ref} className={`tag ${hot ? 'hot' : here ? 'here' : ''}`}><span>{p.label}</span></span>
}

function Tip() {
  const i = useStore((s) => s.hoverDistrict), at = useStore((s) => s.pointer), layer = useStore((s) => s.layer), m = useStore((s) => s.hoverModel), d = i != null && m == null ? open.d?.meta.d[i] : null
  if (!d || !at) return null
  const L = LAYERS.find((l) => l.id === layer)
  return (
    <div className="tip" style={{ transform: `translate(${Math.min(at[0] + 18, innerWidth - 260)}px,${at[1] + 18}px)` }}>
      <b>{d.n}</b>{d.o && <span>{d.o.join(', ')}</span>}{L.i != null && d.c ? <span>{L.n}: {fmt(d.c[L.i])}{L.u}</span> : d.c && !d.p ? <span>{fmt(d.c[0])} people in 2011</span> : null}
    </div>
  )
}
