import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { put, useStore } from '../store'
import { beside, find } from '../lib/photos'
import { Arrow } from './India'

const Pic = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="1.5" /><circle cx="8.6" cy="9.8" r="1.7" /><path d="m3.5 17.5 5.2-4.6 3.4 2.9 3.6-3.8 4.8 4.6" /></svg>

/** Link to photos of a subject. Opens the panel inside the page where photos can load, and Google Images everywhere else. */
export function PhotoLink({ of, small }) {
  const inside = useStore((s) => s.inside), says = inside ? `Photos of ${of.title}` : `Photos of ${of.title} on Google Images, opens in a new tab`
  const go = (e) => { if (!inside || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); put({ photos: of }) }
  return <a className={small ? 'pic small' : 'pic'} href={of.url} target="_blank" rel="noopener noreferrer" aria-label={says} title={says} onClick={go}><Pic />{!small && <span>Photos</span>}</a>
}

/** Two columns, each photo under the shorter one, so that nothing already on the wall moves when more arrive. */
function columns(list) {
  const c = [[], []], h = [0, 0]
  list.forEach((p, i) => { const k = h[0] <= h[1] ? 0 : 1; c[k].push([p, i]); h[k] += p.h / p.w + 0.03 })
  return c
}

/** Photo panel. It slides over the information panel and leaves the map in view. */
export default function Photos({ of }) {
  const [list, setList] = useState(null), [busy, setBusy] = useState(true), [bad, setBad] = useState(false), [n, setN] = useState(0), [at, setAt] = useState(null), shut = useRef()
  useEffect(() => {
    const c = new AbortController(), on = () => !c.signal.aborted
    setList(null); setBad(false); setBusy(true)
    find(of, (l) => on() && setList(l), c.signal).then((l) => on() && setList(l)).catch(() => on() && setBad(true)).finally(() => on() && setBusy(false))
    return () => c.abort()
  }, [of, n])
  useEffect(() => { const was = document.activeElement; shut.current?.focus(); return () => was?.focus?.() }, [])
  const G = <a className="google" href={of.url} target="_blank" rel="noopener noreferrer" onClick={(e) => beside(e, of.url)}>See more on Google Images</a>
  return (
    <>
      <motion.div className="sheet photos" role="dialog" aria-label={`Photos of ${of.title}`} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween', duration: 0.42, ease: [0.22, 0.8, 0.2, 1] }}>
        <header><button ref={shut} className="up" onClick={() => put({ photos: null })}><Arrow />Close photos</button><h2>{of.title}</h2></header>
        {G}
        <p role="status">{!busy ? '' : list ? 'Looking at each photo first, to leave out those with people in them.' : 'Finding photos of the place itself.'}</p>
        {bad ? <p role="alert">The photos did not load. <button className="again" onClick={() => setN(n + 1)}>Try again</button>, or see them on Google Images.</p>
          : !list ? null
            : !list.length ? <p>Wikimedia Commons has no clear photo of this one yet. Google Images will have some.</p>
              : <>
                <div className="wall">{columns(list).map((c, k) => <ul key={k}>{c.map(([p, i]) => <li key={p.id}><button onClick={() => setAt(i)} aria-label={`Enlarge: ${p.name}`}><img src={p.src} width={p.w} height={p.h} alt={p.name} loading="lazy" onError={(e) => { e.currentTarget.closest('li').hidden = true }} /></button></li>)}</ul>)}</div>
                <p><small>From the page of each place on Wikipedia and Wikimedia Commons. Photos with people are left out by a check that runs in your browser and can miss one now and then. Choose a photo to see it large, with its maker and licence.</small></p>
              </>}
      </motion.div>
      {at != null && list?.[at] && <Viewer list={list} at={at} go={setAt} />}
    </>
  )
}

/** One photo, large, over the map. */
function Viewer({ list, at, go }) {
  const p = list[at], box = useRef(), step = (d) => go((at + d + list.length) % list.length)
  useEffect(() => { const was = document.activeElement; box.current.focus(); return () => was?.focus?.() }, [])
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); go(null) } else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1)
    }
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true)
  })
  return createPortal(
    <div className="viewer" ref={box} tabIndex={-1} role="group" aria-label="Large photo" onClick={(e) => e.target === e.currentTarget && go(null)}>
      <img key={p.id} src={p.big} alt={p.name} style={{ backgroundImage: `url("${p.src}")` }} />
      <div className="credit"><b>{p.name}</b><span>{p.by ? `Photo by ${p.by}` : 'Photo'}{p.lic ? `, ${p.lic}` : ''}, <a href={p.page} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a></span></div>
      <div className="seg"><button onClick={() => step(-1)}>Previous</button><button onClick={() => step(1)}>Next</button><button onClick={() => go(null)}>Close</button></div>
    </div>, document.body)
}
