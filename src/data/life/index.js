import north from './north'
import west from './west'
import east from './east'
import south from './south'
import northeast from './northeast'

export const LIFE = { ...north, ...west, ...east, ...south, ...northeast }

/**
 * Powers that shaped large parts of the country, for the time strip on the India map.
 * `on` = states that lay largely inside the realm at that date, `near` = partly, briefly or as tributaries.
 * Drawn on today's state borders, so every edge is approximate.
 */
export const ERAS = [
  { id: 'indus', n: 'Harappan cities', y: 'c. 2500 BCE', who: 'No known kings. Planned towns with drains, seals and standard weights.', seat: 'Dholavira, Rakhigarhi, Kalibangan and Lothal lie in India', c: '#d98e4a', on: ['gj', 'hr', 'rj', 'pb', 'ch'], near: ['up', 'jk', 'mh', 'dl'] },
  { id: 'maurya', n: 'Maurya', y: 'c. 250 BCE', who: 'Chandragupta, Bindusara, Ashoka', seat: 'Pataliputra (Patna)', c: '#e4b03a', on: ['br', 'jh', 'up', 'mp', 'dl', 'hr', 'pb', 'ch', 'uk', 'hp', 'rj', 'gj', 'dn', 'mh', 'ga', 'cg', 'od', 'wb', 'tg', 'ap', 'ka', 'jk'], near: [] },
  { id: 'gupta', n: 'Gupta', y: 'c. 400 CE', who: 'Samudragupta, Chandragupta II, Kumaragupta', seat: 'Pataliputra; Ujjain', c: '#f2c14e', on: ['br', 'up', 'jh', 'mp', 'wb', 'dl', 'hr', 'gj', 'dn'], near: ['pb', 'ch', 'rj', 'uk', 'hp', 'cg', 'od', 'as'] },
  { id: 'chola', n: 'Chola', y: 'c. 1030', who: 'Rajaraja I, Rajendra I', seat: 'Thanjavur; Gangaikonda Cholapuram', c: '#ef6f4c', on: ['tn', 'py', 'kl', 'ap'], near: ['ka', 'ld', 'an', 'od'] },
  { id: 'delhi', n: 'Delhi Sultanate', y: 'c. 1330', who: 'Iltutmish, Razia, Alauddin Khalji, Muhammad bin Tughluq', seat: 'Delhi; briefly Daulatabad', c: '#4bb58a', on: ['dl', 'hr', 'pb', 'ch', 'up', 'br', 'mp', 'gj', 'dn', 'mh', 'tg'], near: ['rj', 'wb', 'ka', 'ap', 'tn', 'jh', 'uk', 'cg'] },
  { id: 'vijay', n: 'Vijayanagara', y: 'c. 1520', who: 'Harihara and Bukka, Krishnadevaraya', seat: 'Hampi', c: '#f59f3a', on: ['ka', 'ap', 'tn', 'py'], near: ['kl', 'tg', 'ga'] },
  { id: 'mughal', n: 'Mughal', y: 'c. 1690', who: 'Akbar, Jahangir, Shah Jahan, Aurangzeb', seat: 'Agra, Fatehpur Sikri, Delhi', c: '#5fb0c9', on: ['dl', 'hr', 'pb', 'ch', 'up', 'br', 'jh', 'mp', 'rj', 'gj', 'dn', 'mh', 'tg', 'wb', 'od', 'jk', 'cg'], near: ['uk', 'hp', 'ap', 'ka', 'tn', 'la'] },
  { id: 'ahom', n: 'Ahom', y: '1228 – 1826', who: 'Sukapha, Suhungmung, Pratap Singha, Rudra Singha', seat: 'Charaideo, Garhgaon, Rangpur', c: '#c58ad6', on: ['as'], near: ['ar', 'nl'] },
  { id: 'maratha', n: 'Maratha', y: 'c. 1758', who: 'Shivaji; Peshwa Baji Rao I and Balaji Baji Rao', seat: 'Raigad, Satara, Pune', c: '#ff8c42', on: ['mh', 'mp', 'gj', 'cg', 'od'], near: ['rj', 'up', 'dl', 'hr', 'pb', 'ch', 'ka', 'tn', 'jh', 'dn', 'tg'] },
  { id: 'sikh', n: 'Sikh Empire', y: 'c. 1835', who: 'Ranjit Singh', seat: 'Lahore and Amritsar', c: '#e9c04a', on: ['jk'], near: ['pb', 'la', 'hp'] },
]
