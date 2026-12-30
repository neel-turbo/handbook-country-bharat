import { create } from 'zustand'

// Stages: 'bang' -> 'solar' -> 'earth' -> 'india' -> 'state'
export const useStore = create((set) => ({
  stage: 'bang',
  caption: null,
  planet: null, // hovered planet
  autoEarth: true, // fly to Earth by itself after a few seconds
  busy: false, // a camera flight is running
  mapReady: false,

  state: null, // selected state id
  hoverState: null,
  hoverDistrict: null, // index in the current map
  district: null, // selected district index (state view)
  section: null, // panel section to scroll to: { key, n }
  hoverModel: null,
  level: 'state', // what lifts on the country map: 'state' | 'district'
  layer: 'terrain', // colouring of districts in the state view

  season: 'winter',
  night: false,
  quality: new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('q') ?? 'high', // ?q=high|mid|low fixes it
  refsOpen: false,
  inside: false, // photos can load inside this page
  photos: null, // subject of the photo panel
  ready: null, // state whose own map is on stage
  gate: null, // { text, k } while someone zooms past a limit
  theme: 'names', // what the labels on the country map show
  era: null, // historic power painted on the country map
  set: (p) => set(p),
}))

/** Middle of each state on the country map, filled in once the map is loaded. */
export const centre = {}
export const get = useStore.getState
export const put = useStore.setState

export const reducedMotion =
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')
/** Files in /public resolve relative to the page, so the build can live in any folder. */
export const asset = (p) => `${import.meta.env.BASE_URL}${p}`
