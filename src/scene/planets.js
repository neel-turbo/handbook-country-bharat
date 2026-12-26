// Sizes and distances are compressed so that everything fits on screen; order, tilt and relative speed are real.
export const PLANETS = [
  { id: 'mercury', n: 'Mercury', r: 0.75, o: 11, yr: 0.241, tilt: 0, day: 58.6, tex: 'mercury', atm: null, f: ['Year: 88 Earth days', 'Hottest by day 430 °C, by night −180 °C', 'Smallest planet'], inc: 0.06 },
  { id: 'venus', n: 'Venus', r: 1.18, o: 15.4, yr: 0.615, tilt: 3.1, day: 243, tex: 'venus', atm: '#ffd9a0', f: ['Year: 225 Earth days', 'Surface about 465 °C', 'Spins backwards'], inc: 0.03 },
  { id: 'earth', n: 'Earth', r: 1.25, o: 20.5, yr: 1, tilt: 0.41, day: 1, f: ['Year: 365.25 days', 'The only known home of life', 'India covers 2.4% of its land'], inc: 0 },
  { id: 'mars', n: 'Mars', r: 0.95, o: 26, yr: 1.88, tilt: 0.44, day: 1.03, tex: 'mars', atm: '#ffb08a', f: ['Year: 687 Earth days', 'India’s Mangalyaan reached orbit in 2014', 'Largest volcano in the solar system'], inc: 0.03 },
  { id: 'jupiter', n: 'Jupiter', r: 3.7, o: 41, yr: 11.86, tilt: 0.05, day: 0.41, tex: 'jupiter', atm: '#e8d6bd', f: ['Year: 11.9 Earth years', 'Over 300 times the mass of Earth', 'The Great Red Spot is wider than Earth'], inc: 0.02 },
  { id: 'saturn', n: 'Saturn', r: 3.05, o: 54, yr: 29.4, tilt: 0.47, day: 0.45, tex: 'saturn', atm: '#f3e2b8', ring: [3.8, 7.0], f: ['Year: 29.4 Earth years', 'Rings mostly of water ice', 'Less dense than water'], inc: 0.04 },
  { id: 'uranus', n: 'Uranus', r: 1.95, o: 65, yr: 84, tilt: 1.7, day: 0.72, tex: 'uranus', atm: '#c9f4f2', f: ['Year: 84 Earth years', 'Rolls on its side', 'Methane tints it blue-green'], inc: 0.013 },
  { id: 'neptune', n: 'Neptune', r: 1.9, o: 75, yr: 165, tilt: 0.49, day: 0.67, tex: 'neptune', atm: '#7fa8ff', f: ['Year: 165 Earth years', 'Winds above 2,000 km/h', 'Farthest planet from the Sun'], inc: 0.03 },
]
export const EARTH = PLANETS[2]
/** Earth's name, orbit ring and path. India's outline on the globe is a deeper saffron, to show over clouds. */
export const EARTH_ACCENT = '#ffc21a'
export const angular = (p) => 0.115 / Math.pow(p.yr, 0.6)
export const phase = { mercury: 0.4, venus: 5.6, earth: 1.0, mars: 2.9, jupiter: 0.55, saturn: 2.55, uranus: 1.75, neptune: 3.5 }
