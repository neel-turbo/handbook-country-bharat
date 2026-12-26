import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { now, stepClimate, climate } from './climate'
import { toyMaterial } from './models/kit'
import { prewarm } from './warm'
import { useStore } from '../store'
import { flat } from './glsl'

export const shadow = { dirty: 2 } // frames for which the shadow map must be redrawn

/** Sun or moon light, sky light and background for the map scenes. */
export default function World() {
  const { gl, scene } = useThree()
  const sun = useRef(), hemi = useRef()
  const stage = useStore((s) => s.stage), low = useStore((s) => s.quality === 'low')
  const onMap = stage === 'india' || stage === 'state'
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl), env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    toyMaterial().envMap = env; toyMaterial().needsUpdate = true
    gl.shadowMap.autoUpdate = false
    return () => { env.dispose(); pm.dispose() }
  }, [gl])
  useEffect(() => {
    const L = sun.current, r = stage === 'state' ? 10 : 21
    Object.assign(L.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 70 })
    L.shadow.camera.updateProjectionMatrix(); shadow.dirty = 3
    scene.background = onMap ? climate.uBg.value : null
  }, [stage, onMap, scene])
  useFrame((_, dt) => {
    if (!onMap) return
    const moving = stepClimate(Math.min(dt, 0.05)), L = sun.current
    L.color.copy(now.sun); L.intensity = now.si; hemi.current.intensity = now.hemi
    L.position.copy(now.dir).normalize().multiplyScalar(34)
    toyMaterial().envMapIntensity = 0.7 - climate.uNight.value * 0.62
    if (moving) shadow.dirty = 1
    // slow devices redraw shadows only once things have settled
    if (shadow.dirty > 0) { shadow.dirty--; if (!low) gl.shadowMap.needsUpdate = true; else if (shadow.dirty === 0) gl.shadowMap.needsUpdate = true }
  }, -2)
  return (
    <group visible={onMap}>
      <directionalLight ref={sun} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <hemisphereLight ref={hemi} args={['#cfe6f2', '#5a4a38', 0.8]} />
      <Clouds />
      <Rain key={low ? 'few' : 'many'} n={low ? 500 : 1500} />
    </group>
  )
}

/** Drifting cloud sheet: thin in winter, heavy in the monsoon. */
function Clouds() {
  const stage = useStore((s) => s.stage)
  const ref = useRef()
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: climate.uTime, uK: { value: 0 }, uN: climate.uNight },
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float uT,uK,uN; ${flat}
      void main(){ vec2 p=v*.17+vec2(uT*.018,uT*.01); float n=fbm2(p); float m=fbm2(p*2.7+vec2(3.,uT*.02));
        float d=smoothstep(.62-uK*.22,.86-uK*.18,n*.72+m*.30); float e=smoothstep(1.,.45,length(v/vec2(19.,18.)));
        gl_FragColor=vec4(mix(vec3(.80,.86,.90),vec3(1.),m)*mix(1.,.16,uN),d*e*(.10+uK*.72)); #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include'),
  }), [])
  useEffect(() => prewarm(() => [new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)]), [mat])
  useFrame(() => { mat.uniforms.uK.value += ((stage === 'state' ? 0 : now.cloud) - mat.uniforms.uK.value) * 0.05; ref.current.visible = stage === 'india' })
  return <mesh ref={ref} material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[1.5, 3.4, 2]} renderOrder={20}><planeGeometry args={[40, 38]} /></mesh>
}

export const precip = { mode: 'rain', k: 1 } // set by the state view from its climate data

/** Rain streaks and snow in one draw call. */
function Rain({ n }) {
  const stage = useStore((s) => s.stage), season = useStore((s) => s.season)
  const ref = useRef()
  const [geo, mat] = useMemo(() => {
    const p = new Float32Array(n * 6), a = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(), s = Math.random(); p.set([x, y, z, x, y, z], i * 6); a.set([0, s, 1, s], i * 4) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.BufferAttribute(a, 2))
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: climate.uTime, uK: { value: 0 }, uB: { value: new THREE.Vector3(30, 9, 30) }, uC: { value: new THREE.Vector3(1.5, 0, 2) }, uSnow: { value: 0 } },
      vertexShader: `attribute vec2 aE; uniform float uT,uK,uSnow; uniform vec3 uB,uC; varying float vA; void main(){ float sp=mix(1.5,.10,uSnow)*(.7+aE.y*.6); vec3 q=position; q.y=fract(q.y-uT*sp); float len=mix(.055,.008,uSnow); q.y+=aE.x*len;
        q.x+=aE.x*len*.18+uSnow*sin(uT*.8+aE.y*40.)*.02; vec3 w=(q-vec3(.5,0.,.5))*uB+uC; vA=step(aE.y,uK)*(aE.x*.8+.1+uSnow*.6)*smoothstep(1.,.85,q.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(.84,.92,1.,vA*.55); }',
    })
    return [g, m]
  }, [n])
  useEffect(() => prewarm(() => [new THREE.LineSegments(geo, mat)]), [geo, mat])
  useFrame(() => {
    if (stage !== 'state' && stage !== 'india') return
    const st = stage === 'state', snow = st && precip.mode === 'snow' && season === 'winter'
    const k = st ? (snow ? 0.9 : now.rain * precip.k) : now.rain * 0.7
    const u = mat.uniforms
    u.uK.value += (k - u.uK.value) * (k < 0.02 ? 0.25 : 0.05); if (k > 0.02) u.uSnow.value = snow ? 1 : 0
    st ? (u.uB.value.set(17, 9, 15), u.uC.value.set(0, 0, 0)) : (u.uB.value.set(30, 8, 30), u.uC.value.set(1.5, 0, 2))
    ref.current.visible = u.uK.value > 0.02
  })
  return <lineSegments ref={ref} geometry={geo} material={mat} frustumCulled={false} renderOrder={21} />
}
