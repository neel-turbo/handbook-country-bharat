import { put, useStore } from '../store'
import { SEASONS } from '../data'

export default function SeasonBar() {
  const season = useStore((s) => s.season), night = useStore((s) => s.night)
  return (
    <>
      <div className="seg" role="group" aria-label="Season">
        {SEASONS.map((s) => <button key={s.id} aria-pressed={season === s.id} title={s.m} onClick={() => put({ season: s.id })}>{s.n}</button>)}
      </div>
      <div className="seg" role="group" aria-label="Time of day">
        <button aria-pressed={!night} onClick={() => put({ night: false })}>Day</button>
        <button aria-pressed={night} onClick={() => put({ night: true })}>Night</button>
      </div>
    </>
  )
}
