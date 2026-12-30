/**
 * Where the photos of each place come from, in the order of `places` in ./states.
 * Every entry was matched by hand, so that a photo shows the place itself and not something that only shares its name.
 *
 *   'Hawa Mahal'                      Wikipedia article and Wikimedia Commons category of the same name
 *   'Mehrangarh > Mehrangarh Fort'    article > category
 *   '> Nishat Bagh'                   category only
 *   'Varanasi >'                      article only
 *   '? Dudhni, Silvassa'              neither exists: a file must name all of these words itself
 */
export const ARTICLES = {
  jk: [['Dal Lake'], ['Shalimar Bagh, Srinagar > Shalimar Bagh (Srinagar)', '> Nishat Bagh'], ['Parihaspora', 'Awantipora'], ['Vaishno Devi Temple > Vaishno Devi'], ['Amarnath Temple > Amarnath'], ['Martand Sun Temple > Sun Temple, Martand']],
  la: [['Pangong Tso'], ['Hemis Monastery', 'Thikse Monastery > Thiksey Monastery'], ['Nubra > Nubra district'], ['Leh Palace'], ['Mulbekh Monastery'], ['Zanskar > Zanskar district']],
  hp: [['Great Himalayan National Park'], ['Kangra Fort'], ['> Key Monastery'], ['Hidimba Devi Temple'], ['> Shri Lakshmi Narayan Group of Temples', 'Chamba, Himachal Pradesh > Chamba'], ['Masrur Temples > Masroor Temples']],
  pb: [['Golden Temple > Golden Temple complex'], ['Aam Khas Bagh', '> Gurudwara Fatehgarh Sahib'], ['> Sanghol', '? Sanghol'], ['> Takht Sri Kesgarh Sahib', 'Anandpur Sahib'], ['> Qila Mubarak -Patiala', '? Qila Mubarak, Bathinda'], ['Harike Wetland']],
  ch: [['Burail Fort'], ['? Manimajra, Fort', '? Mani Majra'], ['? Manimajra, Temple', '? Mani Majra, Temple'], ['? Harappan, Chandigarh', 'Government Museum and Art Gallery, Chandigarh'], ['? Chandi Mandir, Panchkula', '? Chandi, Mandir, Chandigarh']],
  hr: [['Brahma Sarovar', "> Sheikh Chilli's Tomb"], ['Rakhigarhi'], ['Narnaul'], ['Pinjore Gardens > Yadavindra Gardens'], ['Kabuli Bagh Mosque', '> Panipat'], ['Surajkund']],
  dl: [['Red Fort'], ['Qutb Minar'], ["Humayun's Tomb > Humayun's Tomb, Delhi"], ['Purana Qila'], ['Jama Masjid, Delhi'], ['Chandni Chowk', '> Fatehpuri Masjid', '> Sri Digambar Jain Lal Mandir']],
  uk: [['Kedarnath Temple', 'Badrinath Temple'], ['> Har Ki Pauri', '> Triveni Ghat'], ['Nanda Devi', 'Valley of Flowers National Park'], ['> Sun Temple, Katarmal', 'Baijnath, Uttarakhand'], ['Lakhudiyar Caves'], ['> Jageshwar']],
  up: [['Taj Mahal'], ['> Ghats in Varanasi', 'Varanasi >'], ['Fatehpur Sikri'], ['Sarnath'], ['> Kanak Bhawan', 'Ayodhya'], ['> Govind Dev Temple', '> Madan Mohan Temple, Vrindavan', 'Mathura'], ['> Allahabad Fort', '> Khusro Bagh']],
  rj: [['Amber Fort', 'Kumbhalgarh', 'Chittor Fort'], ['Hawa Mahal'], ['Jantar Mantar, Jaipur > Jantar Mantar (Jaipur)'], ['Jaisalmer Fort'], ['Mehrangarh > Mehrangarh Fort'], ['> Keoladeo National Park'], ['Ranthambore Fort', 'Ranthambore National Park'], ['City Palace, Udaipur', '> Lake Pichola']],
  gj: [['Gir National Park > Gir Forest National Park'], ['Rani ki Vav > Rani ki vav'], ['Dholavira'], ['> Sidi Saiyyed Mosque', '> Sarkhej Roza', '> Bhadra Fort'], ['Champaner-Pavagadh Archaeological Park'], ['Rann of Kutch'], ['Somnath temple > Somnath Temple', 'Dwarkadhish Temple > Dwarakadheesh Temple']],
  mh: [['Ajanta Caves'], ['> Ellora Caves'], ['Elephanta Caves'], ['Daulatabad Fort'], ['Raigad Fort', 'Shivneri Fort', 'Pratapgad'], ['Vithoba Temple > Vithoba Temple, Pandharpur', '> Shirdi'], ['Kas Plateau Reserved Forest > Kaas Plateau']],
  ga: [['Basilica of Bom Jesus > Basilica of Bom Jesus (Goa)', 'Se Cathedral > Sé Cathedral (Goa)', '> Old Goa'], ['Dudhsagar Falls'], ['Fort Aguada'], ['Shanta Durga Temple', 'Mangueshi Temple'], ['> Fontainhas (quarter)'], ['Mahadev Temple, Tambdi Surla']],
  dn: [['Diu Fortress'], ['> Moti Daman Fort'], ['> Naida Caves'], ['? Dudhni, Silvassa', '? Dudhni, Dadra'], ['? Khanvel']],
  mp: [['Khajuraho Group of Monuments > Khajuraho group of monuments'], ['Sanchi > Buddhist monuments at Sanchi'], ['Bhimbetka rock shelters > Rock shelters of Bhimbetka'], ['Kanha Tiger Reserve > Kanha National Park', 'Bandhavgarh National Park'], ['Gwalior Fort'], ['Mahakaleshwar Jyotirlinga > Mahakal Temple, Ujjain', '> Ram Ghat, Ujjain'], ['Orchha', 'Mandu, Madhya Pradesh']],
  cg: [['Chitrakote Falls'], ['> Laxman Temple, Sirpur', '> Sirpur, Mahasamund'], ['Bhoramdeo Temple'], ['Kanger Ghati National Park'], ['? Barnawapara']],
  br: [['Mahabodhi Temple'], ['Nalanda mahavihara > Nalanda Mahavihara'], ['Rajgir'], ['Vaishali (ancient city) > Vaishali'], ['Vikramashila'], ['Takht Sri Patna Sahib']],
  jh: [['Palamu fort', 'Betla National Park'], ['Shikharji'], ['Baidyanath Temple >', '? Baidyanath, Deoghar', '> Deoghar'], ['Hundru Falls', 'Dassam Falls'], ['Maluti temples'], ['Netarhat']],
  od: [['Konark Sun Temple'], ['Jagannath Temple, Puri'], ['Lingaraja Temple > Lingaraj Temple'], ['Chilika Lake'], ['Udayagiri and Khandagiri Caves', 'Dhauli'], ['Simlipal National Park']],
  wb: [['Sundarbans National Park'], ['Chandraketugarh'], ['Gauḍa (city) > Gauḍa', 'Adina Mosque'], ['> Ballal Dhipi', 'Nabadwip'], ['> Temples in Bishnupur, Bankura'], ['Hazarduari Palace > Hazarduari Palace (Murshidabad)', '> Murshidabad']],
  sk: [['Khangchendzonga National Park'], ['Rabdentse', 'Tashiding Monastery'], ['Lake Tsomgo > Tsomgo Lake'], ['> Nathu La'], ['Pemayangtse Monastery', 'Pelling'], ['Yumthang Valley of Flowers']],
  an: [['Car Nicobar'], ['Radhanagar Beach'], ['Barren Island (Andaman Islands)'], ['? Ross and Smith', '? Ross, Smith, Diglipur'], ['> Baratang Island'], ['? Indira Point']],
  ap: [['Venkateswara Temple, Tirumala > Tirumala Venkateswara Temple'], ['Veerabhadra Temple, Lepakshi', 'Lepakshi'], ['Gandikota'], ['Borra Caves', 'Araku Valley'], ['Nagarjunakonda', 'Amaravati Stupa > Stupa of Amaravati'], ['Undavalli Caves']],
  tg: [['Charminar'], ['Golconda', 'Qutb Shahi tombs > Qutb Shahi Tombs'], ['Ramappa Temple'], ['Warangal Fort > Warangal Fort, Park and Open Air Museum'], ['Sita Ramachandraswamy Temple, Bhadrachalam > Bhadrachalam'], ['Thousand Pillar Temple']],
  ka: [['Hampi'], ['Pattadakal', 'Badami cave temples > Badami Cave Temples', 'Aihole'], ['Chennakeshava Temple, Belur > Chennakesava Temple, Belur', 'Hoysaleswara Temple', 'Chennakesava Temple, Somanathapura'], ['Shravanabelagola'], ['Jog Falls'], ['Gol Gumbaz']],
  kl: [['> Kerala backwaters', 'Alappuzha', 'Kumarakom'], ['Edakkal Caves'], ['> St. Francis Church, Kochi', 'Fort Kochi'], ['Padmanabhaswamy Temple'], ['Mattancherry Palace', '> Paradesi Synagogue'], ['Bekal Fort']],
  tn: [['Brihadisvara Temple, Thanjavur > Brihadisvara Temple'], ['> Shore Temple', 'Group of Monuments at Mahabalipuram > Group of monuments at Mahabalipuram'], ['Meenakshi Temple > Madurai Meenakshi Temple'], ['Brihadisvara Temple, Gangaikonda Cholapuram > Gangaikonda Cholapuram Temple'], ['Gingee Fort'], ['Ramanathaswamy Temple', 'Kanyakumari']],
  py: [['Arikamedu'], ['Villianur >', '? Villianur'], ['> Bahour'], ['? Karaikal, Ammaiyar', '? Karaikal, Temple'], ['Tirunallar Saniswaran Temple'], ['Yanam', 'Mahé, India']],
  ld: [['> Agatti Island', '> Bangaram', '? Agatti, Lakshadweep'], ['Minicoy > Minicoy Island'], ['Kavaratti'], ['> Kadmat', '? Kadmat'], ['? Pitti, Lakshadweep']],
  as: [['Kaziranga National Park'], ['Manas National Park'], ['Moidam > Charaideo Maidam'], ['Kamakhya Temple'], ['Majuli'], ['Rang Ghar', '> Talatal Ghar', 'Sivasagar']],
  ar: [['Tawang Monastery'], ['Ziro > Ziro, Arunachal Pradesh'], ['Namdapha National Park'], ['Bhismaknagar', 'Ita Fort'], ['Mechuka'], ['Malinithan']],
  nl: [['Khonoma'], ['? Chungliyimti'], ['Dzüko Valley'], ['? Longwa, Nagaland', '? Longwa, Mon'], ['Kachari Ruins > Ruins of Kachari Rajbari'], ['> Doyang', '? Doyang, Nagaland']],
  mn: [['Loktak Lake'], ['Keibul Lamjao National Park'], ['Kangla Fort > Kangla Fort Complex'], ['Ima Keithel > Ima Market'], ['> Lilium mackliniae', '? Shirui', '? Siroi, Manipur'], ['? Khongjom']],
  mz: [['Phawngpui > Phawngpui National Park'], ['Vantawng Falls > Vantawng waterfall'], ['Reiek'], ['> Vangchhia', '? Vangchhia'], ['Dampa Tiger Reserve'], ['? Palak, Mizoram']],
  tr: [['Udaipur, Tripura', '? Bhubaneswari, Tripura'], ['Unakoti'], ['Chabimura > Chabimura (archaeological site)'], ['Tripura Sundari Temple > Tripura Sundari Temple (Udaipur, Tripura)'], ['> Pilak, Tripura', '? Pilak, Tripura'], ['? Boxanagar', '? Boxnagar']],
  ml: [['Living root bridge > Living root bridges', '? Nongriat'], ['Cherrapunji', '> Mawsynram'], ['Dawki'], ['Nohkalikai Falls'], ['? Liat Prah', '? Krem, Meghalaya'], ['? Nartiang']],
}

/** 'Article > Category' in parts. */
export function subject(s) {
  if (s.startsWith('?')) return { words: s.slice(1).split(',').map((w) => w.trim()) }
  const [a, c] = s.includes('>') ? s.split('>').map((x) => x.trim()) : [s, s]
  const [cat, not] = c.split(/ -(?=[A-Z])/)
  return { page: a, cat, not }
}
