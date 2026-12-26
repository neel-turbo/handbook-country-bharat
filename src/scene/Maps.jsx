import World from './World'
import IndiaStage from './IndiaStage'
import StateStage from './StateStage'

/** Everything after the globe. Loaded in the background while the intro plays. */
export default function Maps() {
  return (
    <>
      <World />
      <IndiaStage />
      <StateStage />
    </>
  )
}
