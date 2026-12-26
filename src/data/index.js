import north from './states/north'
import west from './states/west'
import east from './states/east'
import south from './states/south'
import northeast from './states/northeast'

export const STATES = { ...north, ...west, ...east, ...south, ...northeast }
/** Census of India 2011, summed from district tables: population, sex ratio, SC %, ST %. */
export { default as CENSUS } from './statecensus.json'
export { NAMES } from './names'
export const UTS = ['an', 'ch', 'dl', 'dn', 'jk', 'la', 'ld', 'py']
export const SEASONS = [
  { id: 'winter', n: 'Winter', m: 'December to February', i: 1 },
  { id: 'summer', n: 'Summer', m: 'March to May', i: 2 },
  { id: 'monsoon', n: 'Monsoon', m: 'June to September', i: 3 },
  { id: 'autumn', n: 'After monsoon', m: 'October and November', i: 4 },
]
/** Choices for colouring districts. i = index in the census row [population, density, sex ratio, literate %, SC %, ST %, urban %]. */
export const LAYERS = [
  { id: 'terrain', n: 'Terrain' },
  { id: 'density', n: 'People per km²', i: 1, u: '' },
  { id: 'literate', n: 'Literate, all ages', i: 3, u: '%' },
  { id: 'urban', n: 'Urban households', i: 6, u: '%' },
  { id: 'sex', n: 'Women per 1,000 men', i: 2, u: '' },
  { id: 'sc', n: 'Scheduled Castes', i: 4, u: '%' },
  { id: 'st', n: 'Scheduled Tribes', i: 5, u: '%' },
]
export const textOn = (hex) => { const n = parseInt(hex.slice(1), 16), l = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); return l > 150 ? '#1b1410' : '#fffaf0' }
