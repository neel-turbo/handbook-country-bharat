import { LIFE } from './life'
import { STATES } from './index'
import { HOMES } from './homes'

/** What the labels on the country map can show. */
export const THEMES = [
  { id: 'names', n: 'State names' }, { id: 'home', n: 'Old homes' }, { id: 'dance', n: 'Folk dances', k: 'd' }, { id: 'martial', n: 'Martial arts and sports', k: 'a' }, { id: 'rule', n: 'Kingdoms', k: 'r' },
  { id: 'crops', n: 'Fruit and crops', k: 'c' }, { id: 'food', n: 'Dishes' }, { id: 'fest', n: 'Festivals' },
]
/** The entry that stands for a state when it is not the first one: [theme][state] = index. */
const PICK = { rule: { ap: 2, tg: 2, ka: 4, kl: 0, tn: 2, rj: 0, gj: 1, mh: 4, ga: 1, mp: 3, cg: 1, dl: 1, hr: 1, pb: 3, uk: 2, up: 5, jk: 0, la: 1, br: 2, od: 3, wb: 1, sk: 1, as: 1, an: 0, ld: 2, hp: 0, nl: 1, jh: 0 }, dance: { dl: 0, br: 0, up: 2, la: 0, tn: 0, ap: 1, kl: 0, py: 0, ml: 2, mn: 0, hp: 0, od: 0 }, crops: { mp: 0, ka: 0, jh: 0, od: 3, dl: 1, uk: 1, wb: 1, cg: 0, hr: 0, tr: 0, ld: 0 }, martial: { br: 0, tr: 2, dn: 0, an: 0, ch: 0, py: 0, ld: 0 } }
const SHORT = {
  'Sarson da saag and makki di roti': 'Sarson da saag', 'Smoked pork with axone': 'Axone pork', 'Thukpa and zan': 'Thukpa', 'Idli, dosa and sambar': 'Idli and dosa', 'Kumbh Mela at Haridwar': 'Haridwar Kumbh', 'Pongal and jallikattu': 'Pongal', 'Dhokla and khaman': 'Dhokla',
  'Archery (Rongbiria and Teer)': 'Khasi archery', 'Malla Yuddha and Garadi Mane': 'Malla Yuddha', 'Kene and Naga wrestling': 'Naga wrestling', 'Dapo and local wrestling': 'Dapo wrestling', 'Neermahal boat races': 'Boat racing', 'Akhada kushti': 'Kushti', 'Dangal kushti': 'Dangal', 'Mer sword raas': 'Mer sword raas', 'Raut stick play': 'Raut stick play',
  'Garo Nokmas': 'Garo', 'Eastern Chalukya': 'Vengi Chalukya', 'Guhila and Sisodia of Mewar': 'Mewar', 'Chaulukya (Solanki)': 'Solanki', 'Kadamba of Goa': 'Goa Kadamba', 'Kalachuri of Ratanpur': 'Ratanpur', 'Vardhana (Pushyabhuti)': 'Vardhana', 'Chand of Kumaon': 'Chand and Panwar', 'Nawabs of Awadh': 'Awadh', 'Namgyal Chogyals': 'Namgyal', 'Katoch of Kangra (Trigarta)': 'Katoch', 'Konyak Anghs': 'Konyak Anghs', 'Nagvanshi of Chota Nagpur': 'Nagvanshi', 'Ningthouja (Meitei)': 'Ningthouja', 'Lushai chiefs': 'Lushai chiefs', 'Khasi Syiemships': 'Khasi Syiems', 'Koli and Rajput chiefs': 'Ramnagar', 'Harappan village': 'Harappan site', 'Pallava and Chola': 'Pallava, Chola', 'Monyul': 'Monyul',
  'Makhana (fox nut)': 'Makhana', 'Himsagar, Laxmanbhog and Fazli mango': 'Malda mango', 'Koraput Kalajeera rice': 'Kalajeera rice', 'Chuli apricot and chilgoza pine nut': 'Chuli apricot', 'Bhatt and gahat': 'Bhatt', 'Melons and cucumber': 'Melons', 'Raktsey Karpo apricot': 'Apricot', 'Kaji Nemu lemon': 'Kaji Nemu lemon', 'Mango and chikoo': 'Chikoo', 'Coconut and casuarina': 'Coconut', 'Kinnow and malta': 'Kinnow', 'Leafy greens, radish and cauliflower': 'Greens',
}
/** [name, text, short name] of a state's entry for a theme. */
export function themeOf(theme, id) {
  if (theme === 'names') return null
  let e
  if (theme === 'home') return [HOMES[id].h[0][0] + '.', HOMES[id].h[0][1] + '.', HOMES[id].n.replace(/ (?:and|\().*/, '')]
  if (theme === 'food') e = STATES[id].food[0]
  else if (theme === 'fest') e = [STATES[id].fest[0], 'One of the best-known festivals here.']
  else { const list = LIFE[id][THEMES.find((t) => t.id === theme).k], q = list[PICK[theme]?.[id] ?? 0] ?? list[0]; e = theme === 'rule' ? [q[0], `${q[1]}. ${q[2]}.`] : q }
  return [e[0] + '.', e[1], SHORT[e[0]] ?? e[0].replace(/ \(.*/, '')]
}
