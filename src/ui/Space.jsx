import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore, get } from '../store'
import { goEarth, pickPlanet, playIntro, skipToIndia, skipToSolar, stay, wholeSystem } from '../scene/journey'
import { PLANETS } from '../scene/planets'
import { live } from '../scene/Solar'
import { cosmos } from '../scene/rig'
import { track } from '../scene/labels'

const BHARAT = ['My Country Bharat', '& Its Cultures']
const TITLES = { solar: ['Our Solar System', 'One Sun, Eight Planets, Always Moving'], earth: ['Planet Earth', 'Our Home in Space'], india: BHARAT, state: BHARAT }
/** Top right: names the place in space, and the country once its map is open. */
export function Title() {
  const stage = useStore((s) => s.stage), t = TITLES[stage]
  return (
    <AnimatePresence mode="wait">
      {t && <motion.h1 key={t[0]} className={`title ${stage}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>{t[0]} <span>{t[1]}</span></motion.h1>}
    </AnimatePresence>
  )
}

export function SpaceHud() {
  const stage = useStore((s) => s.stage), caption = useStore((s) => s.caption), auto = useStore((s) => s.autoEarth), focus = useStore((s) => s.focus)
  const p = PLANETS.find((x) => x.id === focus)
  return (
    <div className="hud">
      {stage === 'solar' && PLANETS.map((x) => <PlanetName key={x.id} p={x} />)}
      <div className="caption" aria-live="polite">
        <AnimatePresence mode="wait">
          {caption && stage !== 'solar' && (
            <motion.div key={caption.h} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
              <h2>{caption.h}</h2>
              <p>{caption.p}</p>
            </motion.div>
          )}
          {stage === 'solar' && (
            <motion.div key={focus || 'solar'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <h2>{p ? p.n : 'Following the Sun'}</h2>
              {p ? p.f.map((f) => <p key={f}>{f}</p>) : <><p>The Sun races through the Milky Way at about 230 km a second. Its gravity carries all eight planets along.</p><p className="tipline">{auto ? 'Next stop Earth, in a few seconds.' : 'Click a planet to visit it. Drag to look around, scroll to zoom.'}</p></>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <nav className="controls" aria-label="Journey">
        {stage === 'bang' && <><button className="board" onClick={skipToIndia}>Skip to Bharat</button><button onClick={skipToSolar}>Skip to the planets</button></>}
        {stage === 'solar' && (
          <>
            <button className="board" onClick={goEarth}>Go to Earth</button>
            {auto && <button onClick={stay}>Stay here</button>}
            {focus && <button onClick={wholeSystem}>Whole system</button>}
            <button onClick={playIntro}>Replay the Big Bang</button>
          </>
        )}
        {stage === 'earth' && <button className="board" onClick={skipToIndia}>Skip to Bharat</button>}
      </nav>
    </div>
  )
}

function PlanetName({ p }) {
  const ref = useRef()
  const hot = useStore((s) => s.planet === p.id)
  useEffect(() => track(ref.current, (v) => (cosmos.orbits > 0.5 ? v.copy(live.p[p.id]).setY(live.p[p.id].y - p.r * 1.25) : null), { shy: true }), [p])
  return <button ref={ref} className={`planet ${hot ? 'hot' : ''} ${p.id}`} onClick={() => get().stage === 'solar' && pickPlanet(p.id)}><span>{p.n}</span></button>
}
