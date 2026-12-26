import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { NAMES } from '../data/names'
import { useStore } from '../store'

/** Fills while someone keeps zooming at the closest or widest view, then the journey moves on. */
export default function Gate() {
  const g = useStore((s) => s.gate)
  return (
    <AnimatePresence>
      {g && (
        <motion.div className="gate" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.16 }}>
          <span>{g.text}</span><i><u style={{ transform: `scaleX(${g.k})` }} /></i>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Only on slow lines: says that a state is on its way. */
export function Opening() {
  const id = useStore((s) => (s.state && s.ready !== s.state ? s.state : null)), [late, setLate] = useState(null)
  useEffect(() => { const t = setTimeout(() => setLate(id), id ? 450 : 0); return () => clearTimeout(t) }, [id])
  return id && late === id ? <div className="gate opening" role="status"><span>Opening {NAMES[id]}…</span><i><u /></i></div> : null
}
