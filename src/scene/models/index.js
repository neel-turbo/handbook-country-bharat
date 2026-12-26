import * as THREE from 'three'
import { Kit } from './kit'
import { B } from './buildings'
import { H } from './homes'
import { N, A, F } from './nature'
import { P } from './people'

Kit.Tor = THREE.TorusGeometry
Kit.Lathe = class extends THREE.LatheGeometry { constructor(p, n) { super(p.map((q) => new THREE.Vector2(q.x, q.y)), n) } }
Kit.prototype.tri = function (a, b, c, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return this.add(g, col)
}
// buildings borrow a few trees and boats
Object.assign(B, { tree: N.tree, pine: N.pine })

const ALL = { ...N, ...A, ...F, ...B, ...H, ...P }
const animals = new Set(Object.keys(A))
/** Largest dimension of each model on the 12-unit state map. */
const SIZE = { dancer: 1.62, fighter: 1.72, basket: 1.35, couple: 1.55, thali: 1.45, drum: 1.35, chilli: 1.2, apple: 1.15, crocus: 1.35, diya: 1.45, pot: 1.35, fruit: 1.05, flower: 1.2, mask: 1.35, bird: 1.35, monkey: 1.15, redpanda: 1.5, tree: 1.75, pine: 1.75, palm: 1.95, tea: 1.8, coffee: 1.6, rice: 1.8, wheat: 1.75, bamboo: 1.75, elephant: 1.85, tiger: 1.6, lion: 1.6, rhino: 1.7, camel: 1.7, deer: 1.5, bovine: 1.6, leopard: 1.7, turtle: 1.4, dolphin: 1.5, fish: 1.6, boat: 1.45, chorten: 1.35, hut: 1.45, gopuram: 2.5, vimana: 2.4, taj: 2.35, qutub: 2.1, shikhara: 2.15, peak: 2.35, chariot: 2.0, terracottahorse: 1.35, kite: 1.7, monolith: 1.7, courtyard: 1.95, kathkuni: 1.95, taq: 1.9, ladakhi: 1.85, roundhut: 1.8, bangla: 1.85, chang: 2.0, khasi: 1.8, yumjao: 1.9, lepcha: 1.75, toda: 1.65, coral: 1.75, moidam: 1.9, harappa: 1.9, mudhouse: 1.75, pepper: 1.5 }

const cache = new Map()
export function modelGeometry(name, opts = {}) {
  const key = name + JSON.stringify({ ...opts, at: undefined })
  if (!cache.has(key)) {
    const k = new Kit(), fn = ALL[name]
    if (!fn) { console.warn('Unknown model', name); k.box(1, 1, 1, 0, 0, 0, '#888') } else if (animals.has(name)) k.at(0, 0, 0, () => fn(k, opts), { ry: -0.55 }); else fn(k, opts)
    // a row of dancers may be wide, so that each one stays as large as a single figure
    cache.set(key, k.build(name === 'dancer' ? [0, 1.5, 1.95, 2.35][opts.n || 1] : SIZE[name] || 2))
  }
  return cache.get(key)
}
export const modelNames = Object.keys(ALL)
