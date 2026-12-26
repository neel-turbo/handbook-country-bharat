import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { cosmos } from './rig'
import { sunZ } from './BigBang'
import { live } from './Solar'
import { EARTH, PLANETS, angular, phase, EARTH_ACCENT } from './planets'
import { reducedMotion, useStore } from '../store'

/**
 * The Sun travels into the screen and its gravity takes the planets along.
 * The camera flies with the Sun, so the journey shows in what streams past: stars,
 * and the spiral path that each planet has drawn. No planet lags behind the Sun.
 */
export const BACK = new THREE.Vector3(0.4, 0.62, 0.68).normalize() // from the Sun toward where it has been
const AGE = 62, PACE = 1.18, N = 220
const COLOR = { mercury: '#c4b3a0', venus: '#ffd9a0', earth: EARTH_ACCENT, mars: '#ff8a5c', jupiter: '#e8c79a', saturn: '#f0dcae', uranus: '#9ff0ee', neptune: '#7fa8ff' }

function Paths() {
  const ref = useRef()
  const [geo, mat, start] = useMemo(() => {
    const T = [], S = [], O = [], C = [], W = [], E = [], idx = [], c = new THREE.Color(), list = [{ o: 0, w: 5, a: 0, v: 0, i: 0, c: '#ffae4a' }, ...PLANETS.map((p) => ({ o: p.o, w: p.id === 'earth' ? 3.4 : 2.4, a: phase[p.id], v: angular(p), i: p.inc, c: COLOR[p.id] }))]
    for (const p of list) {
      const b = T.length; c.set(p.c)
      for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { T.push(i / N); S.push(s); O.push(p.o, p.a, p.v, p.i); C.push(c.r, c.g, c.b); W.push(p.w); E.push(p.o === EARTH.o ? 1 : 0); if (i < N && s < 0) { const q = b + i * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3) } }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T.length * 3), 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(idx)
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uE: { value: 0 }, uK: { value: 0 }, uSpread: { value: 0 }, uB: { value: BACK }, uR: { value: new THREE.Vector2(1, 1) } },
      vertexShader: `attribute float aT,aS,aW,aE; uniform float uE; attribute vec4 aO; attribute vec3 aC; uniform float uT,uSpread; uniform vec3 uB; uniform vec2 uR; varying vec3 vC; varying float vA,vS;
        vec4 at(float s){ float tau=s*${AGE.toFixed(1)}; float a=aO.y+aE*uE+(uT-tau)*aO.z, r=aO.x*uSpread; return projectionMatrix*modelViewMatrix*vec4(vec3(cos(a)*r,sin(a)*r*aO.w,-sin(a)*r)+uB*tau*${PACE},1.); }
        void main(){ vec4 p=at(aT), q=at(aT+.004); vec2 d=(q.xy/max(q.w,.01)-p.xy/max(p.w,.01))*uR; d=length(d)>1e-5?normalize(d):vec2(1.,0.); float w=mix(aW,.7,aT);
          p.xy+=vec2(-d.y,d.x)*aS*w/uR*p.w; vC=aC; vS=aS; vA=pow(1.-aT,1.35)*smoothstep(5.,24.,p.w); gl_Position=p; }`,
      fragmentShader: 'varying vec3 vC; varying float vA,vS; uniform float uK; void main(){ gl_FragColor=vec4(vC*(1.-vS*vS*.75),vA*uK*.8); }',
    })
    return [g, m, phase.earth]
  }, [])
  useFrame(({ size, gl }) => {
    const u = mat.uniforms, r = gl.getPixelRatio()
    u.uT.value = live.t; u.uE.value = phase.earth - start; u.uK.value = cosmos.wake; u.uSpread.value = cosmos.spread; u.uR.value.set(size.width * r, size.height * r).divideScalar(Math.max(1, r))
    ref.current.visible = cosmos.wake > 0.005
  })
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} renderOrder={2} />
}

/** Stars and dust rushing past. */
function Stream() {
  const n = useStore((s) => s.quality === 'low') ? 260 : 620, ref = useRef()
  const [geo, mat, q] = useMemo(() => {
    const p = new Float32Array(n * 6), e = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 16 + Math.sqrt(Math.random()) * 150, z = Math.random(), s = Math.random(); p.set([Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z], i * 6); e.set([0, s, 1, s], i * 4) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(e, 2))
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
      vertexShader: `attribute vec2 aE; uniform float uT; varying float vA; varying vec3 vC; void main(){ float f=fract(position.z+uT*.085*(.75+aE.y*.5)); vec3 q=vec3(position.xy,(f-.62)*340.-aE.x*(3.+aE.y*6.)); vec4 v=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v;
        vA=smoothstep(0.,.2,f)*smoothstep(1.,.8,f)*smoothstep(4.,26.,-v.z)*(1.-aE.x)*(.25+aE.y*.6); vC=mix(vec3(1.,.86,.7),vec3(.72,.84,1.),step(.45,aE.y)); }`,
      fragmentShader: 'varying float vA; varying vec3 vC; uniform float uK; void main(){ gl_FragColor=vec4(vC,vA*uK); }',
    })
    return [g, m, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), BACK)]
  }, [n])
  useFrame((_, dt) => { if (!reducedMotion) mat.uniforms.uT.value += Math.min(dt, 0.05); mat.uniforms.uK.value = reducedMotion ? 0 : cosmos.wake; ref.current.visible = cosmos.wake > 0.005 })
  return <lineSegments ref={ref} geometry={geo} material={mat} quaternion={q} frustumCulled={false} renderOrder={1} />
}

export default function Wake() {
  const ref = useRef()
  useFrame(() => { ref.current.position.z = sunZ() })
  return <group ref={ref}><Stream /><Paths /></group>
}
