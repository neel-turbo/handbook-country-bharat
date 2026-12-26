import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { put } from '../store'
import { REFERENCES, METHOD, CHECKED } from '../data/references'
import { MORE } from '../data/references2'
import { NAMES } from '../data'
import { wikiUrl } from '../lib/wiki'

const host = (u) => new URL(u).hostname.replace(/^www\./, '')
const SITES = new Set([...REFERENCES.flatMap((g) => g.items.flatMap((r) => [r.url, r.alt?.[1]])), ...MORE.flatMap((g) => g.items.map((r) => r[2]))].filter(Boolean).map(host)).size
const TOTAL = [...REFERENCES, ...MORE].reduce((a, g) => a + g.items.length, 0)

const A = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer noopener">{children}</a>

export default function References() {
  const box = useRef(), [q, setQ] = useState(''), t = q.trim().toLowerCase()
  const has = (...x) => !t || x.join(' ').toLowerCase().includes(t)
  const [main, more] = useMemo(() => [REFERENCES.map((g) => ({ ...g, items: g.items.filter((r) => has(g.g, r.t, r.by, r.url, r.use)) })), MORE.map((g) => ({ ...g, items: g.items.filter((r) => has(g.g, ...r)) }))].map((l) => l.filter((g) => g.items.length)), [t]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const was = document.activeElement; box.current.focus()
    const trap = (e) => { // keep the keyboard inside the window
      if (e.key !== 'Tab') return
      const f = box.current.querySelectorAll('a,button,input'), a = f[0], z = f[f.length - 1]
      if (e.shiftKey && (document.activeElement === a || document.activeElement === box.current)) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    addEventListener('keydown', trap); return () => { removeEventListener('keydown', trap); was?.focus?.() }
  }, [])
  return (
    <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && put({ refsOpen: false })}>
      <motion.section ref={box} tabIndex={-1} className="modal" role="dialog" aria-modal="true" aria-labelledby="refs-h" initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 30 }} transition={{ type: 'spring', damping: 26, stiffness: 260 }}>
        <header><h2 id="refs-h">References</h2><button onClick={() => put({ refsOpen: false })}>Close</button></header>
        <div className="body">
          <p className="lead">{TOTAL} sources from {SITES} websites, last checked {CHECKED}. Each entry says what this app took from it.</p>
          <input type="search" id="find-ref" placeholder="Find a source, topic or website" aria-label="Find a source, topic or website" value={q} onChange={(e) => setQ(e.target.value)} />
          {more.length > 0 && !t && <p className="note">The compact lists were read as the extracts that a search returned, not as whole pages. Many are study sites that repeat each other, so they confirm a fact rather than prove it.</p>}
          {more.map((g) => (
            <section key={g.g}><h3>{g.g}</h3>
              <ul className="compact">{g.items.map(([a, by, u, use]) => <li key={u}><A href={u}>{a}</A><cite>{by}</cite><p>{use}</p></li>)}</ul>
            </section>
          ))}
          {main.map((g) => (
            <section key={g.g}><h3>{g.g}</h3>
              <ul>{g.items.map((r) => (
                <li key={r.t}>
                  <A href={r.url}>{r.t}</A><cite>{r.by}</cite>
                  <p><b>Used for:</b> {r.use}</p>
                  {r.note && <p className="note">{r.note}</p>}
                  {r.alt && <p className="note"><A href={r.alt[1]}>{r.alt[0]}</A></p>}
                </li>
              ))}</ul>
            </section>
          ))}
          {!main.length && !more.length && <p>No source matches “{q}”.</p>}
          {!t && <section><h3>State write-ups and further reading</h3><p>{METHOD}</p>
            <ul className="more">{Object.values(NAMES).sort().map((x) => <li key={x}><A href={wikiUrl(x)}>{x}</A></li>)}</ul>
          </section>}
        </div>
      </motion.section>
    </motion.div>
  )
}
