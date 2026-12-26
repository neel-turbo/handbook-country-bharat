import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { veil } from './rig'
import { noise } from './glsl'

/** One full-screen triangle, drawn only when something is visible. */
export default function Veil() {
  const ref = useRef()
  const [geo, mat] = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    const m = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { uF: { value: 0 }, uC: { value: 0 }, uB: { value: 1 }, uT: { value: 0 }, uA: { value: 1.6 } },
      vertexShader: `varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 v; uniform float uF,uC,uB,uT,uA; ${noise}
        void main(){
          vec2 p=v*vec2(uA,1.); float r=length(p);
          float flash=uF*smoothstep(2.6,0.,r*(1.2-uF*.8));
          vec3 c=vec3(1.,.97,.92); float a=clamp(flash*1.6,0.,1.);
          if(uC>.001){
            // clouds rush past the camera
            float z=uC*2.2; vec2 q=p/(.35+z*.55);
            float n=fbm(vec3(q*2.2,uT*.12))*.65+fbm(vec3(q*5.3+4.,uT*.2))*.35;
            float cov=smoothstep(1.02-uC*1.05,1.18-uC*.55,n+.25*(1.-r*.4));
            float cl=clamp(cov+smoothstep(.72,1.,uC),0.,1.);
            c=mix(c,mix(vec3(.63,.72,.80),vec3(.95,.97,.98),n*1.3),step(a,.01)); a=max(a,cl);
          }
          c=mix(c,vec3(.004,.006,.012),uB); a=max(a,uB);
          gl_FragColor=vec4(c,a);
        }`,
    })
    return [g, m]
  }, [])
  useFrame(({ clock, size }) => {
    const u = mat.uniforms
    u.uF.value = veil.flash; u.uC.value = veil.cloud; u.uB.value = veil.fade
    u.uT.value = clock.elapsedTime; u.uA.value = size.width / size.height
    ref.current.visible = veil.flash + veil.cloud + veil.fade > 0.002
  })
  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} renderOrder={9999} />
}
