/** Shown in the References window. `use` says what the app took from the source; `note` gives its basis and limits. */
export const CHECKED = '2026'
export const REFERENCES = [
  { g: 'People and districts', items: [
    { t: 'Census of India 2011, district tables', by: 'Registrar General and Census Commissioner, India', url: 'https://censusindia.gov.in/', alt: ['Tables read from this copy', 'https://github.com/nishusharma1608/India-Census-2011-Analysis'], use: 'Population, density, women per 1,000 men, literacy, urban homes, Scheduled Caste and Scheduled Tribe shares.', note: 'The last completed census. District literacy here is the share of all ages, so it is lower than the official rate, which leaves out children under seven.' },
    { t: 'SC and ST population by state, 2011', by: 'Economic Survey of Delhi, Table 17.1', url: 'https://delhiplanning.delhi.gov.in/sites/default/files/Planning/17_table_social_welfare.pdf', use: 'Cross-check for the state totals of Scheduled Castes and Scheduled Tribes.' },
    { t: 'One District One Product list, version 32', by: 'DPIIT and Invest India, 19 August 2025', url: 'https://static.investindia.gov.in/s3fs-public/2025-08/20250819_v32_odop_product_list.pdf', alt: ['Copy read for this app', 'https://www.indianembassyalgiers.gov.in/content/odop_product_list-Aug-2025.pdf'], use: 'The official products shown for each district (up to two of them).' },
    { t: 'Districts in India, state-wise', by: 'FactoData, from the Integrated Government Online Directory, June 2026', url: 'https://factodata.com/total-district-in-india-state-wise-full-list/', use: 'Current number of districts.', note: 'Published counts range from 784 to about 806, because states keep creating and merging districts. The map here shows 745.' },
    { t: 'Keralam: change of name', by: 'All India Radio News, 12 August 2026', url: 'https://newsonair.gov.in/bill-altering-name-of-state-of-kerala-to-keralam-gets-nod-from-parliament/', alt: ['In force from 25 August 2026', 'https://www.onmanorama.com/kerala/top-news/2026/08/26/its-official-kerala-is-now-keralam-as-centre-notifies-name-change.html'], use: 'The official name of the state.' },
  ] },
  { g: 'Heritage and nature', items: [
    { t: 'Sarnath joins the World Heritage List', by: 'DD News, July 2026', url: 'https://ddnews.gov.in/en/sarnath-joins-unesco-world-heritage-list-taking-indias-heritage-tally-to-45/', use: 'India’s total of 45 World Heritage Sites and the newest entry.' },
    { t: 'Intangible Cultural Heritage of Humanity', by: 'UNESCO', url: 'https://ich.unesco.org/en/lists', use: 'Living traditions marked as on the UNESCO heritage list.' },
    { t: 'Ramsar Sites in India', by: 'Vikaspedia, Government of India', url: 'https://en.vikaspedia.in/viewcontent/climate-resilience/policies-and-schemes/ramsar-sites-in-india?lgn=en', alt: ['October 2026 additions', 'https://www.legacyias.com/ramsar-sites-india-state-wise-list/'], use: 'The total of 103 protected wetlands, with Sukhna and Glaw Lake as recent additions.' },
    { t: 'List of Indian state symbols', by: 'Wikipedia contributors, CC BY-SA 4.0', url: 'https://en.wikipedia.org/wiki/List_of_Indian_state_symbols', use: 'State animal, bird, flower and tree.', note: 'Mizoram and Delhi are missing from that page.' },
  ] },
  { g: 'Maps and terrain', items: [
    { t: 'India maps data', by: 'udit-001 on GitHub', url: 'https://github.com/udit-001/india-maps-data', use: 'District and state boundaries for most states.', note: 'External boundaries follow the depiction of the Government of India.' },
    { t: 'District shapes, Census 2011', by: 'DataMeet community and Hindustan Times Labs, CC BY 4.0', url: 'https://github.com/datameet/maps', alt: ['Hindustan Times Labs copy', 'https://github.com/HindustanTimesLabs/shapefiles'], use: 'Finer shapes for Andaman and Nicobar, Lakshadweep, Delhi, Goa, Sikkim and the small union territories; areas of the 2011 districts.' },
    { t: 'Blue Marble, topography and night lights', by: 'NASA Visible Earth, public domain', url: 'https://visibleearth.nasa.gov/', alt: ['Files used', 'https://github.com/franky-adl/threejs-earth'], use: 'Satellite colours, mountain heights, city lights, polar clouds and the globe.', note: 'Heights are exaggerated so that hills can be seen.' },
    { t: 'Clouds on the globe', by: 'Contains modified EUMETSAT data; composite by Matt Eason, Live Cloud Maps, CC0', url: 'https://github.com/matteason/live-cloud-maps', alt: ['File used', 'https://github.com/joshuabinswanger/matteason_live-cloud-maps_downloader'], use: 'Real satellite clouds between about 45° north and 45° south.', note: 'Towards the poles the clouds come from NASA’s Blue Marble. The sky over India is cleared as the camera comes in, so that the country can be seen.' },
  ] },
  { g: 'Space', items: [
    { t: 'Planet and Sun textures', by: 'Solar System Scope, CC BY 4.0; NASA MESSENGER and Lunar Reconnaissance Orbiter', url: 'https://www.solarsystemscope.com/textures/', alt: ['Files used', 'https://github.com/KyleGough/solar-system'], use: 'Surfaces of the Sun, planets and Moon.', note: 'Order, tilt and relative speed are real. Sizes and distances are compressed to fit the screen.' },
    { t: 'Milky Way sky map', by: 'ESA / Gaia / DPAC', url: 'https://www.esa.int/gaia', use: 'The star background.' },
  ] },
  { g: 'Software and type', items: [
    { t: 'three.js, React Three Fiber, drei, postprocessing', by: 'Open source, MIT and Zlib', url: 'https://threejs.org/', use: '3D rendering.' },
    { t: 'Motion (Framer Motion) and GSAP', by: 'Open source, MIT; GSAP standard licence', url: 'https://motion.dev/', use: 'Interface motion and camera flights.' },
    { t: 'Yatra One and the Anek family', by: 'Catherine Leigh Schmidt; Ek Type. SIL Open Font License', url: 'https://fonts.google.com/specimen/Yatra+One', use: 'Lettering in thirteen scripts. Yatra One is based on hand-painted railway signs.' },
  ] },
]
export const METHOD = 'The write-ups on each state, including old homes, dances, martial arts, kingdoms and crops, are short summaries written for this app. The sources above were used to choose and check entries, together with general reference knowledge. They are not copied from one page and have not been checked line by line, so please confirm anything important. The links below are for further reading.'
