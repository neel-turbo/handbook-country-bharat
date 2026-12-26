import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, put } from '../store'
import { backToSolar, openState } from '../scene/journey'
import { track } from '../scene/labels'
import { country, BASE, AMP } from '../scene/IndiaStage'
import { heightAt, uvOf } from '../lib/geo'
import { STATES, NAMES, UTS } from '../data'
import { ERAS } from '../data/life'
import { THEMES, themeOf } from '../data/themes'
import SeasonBar from './SeasonBar'
import Native from './Native'

export function IndiaHud() {
  const ready = useStore((s) => s.mapReady)
  return (
    <motion.div className="hud" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.6 }}>
      {ready && <Labels />}
      <button className="back" onClick={backToSolar}><Arrow /><span><i>Back to the </i>planets</span></button>
      <StateList />
      <Themes />
      <Board />
      <Eras />
      <div className="foot"><SeasonBar /><Level /></div>
      <button className="refs" onClick={() => put({ refsOpen: true })}>References</button>
      <ul className="facts" aria-label="Bharat at a glance">
        <li><b>30,000</b> years of rock painting</li><li><b>4,500</b> years since the Harappan cities</li><li><b>16</b> great realms in the Buddha’s day</li><li><b>45</b> World Heritage Sites</li><li><b>28</b> states</li><li><b>8</b> union territories</li>
      </ul>
    </motion.div>
  )
}

export const Arrow = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>

function Level() {
  const level = useStore((s) => s.level)
  return (
    <div className="seg" role="group" aria-label="What lifts under the pointer">
      {[['state', 'States'], ['district', 'Districts']].map(([k, n]) => <button key={k} aria-pressed={level === k} onClick={() => put({ level: k })}>{n}</button>)}
    </div>
  )
}

/** Names on the map. Small territories get a dot that can be clicked. */
function Labels() {
  const list = country.data?.meta.states ?? []
  return list.map((s, i) => <Label key={s.id} s={s} i={i} />)
}
const LEFT = new Set(['tr', 'ml', 'ga', 'dn', 'ld'])
const NUDGE = { dl: [0, 0], ch: [0, 0], hr: [-0.25, -0.2], uk: [0.25, 0.15], kl: [0.1, 0.55], up: [0.9, -0.1], tn: [0, 1.1], ka: [-0.2, -1], tr: [-0.2, 0], ga: [-0.55, 0], sk: [0, 0.25], pb: [-1.55, 0.1], as: [-0.9, 0.95], la: [0.1, 1.15], jk: [-0.9, 1.05], uk: [1.35, 0.25], br: [1.5, 0.1], ar: [-0.6, 0.1] }
const BELOW = new Set(['up', 'rj', 'wb', 'od', 'mp', 'mh', 'tg', 'ka', 'tn', 'ap', 'kl', 'cg'])
function Label({ s }) {
  const ref = useRef(), hot = useStore((q) => q.hoverState === s.id)
  const small = s.r < 0.42, theme = useStore((q) => q.theme), t = theme !== 'names' && themeOf(theme, s.id)
  useEffect(() => {
    const [nx, ny] = NUDGE[s.id] || [0, 0], m = country.at[s.id]; let x = s.l[0] + nx, y = s.l[1] + ny
    if (m && BELOW.has(s.id) && Math.abs(m[0] - x) < m[2] + 1.1 && y > m[1] - m[2] - 0.3 && y < m[1] + 2.2) { x = m[0]; y = m[1] - m[2] - 0.42 } // below its landmark, never across it
    const h = BASE + heightAt(...uvOf(x, y)) * AMP, q = s.d[0], a = country.lift.image.data
    return track(ref.current, (v) => v.set(x, h + a[q * 4] + 0.05, -y))
  }, [s])
  return (
    <button ref={ref} tabIndex={-1} className={`mark ${small ? 'dot' : ''} ${LEFT.has(s.id) ? 'left' : ''} ${s.id === 'ch' ? 'mute' : ''} ${t ? 'themed' : ''} ${hot ? 'hot' : ''}`} onPointerEnter={() => put({ hoverState: s.id, hoverDistrict: s.d[0] })} onClick={() => openState(s.id)}>
      <span>{t ? t[2] : s.n === 'Dadra and Nagar Haveli and Daman and Diu' ? 'DNH and DD' : s.n.replace(' and Nicobar Islands', ' and Nicobar')}</span>
    </button>
  )
}

/** The hovered state, lettered like a railway station board. */
function Board() {
  const id = useStore((s) => s.hoverState), di = useStore((s) => s.hoverDistrict), level = useStore((s) => s.level)
  const theme = useStore((q) => q.theme), eraId = useStore((q) => q.era), era = theme === 'rule' && ERAS.find((e) => e.id === eraId), t = id && theme !== 'names' ? themeOf(theme, id) : null
  const s = STATES[id], dn = level === 'district' && di != null ? country.data?.meta.d[di]?.n : null
  return (
    <div className="boardslot" aria-live="polite">
      <AnimatePresence mode="wait">
        {s ? (
          <motion.div key={id} className="station" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ duration: 0.2 }}>
            {s.native[1] !== 'latn' && <Native text={s.native[0]} lang={s.native[1]} fit={false} />}
            <b>{NAMES[id]}</b>
            {t ? <p><em>{t[0]}</em> {t[1]}</p> : <p>{dn ? `${dn} district` : s.line}</p>}
          </motion.div>
        ) : era ? (
          <motion.div key={era.id} className="station era" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} transition={{ duration: 0.2 }}>
            <b>{era.n}, {era.y}</b><p>{era.who}</p><p>Seat of power: {era.seat}</p><small>Strong colour: largely inside. Pale: partly, briefly or as tributaries. Drawn on today’s borders, so edges are approximate.</small>
          </motion.div>
        ) : (
          <motion.p key="hint" className="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>Move over the map to lift a state. Click it to go inside.</motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Chooses what the labels on the country map say. */
function Themes() {
  const theme = useStore((s) => s.theme), [on, setOn] = useState(false)
  return (
    <div className={`layers themes ${on ? 'on' : ''}`}>
      <button className="toggle" aria-expanded={on} onClick={() => setOn(!on)}>Map shows: <b>{THEMES.find((t) => t.id === theme).n}</b></button>
      {on && <ul>{THEMES.map((t) => <li key={t.id}><button aria-pressed={t.id === theme} onClick={() => { put({ theme: t.id, era: null }); setOn(false) }}>{t.n}</button></li>)}</ul>}
    </div>
  )
}

/** Time strip: how far some great powers reached. */
function Eras() {
  const theme = useStore((s) => s.theme), era = useStore((s) => s.era)
  if (theme !== 'rule') return null
  return (
    <motion.div className="eras" role="group" aria-label="Show the reach of a historic power" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      {ERAS.map((e) => <button key={e.id} aria-pressed={era === e.id} style={{ '--e': e.c }} onClick={() => put({ era: era === e.id ? null : e.id })}><b>{e.n}</b><small>{e.y}</small></button>)}
    </motion.div>
  )
}

function StateList() {
  const [on, setOn] = useState(false), [q, setQ] = useState('')
  const box = useRef()
  const all = useMemo(() => Object.entries(NAMES).sort((a, b) => a[1].localeCompare(b[1])), [])
  const hits = all.filter(([id, n]) => (n + STATES[id].native[0] + STATES[id].cap).toLowerCase().includes(q.trim().toLowerCase()))
  useEffect(() => { if (on) box.current?.focus() }, [on])
  const row = ([id, n]) => <li key={id}><button onPointerEnter={() => put({ hoverState: id, hoverDistrict: null })} onFocus={() => put({ hoverState: id, hoverDistrict: null })} onClick={() => openState(id)}>{n}</button></li>
  return (
    <div className={`finder ${on ? 'on' : ''}`}>
      <button className="toggle" aria-expanded={on} onClick={() => { setOn(!on); setQ('') }}>{on ? 'Close list' : 'Find a state'}</button>
      {on && (
        <div className="drawer">
          <input ref={box} id="find-state" type="search" placeholder="Name, script or capital" aria-label="Find a state by name, script or capital" value={q} onChange={(e) => setQ(e.target.value)} />
          <h3>States</h3><ul>{hits.filter(([id]) => !UTS.includes(id)).map(row)}</ul>
          <h3>Union territories</h3><ul>{hits.filter(([id]) => UTS.includes(id)).map(row)}</ul>
          {!hits.length && <p>No state matches “{q}”. Try a shorter spelling.</p>}
        </div>
      )}
    </div>
  )
}
