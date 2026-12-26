import * as THREE from 'three'

export const DW = 32 // width of the per-district data texture

/** One texel per district: r = lift, g = highlight, b = dim, a = unused. */
export function liftTexture(n) {
  const h = Math.ceil(n / DW), data = new Float32Array(DW * h * 4)
  const t = new THREE.DataTexture(data, DW, h, THREE.RGBAFormat, THREE.FloatType)
  t.needsUpdate = true
  return t
}
/** One texel per district: rgb = paint colour, a = strength. */
export function paintTexture(n) {
  const h = Math.ceil(n / DW), t = new THREE.DataTexture(new Float32Array(DW * h * 4), DW, h, THREE.RGBAFormat, THREE.FloatType)
  t.needsUpdate = true
  return t
}

/** Level ground under each 3D object: x, y, radius, height. A radius of -FALL switches one off, -9 ends the list. */
export const PADS = 24, FALL = 0.55
export const padUniform = (list = []) => ({ value: Array.from({ length: PADS }, (_, i) => new THREE.Vector4(...(list[i] ?? [0, 0, -9, 0]))) })
/** The same levelling for the processor, so that picking and labels agree with the picture. */
export function level(x, y, z, pads) {
  let W = 0, H = 0, Q = 0
  for (const [px, py, r, h] of pads) { const g = Math.hypot(x - px, y - py); if (g > r + FALL) continue; const t = Math.max(0, Math.min(1, (g - r) / FALL)), q = 1 - t * t * (3 - 2 * t), w = q / (1.002 - q); W += w; H += w * h; Q = Math.max(Q, q) }
  return Q > 0 ? z + (H / W - z) * Q : z
}

const vDecl = `attribute float aId; uniform vec4 uPads[${PADS}]; varying float vPad; uniform sampler2D uData,uHeight; uniform float uBase,uAmp,uH0,uOff; varying vec2 vM; varying float vTop,vWall,vZ; varying vec3 vFx; varying vec2 vP;
#ifdef SOLID
attribute vec4 aN;
#else
#define aN vec4(0.)
#endif
flat varying int vId;`
const vPos = `ivec2 tx=ivec2(int(aId+.5)%${DW},int(aId+.5)/${DW}); vec4 D=texelFetch(uData,tx,0); float hh=max(texture2D(uHeight,uv).r-uH0,0.);
  vM=uv; vTop=position.z; vWall=aN.z; vFx=D.rgb; vP=position.xy; vId=int(aId+.5);
  float gz=hh*uAmp,pw=0.,ph=0.; vPad=0.;
  for(int i=0;i<${PADS};i++){ vec4 p=uPads[i]; if(p.z<-1.) break; float q=1.-smoothstep(p.z,p.z+${FALL.toFixed(2)},distance(position.xy,p.xy)); if(q<=0.) continue; float w=q/(1.002-q); pw+=w; ph+=w*p.w; vPad=max(vPad,q); }
  if(vPad>0.) gz=mix(gz,ph/pw,vPad);
  vec3 transformed=vec3(position.xy,position.z*(uBase+gz+D.r)+uOff); vZ=transformed.z;`

/** Adds district lifting and terrain height to any built-in material, so lights and shadows keep working. */
export function patchVertex(mat, uniforms, solid) {
  if (solid) mat.defines = { ...mat.defines, SOLID: 1 }
  const prev = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => {
    prev?.call(mat, s, r)
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${vDecl}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=aN.z>.5?vec3(aN.xy,0.):vec3(0.,0.,1.);')
      .replace('#include <begin_vertex>', vPos)
  }
  return mat
}

export function solidMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uLand,uMask,uHeight,uPaint,uGrain; uniform mat3 normalMatrix; uniform vec4 uGrad; uniform vec3 uWall,uHot; uniform float uNight,uSnow,uGreen,uAmp,uDetail,uPaintK,uTime,uH0;
        varying vec2 vM,vP; varying float vTop,vWall,vZ,vPad; varying vec3 vFx; flat varying int vId;`)
      .replace('#include <map_fragment>', `
        vec3 land=texture2D(uLand,vM).rgb; float hgt=texture2D(uHeight,vM).r;
        float dn=texture2D(uGrain,vP*uDetail/32.).r-.46; land*=(1.+dn*.8)*(.93+.14*texture2D(uGrain,vP*uDetail*7./64.).g);
        float lum=dot(land,vec3(.3,.59,.11));
        land=mix(land,vec3(lum)*vec3(.72,1.12,.55),clamp(uGreen,0.,1.)*.55*(1.-smoothstep(.4,.6,hgt)));
        land=mix(land,vec3(lum)*vec3(1.32,1.02,.62),clamp(-uGreen,0.,1.)*.45*(1.-smoothstep(.4,.6,hgt)));
        vec4 pt=texelFetch(uPaint,ivec2(vId%${DW},vId/${DW}),0); float tint=1.-step(.6,pt.a); land=mix(land,pt.rgb*(.62+lum*1.1),pt.a*uPaintK*tint);
        float snow=smoothstep(uSnow,uSnow+.10,hgt+dn*.12); land=mix(land,vec3(.86,.90,.96),snow*.9);
        land=pow(max(land,0.),vec3(.86))*1.12;
        land=mix(land,pt.rgb*(.92+dn*.35),pt.a*uPaintK*(1.-tint));
        float strat=.72+.28*smoothstep(-.2,.2,sin(vZ*26.+texture2D(uGrain,vec2((vP.x+vP.y)*3.,vZ*2.)/32.).r*5.)); vec3 wall=mix(uWall*.42,uWall,smoothstep(0.,1.,vTop))*strat;
        wall=mix(wall,uHot*(.35+.65*vTop),vFx.g*.75);
        vec3 col=mix(land,wall,step(.5,vWall));
        col=mix(col,col*1.22+uHot*.05,vFx.g*(1.-step(.5,vWall)));
        col=mix(col,vec3(dot(col,vec3(.3,.59,.11)))*vec3(.20,.30,.34),vFx.b*.82);
        diffuseColor.rgb=col;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if(vWall<.5){ float e=1./1536.; float hx=texture2D(uHeight,vM+vec2(e,0.)).r-texture2D(uHeight,vM-vec2(e,0.)).r; float hy=texture2D(uHeight,vM+vec2(0.,e)).r-texture2D(uHeight,vM-vec2(0.,e)).r;
          vec2 sl=(texture2D(uGrain,vP*uDetail*2.5/64.).ba-.5)*2.4; float fl=uGrad.x*(1.-vPad);
          vec3 on=normalize(vec3(-hx*fl-sl.x*uGrad.z,-hy*fl-sl.y*uGrad.z,1.)); normal=normalize(normalMatrix*on); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float cl=texture2D(uMask,vM).r; totalEmissiveRadiance+=vec3(1.,.66,.30)*cl*uNight*1.9*(1.-step(.5,vWall))*(1.-vFx.b*.8);
        totalEmissiveRadiance+=uHot*vFx.g*step(.5,vWall)*.35;`)
  }
  m.customProgramCacheKey = () => 'map-solid'
  return patchVertex(m, U, true)
}

/** Same displacement for the shadow pass: a lifted state throws its shadow on its neighbours. */
export const depthMaterial = (U) => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customProgramCacheKey = () => 'map-depth'; return patchVertex(m, U, true) }

export function lineMaterial(U, color, opacity, { ribbon = false } = {}) {
  const m = ribbon ? new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }) : new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFx; uniform vec3 uHot; uniform float uNight;')
      .replace('#include <color_fragment>', `diffuseColor.rgb=mix(diffuseColor.rgb,${ribbon ? 'vec3(1.)' : 'uHot*1.4+.25'},vFx.g); diffuseColor.a*=mix(1.,${ribbon ? '1.6' : '1.8'},vFx.g)*(1.-vFx.b*.85)*(1.-uNight*.45); diffuseColor.a=min(diffuseColor.a,1.);`)
  }
  m.customProgramCacheKey = () => (ribbon ? 'map-ribbon' : 'map-lines')
  return patchVertex(m, { ...U, uOff: { value: ribbon ? 0.014 : 0.01 } }, false)
}

/** Sea and neighbouring land around India. */
export function seaMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, transparent: true })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHeight; uniform float uAmp; varying vec2 vM,vQ;')
      .replace('#include <begin_vertex>', 'vM=uv; vQ=position.xy; vec3 transformed=vec3(position.xy,texture2D(uHeight,uv).r*uAmp*.92-.05);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uLand,uMask,uHeight,uGrain; uniform mat3 normalMatrix; uniform float uTime,uNight,uSnow; uniform vec4 uGrad; varying vec2 vM,vQ;`)
      .replace('#include <map_fragment>', `
        vec3 mk=texture2D(uMask,vM).rgb; float landK=smoothstep(.35,.65,mk.g); vec3 l=texture2D(uLand,vM).rgb; float lu=dot(l,vec3(.3,.59,.11));
        float hg=texture2D(uHeight,vM).r; vec3 nb=mix(vec3(lu)*vec3(.62,.74,.76),l,.34)*.55; nb=mix(nb,vec3(.40,.46,.50),smoothstep(uSnow,uSnow+.1,hg)*.7);
        float sh=mk.b; vec2 dr=vec2(uTime*.012,-uTime*.009); float w=.5*(texture2D(uGrain,vQ*1.1/32.+dr*.4).r+texture2D(uGrain,vQ.yx*1.3/32.-dr*.3).r); vec3 deep=vec3(.004,.050,.082), mid=vec3(.008,.155,.19), shal=vec3(.055,.42,.42);
        vec3 sea=mix(deep,mid,smoothstep(.0,.45,sh+w*.22)); sea=mix(sea,shal,smoothstep(.38,.95,sh)); 
        float foam=smoothstep(.78,.9,sh)*smoothstep(.5,.66,texture2D(uGrain,vQ*7./32.+dr*2.).r); sea=mix(sea,vec3(.65,.85,.85),foam*.35);
        diffuseColor.rgb=mix(sea,nb,landK);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.34,.95,landK);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        { float e=1./1536.; float hx=(texture2D(uHeight,vM+vec2(e,0.)).r-hg)*2.; float hy=(texture2D(uHeight,vM+vec2(0.,e)).r-hg)*2.;
          vec2 q=vQ*3.2/64.; vec2 ab=(texture2D(uGrain,q+dr).ba+texture2D(uGrain,q.yx*1.17-dr*.8).ba-1.)*1.5; float a=ab.x,b=ab.y;
          vec3 on=mix(normalize(vec3(-a*.32,-b*.32,1.)),normalize(vec3(-hx*uGrad.x,-hy*uGrad.x,1.)),landK); normal=normalize(normalMatrix*on); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.66,.30)*mk.r*uNight*.55*landK;`)
      .replace('#include <opaque_fragment>', `float rr=length((vQ-vec2(1.5,-2.))/vec2(19.5,19.)); diffuseColor.a=1.-smoothstep(.62,.99,rr); #include <opaque_fragment>`.replace('; #include', ';\n#include'))
  }
  m.customProgramCacheKey = () => 'map-sea'
  return m
}
