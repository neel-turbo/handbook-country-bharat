import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { cosmos } from './rig'
import { sunZ } from './BigBang'
import { noise } from './glsl'
import { grain } from './grain'
import { PLANETS, EARTH, angular, phase, EARTH_ACCENT } from './planets'
import { asset, get, put, useStore } from '../store'
import outline from '../data/outline.json'

/** Live positions (world space) for labels and the camera. */
export const live = { t: 0, p: Object.fromEntries(PLANETS.map((p) => [p.id, new THREE.Vector3()])), earth: null, tiltGroup: null, moon: 1, sun: new THREE.Vector3() }

const srgb = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

function Sun() {
  const map = useTexture(asset('tex/sun.webp'), srgb)
  const body = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN,vP; void main(){ vUv=uv; vP=position; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN,vP; uniform sampler2D uMap; uniform float uT; ${noise}
      void main(){ vec3 p=normalize(vP); float n=fbm(p*5.+vec3(0.,uT*.06,0.)); float m=fbm(p*13.+n*2.5-uT*.05);
        vec2 u=vUv+(vec2(n,m)-.5)*.05; vec3 t=texture2D(uMap,u).rgb;
        float f=pow(clamp(1.-vN.z,0.,1.),1.6); vec3 c=t*mix(.75,1.5,m)*vec3(1.25,.95,.66); c+=vec3(1.,.42,.10)*f*1.1; gl_FragColor=vec4(c*1.35,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), [map])
  const corona = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 v; varying float vK; void main(){ v=uv-.5; float s=length(modelMatrix[0].xyz); vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); vK=smoothstep(4.,24.,-mv.z); // no brown haze when the camera slips past
 mv.xy+=position.xy*s; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 v; varying float vK; uniform float uT; ${noise}
      void main(){ float r=length(v)*2.; float a=atan(v.y,v.x); vec2 d=vec2(cos(a),sin(a));
        float rays=fbm(vec3(d*2.4,uT*.08-r*.7))*.8+fbm(vec3(d*7.,uT*.05))*.35; float e=max(r-.262,0.);
        float g=exp(-e*13.)*.9+exp(-e*4.2)*.42*rays+exp(-r*3.4)*.16; g*=smoothstep(1.,.55,r)*vK;
        gl_FragColor=vec4(mix(vec3(1.,.42,.12),vec3(1.,.82,.5),exp(-e*9.))*g,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), [])
  const ref = useRef()
  useFrame(({ clock }) => {
    body.uniforms.uT.value = corona.uniforms.uT.value = clock.elapsedTime
    const g = THREE.MathUtils.smoothstep(cosmos.gather, 0.55, 1)
    ref.current.scale.setScalar(Math.max(0.0001, g))
    ref.current.children[0].rotation.y = clock.elapsedTime * 0.03
    ref.current.visible = g > 0.001
  })
  return (
    <group ref={ref}>
      <mesh material={body}><sphereGeometry args={[7, 64, 48]} /></mesh>
      <mesh material={corona} renderOrder={2}><planeGeometry args={[54, 54]} /></mesh>
    </group>
  )
}

const planetVS = `varying vec2 vUv; varying vec3 vN,vW; void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`
const planetFS = `varying vec2 vUv; varying vec3 vN,vW; uniform sampler2D uMap; uniform vec3 uSun,uAtm; uniform float uHover,uAtmK; uniform vec4 uRing;
  void main(){ vec3 N=normalize(vN),L=normalize(uSun-vW),V=normalize(cameraPosition-vW); float d=dot(N,L);
    float lit=smoothstep(-.08,.9,d); vec3 c=texture2D(uMap,vUv).rgb*(lit*1.65+.045);
    float f=pow(clamp(1.-dot(N,V),0.,1.),3.); c+=uAtm*f*uAtmK*smoothstep(-.25,.6,d); c+=f*uHover*vec3(.9,.95,1.)*.8;
    gl_FragColor=vec4(c,1.); #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`.replace('gl_FragColor=vec4(c,1.); #include', 'gl_FragColor=vec4(c,1.);\n#include')

function hoverProps(id) {
  return {
    onPointerOver: (e) => { if (get().stage !== 'solar') return; e.stopPropagation(); put({ planet: id }); document.body.style.cursor = 'pointer' },
    onPointerOut: () => { if (get().planet === id) put({ planet: null }); document.body.style.cursor = '' },
  }
}

function Planet({ p, onPick }) {
  const map = useTexture(asset(`tex/${p.tex}.webp`), srgb)
  const ringMap = useTexture(asset('tex/saturn_ring.png'), srgb)
  const orbit = useRef(), spin = useRef()
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uSun: { value: live.sun }, uAtm: { value: new THREE.Color(p.atm ?? '#000') }, uAtmK: { value: p.atm ? 0.9 : 0 }, uHover: { value: 0 }, uRing: { value: new THREE.Vector4() } },
    vertexShader: planetVS, fragmentShader: planetFS,
  }), [map, p])
  const ring = useMemo(() => {
    if (!p.ring) return null
    const g = new THREE.RingGeometry(p.ring[0], p.ring[1], 128, 1)
    const pos = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - p.ring[0]) / (p.ring[1] - p.ring[0]), 0.5)
    const m = new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { uMap: { value: ringMap }, uSun: { value: live.sun }, uC: { value: live.p[p.id] }, uR: { value: p.r } },
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform sampler2D uMap; uniform vec3 uSun,uC; uniform float uR;
        void main(){ vec4 t=texture2D(uMap,vUv); vec3 L=normalize(uSun-vW); vec3 o=vW-uC; float b=dot(o,L); float d=length(o-L*b); float sh=mix(1.,smoothstep(uR*.92,uR*1.06,d),step(b,0.));
          gl_FragColor=vec4(t.rgb*(.12+1.25*sh),t.a*.95); #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`.replace('; #include', ';\n#include'),
    })
    return <mesh geometry={g} material={m} rotation={[-Math.PI / 2, 0, 0]} />
  }, [p, ringMap])
  useFrame((_, dt) => {
    const a = phase[p.id] + live.t * angular(p), R = p.o * cosmos.spread
    orbit.current.position.set(Math.cos(a) * R, Math.sin(a) * R * p.inc, -Math.sin(a) * R)
    orbit.current.scale.setScalar(Math.max(0.001, THREE.MathUtils.smoothstep(cosmos.spread, 0.12, 0.6)))
    orbit.current.getWorldPosition(live.p[p.id])
    spin.current.rotation.y += (dt * 0.16) / Math.sqrt(p.day)
    mat.uniforms.uHover.value += ((get().planet === p.id ? 1 : 0) - mat.uniforms.uHover.value) * Math.min(1, dt * 8)
  })
  return (
    <group ref={orbit}>
      <group rotation={[0, 0, p.tilt]}>
        <mesh ref={spin} material={mat}><sphereGeometry args={[p.r, 48, 32]} /></mesh>
        {ring}
      </group>
      <mesh visible={false} {...hoverProps(p.id)} onClick={(e) => { if (get().stage !== 'solar') return; e.stopPropagation(); onPick(p.id) }}><sphereGeometry args={[Math.max(p.r * 1.35, 1.7), 12, 8]} /></mesh>
    </group>
  )
}

function Earth({ onPick }) {
  const [day, night, clouds, near, ocean, bump, patch, moon] = useTexture(
    ['earth_day', 'earth_night', 'earth_clouds', 'india_clouds', 'earth_ocean', 'earth_bump', 'india_patch', 'moon'].map((n) => asset(`tex/${n}.webp`)),
    ([d, n, c, i, o, b, p, m]) => {
      [d, p, m].forEach(srgb)
      for (const t of [n, c, i, o, b]) { t.format = THREE.RedFormat; t.anisotropy = 8 } // one channel: a quarter of the memory
      c.wrapS = THREE.RepeatWrapping // the clouds drift, so they must meet themselves at the edge of the picture
    },
  )
  const orbit = useRef(), tilt = useRef(), spin = useRef(), moonRef = useRef()
  const R = EARTH.r
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uDay: { value: day }, uNight: { value: night }, uCl: { value: clouds }, uCi: { value: near }, uOc: { value: ocean }, uBu: { value: bump }, uPa: { value: patch }, uSun: { value: live.sun }, uT: { value: 0 }, uHover: { value: 0 }, uClear: { value: 0 }, uFine: { value: 0 }, uGr: { value: grain() } },
    vertexShader: `varying vec2 vUv; varying vec3 vN,vW,vT; void main(){ vUv=uv; mat3 m=mat3(modelMatrix); vN=normalize(m*normal); vT=normalize(m*vec3(normal.z,0.,-normal.x)+vec3(1e-5)); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN,vW,vT; uniform sampler2D uDay,uNight,uCl,uCi,uOc,uBu,uPa,uGr; uniform vec3 uSun; uniform float uT,uHover,uClear,uFine;
      // the satellite's cloud picture, with a sharper piece around India
      float cloud(vec2 u){ u.x+=uT*.00012; float g=texture2D(uCl,u).r; vec2 q=(vec2(fract(u.x),u.y)-vec2(.625,.416667))/vec2(.1666667,.3333333);
        vec2 e=smoothstep(vec2(0.),vec2(.1),q)*smoothstep(vec2(1.),vec2(.9),q); return mix(g,texture2D(uCi,clamp(q,0.,1.)).r,e.x*e.y); }
      void main(){ vec3 N=normalize(vN),E=normalize(vT),B=cross(N,E),L=normalize(uSun-vW),V=normalize(cameraPosition-vW);
        float nd=dot(N,L),nv=clamp(dot(N,V),0.,1.),lat=vUv.y*180.-90.,lon=vUv.x*360.-180.,cl=max(cos(radians(lat)),.15);
        vec2 st=vec2(1./(6.28319*cl),1./3.14159); // a step on the ground, in picture units
        vec2 sun=vec2(dot(L,E),dot(L,B))*st/max(nd,.28), eye=vec2(dot(V,E),dot(V,B))*st/max(nv,.35);
        // land and sea
        vec2 e=vec2(1.5/2048.,1.5/1024.); float hx=texture2D(uBu,vUv+vec2(e.x,0.)).r-texture2D(uBu,vUv-vec2(e.x,0.)).r, hy=texture2D(uBu,vUv+vec2(0.,e.y)).r-texture2D(uBu,vUv-vec2(0.,e.y)).r;
        vec3 n=normalize(N-(E*hx+B*hy)*.85); float d=dot(n,L);
        vec3 day=texture2D(uDay,vUv).rgb; vec2 q=vec2((lon-60.)/40.,lat/40.);
        vec2 ed=smoothstep(vec2(0.),vec2(.08),q)*smoothstep(vec2(1.),vec2(.92),q); day=mix(day,texture2D(uPa,clamp(q,0.,1.)).rgb,ed.x*ed.y);
        float oc=smoothstep(.3,.7,texture2D(uOc,vUv).r), lum=dot(day,vec3(.3,.59,.11)); oc*=smoothstep(.0,.05,day.b-day.r); day=mix(day,vec3(lum),-.12)*(1.2-.62*smoothstep(.16,.75,lum)); // bright deserts keep their colour
        day=mix(day,vec3(.007,.030,.078)+day*.30,oc*.88);
        vec3 light=mix(vec3(1.,.50,.27),vec3(1.,.985,.96),smoothstep(-.02,.34,nd))*1.55;
        float lit=smoothstep(-.05,.85,d), litc=smoothstep(-.10,.72,nd);
        // clouds: lifted off the ground, lit on the side of the Sun, dark on the other, eaten away at the rim
        vec2 u=vUv+eye*.0035; float veil=1.-uClear*(1.-smoothstep(.55,1.,min(length(vec2((lon-80.5)/17.,(lat-21.)/17.)),min(length(vec2((lon-93.5)/9.,(lat-26.)/7.)),length(vec2((lon-76.5)/8.,(lat-34.)/7.))))));
        float c0=cloud(u), c1=cloud(u+sun*.0042), c2=cloud(u+sun*.0105), gs=cloud(vUv+sun*.0055)*veil;
        float occ=(c1-c0)*.8+(c2-c0)*.55, relief=0., w=.47;
        if(uFine>.01){ // billows too small for the satellite: they thin the cloud, fray its rim and catch the light
          vec2 t=vec2(u.x*2.,u.y); t+=(texture2D(uGr,t*1.5).rg-.5)*.010; vec2 k=sun*vec2(2.,1.);
          w=texture2D(uGr,t*5.).r*.66+texture2D(uGr,t*2.+.37).r*.40; float ws=texture2D(uGr,(t+k*.0065)*5.).r*.66+texture2D(uGr,(t+k*.013)*2.+.37).r*.40; relief=(w-ws)*uFine*smoothstep(.02,.2,cl);
          c0=clamp(c0+(w-.50)*uFine*(.35+1.5*c0*(1.2-c0))*step(.004,c0),0.,1.); }
        float a=smoothstep(.02,.80,c0); a=a*(1.35-.35*a)*mix(1.,.62+.8*w,uFine*(1.-.55*c0))*veil; a=clamp(a,0.,1.);
        float sh=clamp(.98-max(occ,0.)*.62+max(-occ,0.)*.14+relief*2.6,.34,1.1);
        vec3 c=day*light*lit*(1.-gs*.58);
        vec3 H=normalize(L+V); float nh=max(dot(N,H),0.); c+=vec3(1.,.90,.74)*(pow(nh,260.)*.07+pow(nh,38.)*.075)*oc*litc*(1.-gs);
        c+=vec3(1.,.70,.36)*texture2D(uNight,vUv).r*smoothstep(-.02,-.24,nd)*(1.-a*.8)*1.5;
        vec3 body=mix(vec3(.60,.70,.86),vec3(1.),clamp(sh*1.05-.05,0.,1.))*sh; c=mix(c,body*light*litc*.60+vec3(.004,.006,.010),a*.95);
        // air: a blue breath over the whole disc, bright at the limb. nv must never pass 1: rounding can take it there straight
        // ahead of the camera, pow() of a negative is not a number, and the glow would spread that one pixel over the screen
        float f=pow(1.-nv,2.8), air=smoothstep(-.18,.55,nd); c=mix(c,c*vec3(.80,.90,1.),.5*(1.-f)); c+=vec3(.17,.40,.95)*(.035+f*.92)*air; c+=f*uHover*.7;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), [day, night, clouds, near, ocean, bump, patch])
  const atm = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSun: { value: live.sun } },
    vertexShader: `varying vec3 vN,vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vN,vW; uniform vec3 uSun; void main(){ vec3 V=normalize(cameraPosition-vW),L=normalize(uSun-vW); float k=max(-dot(normalize(vN),V),0.); float a=pow(k,3.2)*1.7*smoothstep(-.35,.5,dot(normalize(vN),L)); gl_FragColor=vec4(vec3(.25,.55,1.)*a,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), [])
  const moonMat = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uMap: { value: moon }, uSun: { value: live.sun }, uAtm: { value: new THREE.Color(0) }, uAtmK: { value: 0 }, uHover: { value: 0 }, uRing: { value: new THREE.Vector4() } }, vertexShader: planetVS, fragmentShader: planetFS }), [moon])
  // India's outline, traced onto the globe
  const line = useMemo(() => {
    const pts = []
    outline.forEach((l) => {
      for (let i = 0; i + 3 < l.length; i += 2) for (const k of [i, i + 2]) {
        const lo = THREE.MathUtils.degToRad(l[k]), la = THREE.MathUtils.degToRad(l[k + 1]), r = R * 1.0035
        pts.push(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo))
      }
    })
    const g = new LineSegmentsGeometry(); g.setPositions(pts); g.userData.n = pts.length / 6
    return new LineSegments2(g, new LineMaterial({ color: new THREE.Color('#ff9a14').multiplyScalar(1.12), linewidth: 3, transparent: true, toneMapped: false }))
  }, [R])
  useFrame(({ clock, camera }, dt) => {
    const a = phase.earth + live.t * angular(EARTH), r = EARTH.o * cosmos.spread
    orbit.current.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r)
    orbit.current.scale.setScalar(Math.max(0.001, THREE.MathUtils.smoothstep(cosmos.spread, 0.12, 0.6)))
    orbit.current.getWorldPosition(live.p.earth)
    live.earth = spin.current; live.tiltGroup = tilt.current
    spin.current.rotation.y += dt * 0.16 * cosmos.spin
    mat.uniforms.uT.value = clock.elapsedTime
    mat.uniforms.uClear.value += ((get().stage === 'earth' ? 0.9 : 0) - mat.uniforms.uClear.value) * Math.min(1, dt * 0.7) // the sky over India clears as we come in
    mat.uniforms.uFine.value = 1 - THREE.MathUtils.smoothstep(camera.position.distanceTo(live.p.earth) / R, 3, 8)
    mat.uniforms.uHover.value += ((get().planet === 'earth' ? 1 : 0) - mat.uniforms.uHover.value) * Math.min(1, dt * 8)
    line.visible = cosmos.outline > 0.001
    line.geometry.instanceCount = Math.floor(line.geometry.userData.n * Math.min(1, cosmos.outline))
    if (get().stage !== 'earth') live.moon += dt * 0.12
    const m = live.moon
    moonRef.current.position.set(Math.cos(m) * 2.7, Math.sin(m) * 0.25, Math.sin(m) * 2.7)
  })
  return (
    <group ref={orbit}>
      <group ref={tilt} rotation={[0, 0, EARTH.tilt]}>
        <group ref={spin}>
          <mesh material={mat}><sphereGeometry args={[R, 128, 96]} /></mesh>
          <primitive object={line} />
        </group>
      </group>
      <mesh material={atm}><sphereGeometry args={[R * 1.055, 64, 48]} /></mesh>
      <mesh ref={moonRef} material={moonMat}><sphereGeometry args={[0.3, 32, 24]} /></mesh>
      <mesh visible={false} {...hoverProps('earth')} onClick={(e) => { if (get().stage !== 'solar') return; e.stopPropagation(); onPick('earth') }}><sphereGeometry args={[2, 12, 8]} /></mesh>
    </group>
  )
}

function Belt() {
  const low = useStore((s) => s.quality === 'low')
  const n = low ? 500 : 1400
  const ref = useRef()
  const [geo, mat, mats] = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.13, 0), m = new THREE.MeshBasicMaterial({ color: '#8d7a66' })
    const o = new THREE.Object3D(), arr = [], c = []
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, r = 30.5 + (Math.random() + Math.random()) * 2.6
      o.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 1.5, Math.sin(a) * r)
      o.rotation.set(a, r, 0); o.scale.set(0.3 + Math.random() ** 3 * 1.3, 0.3 + Math.random() * 0.5, 0.4 + Math.random() * 0.5); o.updateMatrix()
      arr.push(o.matrix.clone()); c.push(0.35 + Math.random() * 0.65)
    }
    return [g, m, { arr, c }]
  }, [n])
  useFrame(() => {
    if (!ref.current.userData.done) {
      const col = new THREE.Color()
      mats.arr.forEach((x, i) => { ref.current.setMatrixAt(i, x); ref.current.setColorAt(i, col.setScalar(mats.c[i])) })
      ref.current.instanceMatrix.needsUpdate = true; ref.current.userData.done = 1
    }
    ref.current.rotation.y = live.t * 0.028
    ref.current.scale.setScalar(Math.max(0.001, cosmos.spread)); ref.current.visible = cosmos.spread > 0.05
  })
  return <instancedMesh key={n} ref={ref} args={[geo, mat, n]} frustumCulled={false} />
}

function Orbits() {
  const ref = useRef()
  const obj = useMemo(() => {
    const v = [], c = [], mine = new THREE.Color(EARTH_ACCENT).multiplyScalar(1.15).toArray()
    for (const p of PLANETS) for (let i = 0; i < 256; i++) for (const k of [i, i + 1]) {
      const a = (k / 256) * Math.PI * 2
      v.push(Math.cos(a) * p.o, Math.sin(a) * p.o * p.inc, -Math.sin(a) * p.o); c.push(...(p.id === 'earth' ? mine : [0.42, 0.52, 0.72]))
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  }, [])
  useFrame(() => { obj.material.opacity = cosmos.orbits * (0.32 - cosmos.wake * 0.1); obj.visible = cosmos.orbits > 0.01; obj.scale.setScalar(Math.max(0.01, cosmos.spread)) })
  return <primitive ref={ref} object={obj} />
}

export default function Solar({ onPick }) {
  const ref = useRef()
  useFrame((_, dt) => {
    if (cosmos.spread > 0) live.t += Math.min(dt, 0.05) * cosmos.speed
    ref.current.position.z = sunZ(); live.sun.set(0, 0, sunZ())
    ref.current.visible = cosmos.gather > 0.5
  }, -1)
  return (
    <group ref={ref}>
      <Sun />
      <Orbits />
      <Belt />
      {PLANETS.map((p) => (p.id === 'earth' ? <Earth key={p.id} onPick={onPick} /> : <Planet key={p.id} p={p} onPick={onPick} />))}
    </group>
  )
}
