import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { cosmos } from './rig'
import { asset, useStore } from '../store'
import { noise } from './glsl'

/** All matter in the scene: one draw call, moved entirely on the GPU. */
export function Matter() {
  const low = useStore((s) => s.quality === 'low')
  const N = low ? 16000 : 42000
  const ref = useRef()
  const [geo, mat] = useMemo(() => {
    const dir = new Float32Array(N * 3), rnd = new Float32Array(N * 4)
    let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < N; i++) {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, q = Math.sqrt(1 - u * u)
      dir.set([q * Math.cos(a), u, q * Math.sin(a)], i * 3)
      rnd.set([R(), R(), R(), R()], i * 4)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(dir, 3))
    g.setAttribute('aR', new THREE.BufferAttribute(rnd, 4))
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uG: { value: 0 }, uP: { value: 1 }, uSun: { value: new THREE.Vector3() }, uFade: { value: 1 } },
      vertexShader: `attribute vec4 aR; uniform float uT,uG,uP; uniform vec3 uSun; varying vec3 vC; varying float vA; ${noise}
        void main(){
          float t=max(uT,0.);
          // decelerating expansion: every shell keeps its own speed
          float sp=pow(aR.x,.45); float R=95.*sp*(1.-exp(-t*(.55+aR.y*.35)));
          vec3 p=position*R;
          vec3 w=vec3(vnoise(position*2.6+aR.z*3.),vnoise(position*2.6+11.),vnoise(position*2.6+23.))-.5;
          p+=w*R*.75;                                       // filaments
          float c=cos(t*.06*(1.2-sp)),s=sin(t*.06*(1.2-sp)); p.xz=mat2(c,-s,s,c)*p.xz;
          // half of the matter falls into a disc around the newborn Sun
          float join=step(aR.w,.55); float g=smoothstep(aR.y*.5,.5+aR.y*.5,uG)*join;
          float ang=aR.x*6.283+uG*7.*(1.3-aR.z)+aR.y*9.; float rad=mix(26.,1.5,pow(uG,1.4))*(.15+aR.z);
          vec3 disc=uSun+vec3(cos(ang)*rad,(aR.y-.5)*rad*.10,sin(ang)*rad);
          p=mix(p,disc,g);
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          float heat=exp(-t*.55);
          vec3 cool=mix(vec3(1.,.48,.20),mix(vec3(.50,.62,1.),vec3(.93,.36,.55),aR.z),step(.38,aR.y));
          vC=mix(cool,vec3(.75,.86,1.),heat*.85); vC=mix(vC,vec3(1.,.66,.28),g*.9);
          float size=(1.+2.6*pow(aR.z,6.))*(1.+heat*2.2);
          gl_PointSize=clamp(size*uP*46./-mv.z,.8,7.*uP);
          vA=(1.-join*smoothstep(.72,1.,uG))*step(.001,uT)*smoothstep(-1.,-6.,mv.z);
        }`,
      fragmentShader: `varying vec3 vC; varying float vA; uniform float uFade; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vC*(1.+a),a*vA*uFade*.85);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    })
    return [g, m]
  }, [N])
  useFrame(({ gl }) => {
    mat.uniforms.uT.value = cosmos.t
    mat.uniforms.uG.value = cosmos.gather
    mat.uniforms.uP.value = gl.getPixelRatio()
    mat.uniforms.uSun.value.set(0, 0, sunZ())
    mat.uniforms.uFade.value = 1 - cosmos.stars * 0.75
    ref.current.visible = cosmos.t > 0.001 && cosmos.stars < 0.999
  })
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}

/** The Sun is born near the viewer and falls back along -Z to its place at the centre of the system. */
export const SUN_NEAR = 4, SUN_FAR = -96
export const sunZ = () => SUN_NEAR + (SUN_FAR - SUN_NEAR) * cosmos.sun

// turned so that the bright heart of the Milky Way lies ahead of the Sun
const SKY = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0.94, -0.35).normalize(), new THREE.Vector3(0.12, -0.3, -0.95).normalize()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 1.9, 0.35)))

/** Sky: hot plasma just after the bang, then the real Milky Way (ESA Gaia). */
export function Sky() {
  const map = useTexture(asset('tex/milkyway.webp'))
  const ref = useRef()
  const mat = useMemo(() => {
    map.colorSpace = THREE.SRGBColorSpace
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uMap: { value: map }, uP: { value: 0 }, uS: { value: 0 }, uT: { value: 0 } },
      vertexShader: `varying vec3 vD; varying vec2 vUv; void main(){ vUv=uv; vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 vD; varying vec2 vUv; uniform sampler2D uMap; uniform float uP,uS,uT; ${noise}
        void main(){ vec3 d=normalize(vD); vec3 c=vec3(0.);
          if(uP>.002){ float n=fbm(d*4.4+uT*.05); float m=fbm(d*13.+n*3.);
            vec3 a=mix(vec3(.16,.02,.02),vec3(1.,.34,.07),smoothstep(.34,.62,n)); a=mix(a,vec3(1.,.86,.55),smoothstep(.55,.78,n*.6+m*.45)); a=mix(a,vec3(.42,.62,1.),smoothstep(.62,.86,m)*.55);
            c+=a*uP*uP*(.35+n*.6); }
          if(uS>.002){ vec3 m=texture2D(uMap,vUv).rgb; m=mix(vec3(dot(m,vec3(.33))),m,.7); c+=pow(max(m,0.),vec3(1.15))*uS*.42;
            vec3 g=floor(d*210.); float h=hash(g); vec3 f=fract(d*210.)-.5; float st=step(.9955,h)*smoothstep(.42,.0,length(f));
            c+=st*mix(vec3(1.,.82,.62),vec3(.7,.82,1.),fract(h*913.))*uS*(.5+.9*fract(h*7717.)); }
          gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    })
  }, [map])
  useFrame(({ clock }) => {
    mat.uniforms.uP.value = cosmos.plasma
    mat.uniforms.uS.value = cosmos.stars
    mat.uniforms.uT.value = clock.elapsedTime
  })
  return (
    <mesh ref={ref} material={mat} frustumCulled={false} renderOrder={-10} quaternion={SKY}>
      <sphereGeometry args={[10, 48, 32]} />
    </mesh>
  )
}

/** The point before time, seen as a tight glow with a lensing ring. */
export function Singularity() {
  const ref = useRef()
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uB: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){ v=uv-.5; vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); mv.xy+=position.xy; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 v; uniform float uT,uB; void main(){ float r=length(v)*2.; float b=uB;
      float pulse=.75+.25*sin(uT*6.); float core=exp(-r*r*(9000.-5200.*pulse))*2.4; float halo=exp(-r*26.)*.32*pulse;
      float rr=(r-.062-.006*sin(uT*2.))*210.; float ring=exp(-rr*rr)*.16;
      float q=(r-b*1.05)*(26.-b*17.); float sw=exp(-q*q)*(1.-b)*(1.-b)*1.9*step(.001,b);
      vec3 c=vec3(.82,.90,1.)*(core+halo+ring)*(1.-smoothstep(0.,.06,b))+vec3(1.,.78,.52)*sw;
      gl_FragColor=vec4(c*smoothstep(1.,.86,r),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  }), [])
  useFrame(({ clock }) => {
    mat.uniforms.uT.value = clock.elapsedTime
    mat.uniforms.uB.value = Math.min(1, cosmos.t / 2.6)
    ref.current.visible = cosmos.t < 2.6 && cosmos.gather === 0
  })
  return <mesh ref={ref} material={mat} frustumCulled={false}><planeGeometry args={[60, 60]} /></mesh>
}
