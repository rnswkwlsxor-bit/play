// 렌더러, 스프라이트(탄·입자·바닥 표시), 사계절 무대
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { floor, deco } from './maps.js';
import { part, bake, G as geo, charMat } from './models.js';

export let ARENA = 12.5; export const BASE = 12.5, setArena = v => { ARENA = v; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

/* ---------- 모양 번호 ---------- */
export const S = { SOFT: 0, ORB: 1, POISON: 2, RING: 3, PETAL: 4, STREAK: 6, STAR: 7, DASHRING: 8, WARN: 9, LINE: 10, COIN: 11, FIRE: 13, CAKE: 15, ARC: 16, SPARK: 17, SMOKE: 18, VORTEX: 19, FLAME: 20, BLAST: 21, PILLAR: 22, TOAST: 23, CORN: 24 };

const VERT = `
attribute vec4 aPos; attribute vec4 aSize; attribute vec4 aCol;
varying vec2 vU; varying vec4 vC; varying vec2 vS;
void main(){
  vU = position.xy*2.; vC = aCol; vS = aSize.zw;
  float c=cos(aPos.w), s=sin(aPos.w);
  vec2 p = position.xy*2.*aSize.xy;
  p = vec2(p.x*c-p.y*s, p.x*s+p.y*c);
#ifdef FLAT
  gl_Position = projectionMatrix*viewMatrix*vec4(aPos.x+p.x, aPos.y, aPos.z+p.y, 1.);
#else
  vec4 mv = viewMatrix*vec4(aPos.xyz,1.); mv.xy += p;
  gl_Position = projectionMatrix*mv;
#ifdef BIAS
  vec4 q = projectionMatrix*vec4(mv.xy, min(mv.z+BIAS,-1.), 1.); gl_Position.z = q.z/q.w*gl_Position.w;
#endif
#endif
}`;
const FRAG = `
precision highp float;
uniform float uT,uD; varying vec2 vU; varying vec4 vC; varying vec2 vS;
float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
void main(){
  float d=length(vU); int k=int(vS.x+.5); float t=vS.y; vec3 c=pow(vC.rgb,vec3(1.9)); float a=0.;
  float an=atan(vU.y,vU.x);
  if(k==0){ a=pow(max(0.,1.-d),2.); }
  else if(k==1){
    float core=smoothstep(.36,.12,d), body=smoothstep(.62,.56,d), line=smoothstep(.76,.70,d);
    vec3 o=mix(c*.10,c*1.25,body); o=mix(o,vec3(1.35,.95,.42),core);
    float gl=pow(max(0.,1.-d),1.6)*.4; c=mix(c,o,line); a=max(line,gl);
  }
  else if(k==2){
    float r=.56+.26*pow(abs(sin(an*3.5+uT*3.)),.6);
    float body=smoothstep(r+.03,r-.03,d), rim=smoothstep(r-.17,r-.05,d);
    float eye=smoothstep(.2,.12,d);
    vec3 o=mix(vec3(.10,.0,.17),c*1.5,rim); o=mix(o,vec3(1.8,.5,2.),eye);
    float gl=pow(max(0.,1.-d),1.5)*.4; c=mix(c,o,body); a=max(body,gl);
  }
  else if(k==3){ a=smoothstep(1.,.93,d)*smoothstep(.72+t*.2,.95,d); }
  else if(k==4){ a=smoothstep(1.,.8,length(vec2(vU.x,vU.y*1.8+vU.x*vU.x*.5-.2))); }
  else if(k==6){ a=(1.-abs(vU.x))*pow(max(0.,1.-abs(vU.y)),2.); }
  else if(k==7){ float q=pow(abs(vU.x),.55)+pow(abs(vU.y),.55); a=smoothstep(1.,.35,q); }
  else if(k==8){ float w=smoothstep(1.,.97,d)*smoothstep(.93,.96,d); a=w*step(.45,fract((an+uT*1.6)*2.5464)); a+=smoothstep(1.,.2,1.-d)*step(d,1.)*.13*(.6+.4*sin(d*16.+uT*22.)); }
  else if(k==9){ float e=smoothstep(1.,.97,d)*smoothstep(.90,.95,d); float f=step(d,t); a=step(d,1.)*(.16+.26*f)+e; }
  else if(k==10){ float e=smoothstep(.8,.95,abs(vU.y)); float f=step(vU.x*.5+.5,t); a=.16+.3*f+e*.7; a*=smoothstep(1.,.96,abs(vU.x)); }
  else if(k==11){ float h=step(max(abs(vU.x),abs(vU.y)),.26); a=smoothstep(.92,.84,d)*(1.-h); c*=d>.68?.55:1.; }
  else if(k==13){ float h=smoothstep(.5,.15,d); c=mix(c,vec3(1.9,1.8,1.5),h); a=pow(max(0.,1.-d),1.3)*1.3; }
  else if(k==15){ vec2 q=vec2(vU.x,vU.y); float b=length(vec2(q.x*.8,(q.y)*1.1)); a=smoothstep(.8,.72,b); c=q.y>.22?vec3(1.,.45,.55):(q.y>-.22?vec3(1.,.97,.9):vec3(.4,.85,.55)); c*=b>.62?.4:1.; }
  else if(k==16){ float q=fract(an/6.2831853+.75); q=1.-q; float w=smoothstep(1.,.96,d)*smoothstep(.80,.84,d); a=w*(q<t?1.:.22); if(q>=t)c=vec3(.03,.0,.06); }
  else if(k==17){ float x=vU.x*.5+.5; float w=mix(.12,1.,x); float y=abs(vU.y)/w; a=smoothstep(1.,.1,y)*x*smoothstep(1.,.86,x); c=mix(c,vec3(2.,1.8,1.5),smoothstep(.45,.0,y)*x*x*.8); }
  else if(k==18){ float n=N(vU*2.2+t*17.+uT*.35)*.6+N(vU*4.6-t*9.)*.4; a=smoothstep(1.,.25,d+(n-.5)*.75); c*=.65+.6*n+.25*vU.y; a*=.75; }
  else if(k==19){ float q=an+4.2*pow(d,.55)+uT*9.; float s=.5+.5*sin(q*4.); s=pow(s,3.); float s2=pow(.5+.5*sin(q*9.+d*7.),6.); a=(s*.55+s2*.4)*smoothstep(1.,.75,d)*smoothstep(.08,.35,d); a+=.16*smoothstep(1.,.0,d); }
  else if(k==20){ float n=N(vec2(an*2.2,d*3.-uT*7.)+t)*.5+N(vU*3.2+vec2(uT*3.,-uT*4.))*.5; float r=d+(n-.5)*.55; float core=smoothstep(.42,.12,r), mid=smoothstep(.78,.35,r); a=mid+pow(max(0.,1.-d),2.)*.5; c=mix(c*1.1,mix(c*1.3+vec3(.35,.22,.02),vec3(2.1,1.9,1.4),core),mid); }
  else if(k==21){ float n=N(vU*2.6+vS.y*3.)*.55+N(vU*5.5-vS.y*5.)*.45; float e=mix(.55,1.,sqrt(t)); float body=smoothstep(e,e-.28,d); float dis=smoothstep(t*1.15-.18,t*1.15+.12,n); a=body*dis; float hot=clamp((n-t)*1.8+.25-d*.4,0.,1.); c=mix(c*.55,mix(c*1.4,vec3(2.3,2.,1.5),smoothstep(.45,.95,hot)),smoothstep(.05,.5,hot)); }
  else if(k==22){ float x=abs(vU.x); a=pow(max(0.,1.-x),2.)*smoothstep(-1.,-.7,vU.y)*smoothstep(1.,-.2,vU.y); c=mix(c,vec3(1.8,1.7,1.4),smoothstep(.35,.0,x)); }
  else if(k==23){ vec2 q=abs(vU)-vec2(.5,.52); float e=length(max(q,0.))+min(max(q.x,q.y),0.)-.24; if(vU.y>.1)e=min(e,length(vec2(abs(vU.x)-.38,vU.y-.45))-.42); a=smoothstep(.04,.0,e); c=mix(vec3(.62,.26,.06),vec3(1.,.72,.34),smoothstep(-.06,-.16,e)); c*=.86+.2*N(vU*6.); }
  else if(k==24){ float e=1.; for(int i=0;i<4;i++){float w=float(i)*1.57+.4;e=min(e,length(vU-vec2(cos(w),sin(w))*.36)-.4);} a=smoothstep(.04,.0,e); c=mix(vec3(.8,.5,.15),vec3(1.1,1.05,.92),smoothstep(-.02,-.2,e)); c=mix(c,vec3(1.,.7,.2),smoothstep(.2,.05,d)); }
  a*=vC.a; if(a<.004)discard;
#ifdef GLOW
  // 빛을 그냥 더하지 않고 색을 지키며 겹친다. 아무리 쌓여도 하얗게 타지 않는다
  float m=max(c.r,max(c.g,c.b)); c*=min(1.,1.3/max(m,.001)); a=min(a,1.)*uD; gl_FragColor=vec4(c*a,a*.62);
#else
  gl_FragColor=vec4(c,min(a,1.));
#endif
}`;

export class Sprites {
  constructor(scene, max, { flat = false, add = false, order = 0, depth = true, bias = 0 } = {}) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1);
    g.index = p.index; g.setAttribute('position', p.attributes.position);
    this.p = new Float32Array(max * 4); this.s = new Float32Array(max * 4); this.c = new Float32Array(max * 4);
    this.at = [['aPos', this.p], ['aSize', this.s], ['aCol', this.c]].map(([n, a]) => {
      const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b;
    });
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: { value: 0 }, uD: { value: 1 } }, transparent: true, depthWrite: false, depthTest: depth, side: THREE.DoubleSide, blending: add ? THREE.CustomBlending : THREE.NormalBlending, blendSrc: add ? THREE.OneFactor : THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: { ...(flat ? { FLAT: 1 } : bias ? { BIAS: bias.toFixed(1) } : {}), ...(add ? { GLOW: 1 } : {}) } });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
    this.g = g; this.max = max; this.n = 0; scene.add(this.mesh);
  }
  add(x, y, z, sx, sy, rot, shape, r, g, b, a = 1, t = 0) {
    if (this.n >= this.max) return;
    const i = this.n++ * 4, { p, s, c } = this;
    p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = rot; s[i] = sx; s[i + 1] = sy; s[i + 2] = shape; s[i + 3] = t; c[i] = r; c[i + 1] = g; c[i + 2] = b; c[i + 3] = a;
  }
  flush(time) {
    this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.m.uniforms.uT.value = time;
    for (const b of this.at) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; }
    this.n = 0;
  }
}

/* ---------- 입자 ---------- */
export class Particles {
  constructor(max) { this.max = max; this.a = []; this.free = []; this.k = 1; }
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, shape = 0, grav = 0, drag = 0, grow = 0) {
    if (this.a.length >= this.max) return;
    const o = this.free.pop() || {};
    o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.t = o.l = life; o.s = size; o.r = r; o.g = g; o.b = b; o.k = shape; o.gr = grav; o.d = drag; o.w = grow; o.a = rnd(6.28); this.a.push(o);
  }
  burst(x, y, z, n, spd, life, size, [r, g, b], shape = 0, grav = 6) {
    n = Math.ceil(n * this.k); for (let i = 0; i < n; i++) { const a = rnd(6.28), u = rnd(-.2, 1), v = spd * rnd(.35, 1); this.emit(x, y, z, Math.cos(a) * v, u * v, Math.sin(a) * v, life * rnd(.6, 1.1), size * rnd(.6, 1.2), r, g, b, shape, grav, 2.2); }
  }
  sparks(x, y, z, n, spd, [r, g, b], size = .3, dir = null, spread = 6.28, up = 1) { n = Math.ceil(n * this.k); for (let i = 0; i < n; i++) { const a = dir === null ? rnd(6.28) : dir + rnd(-spread / 2, spread / 2), v = spd * rnd(.35, 1.15); this.emit(x, y, z, Math.cos(a) * v, rnd(.1, 1) * spd * .6 * up, Math.sin(a) * v, rnd(.25, .6), size * rnd(.6, 1.2), r, g, b, 17, 16, 1.6); } }
  smoke(x, y, z, n, spd, size, [r, g, b], life = 1) { n = Math.ceil(n * this.k); for (let i = 0; i < n; i++) { const a = rnd(6.28), v = spd * rnd(.2, 1); this.emit(x + Math.cos(a) * .3, y, z + Math.sin(a) * .3, Math.cos(a) * v, rnd(.4, 1.6), Math.sin(a) * v, life * rnd(.6, 1.1), size * rnd(.6, 1), r, g, b, 18, -.6, 2.4, size * 1.1); } }
  update(dt, spr, flat, smk) {
    const A = this.a; let E = 0; for (let i = spr.n * 4 - 4; i >= 0; i -= 4) E += Math.min(30, spr.s[i] * spr.s[i + 1]) * Math.min(1, spr.c[i + 3]) * .6;
    for (let i = A.length - 1; i >= 0; i--) {
      const o = A[i]; o.t -= dt;
      if (o.t <= 0) { A[i] = A[A.length - 1]; A.pop(); this.free.push(o); continue; }
      const k = Math.max(0, 1 - o.d * dt); o.vx *= k; o.vz *= k; o.vy = o.vy * k - o.gr * dt;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < .05) { o.y = .05; o.vy *= -.35; }
      const f = o.t / o.l, s = (o.s + o.w * (1 - f)) * (o.w ? 1 : Math.sqrt(f)); if (o.k !== 17 && o.k !== 18 && o.k !== S.RING) E += Math.min(30, s * s) * f;
      if (o.k === 17) { const sx = o.vx, sy = o.vy * .6 - o.vz * .8, v = Math.hypot(sx, sy), L = o.s * (.7 + v * .13); spr.add(o.x, o.y, o.z, L, o.s * .3, Math.atan2(sy, sx), 17, o.r, o.g, o.b, Math.min(1, f * 1.6)); } else if (o.k === 18) smk.add(o.x, o.y, o.z, s, s, 0, 18, o.r, o.g, o.b, f * .55 * Math.min(1, (1 - f) * 6), o.a); else if (o.k === 21) spr.add(o.x, o.y, o.z, s, s, 0, 21, o.r, o.g, o.b, 1, 1 - f); else if (o.k === 22) spr.add(o.x, o.y, o.z, o.s * (.3 + .7 * f), 5, 0, 22, o.r, o.g, o.b, f); else if (o.k === S.RING) flat.add(o.x, .12, o.z, s, s, 0, o.k, o.r, o.g, o.b, f); else spr.add(o.x, o.y, o.z, s, s, o.a, o.k, o.r, o.g, o.b, o.w ? f : Math.min(1, f * 2));
    }
    // 큰 빛이 많이 겹칠수록 하나하나를 옅게 해서 탄과 물건이 보이게 한다
    const D = spr.m.uniforms.uD, w = Math.max(.3, 1 / (1 + Math.max(0, E - 10) / 45)); D.value += (w - D.value) * Math.min(1, dt * 12);
  }
}

/* ---------- 계절 ---------- */
export const SEASONS = [
  { name: '봄', sub: '꽃 피는 밤 언덕', top: 0x3b2566, mid: 0xc4699b, low: 0xffc3b0, sea: [0xd987ab, 0xffd9cf], key: 0xffd9c4, keyI: 2.5, hemi: [0xf3b9e6, 0x4b6a4a], hemiI: 1.35, ground: ['#3f6b45', '#4d7d4c', '#2f5a41'], stone: '#8d8290', leaf: [0xff9cc4, 0xffb9d6, 0xf57fb0], bush: 0x5b9150, petal: [1, .62, .78] },
  { name: '여름', sub: '비 내리는 연못', top: 0x061a33, mid: 0x146177, low: 0x4cc0a8, sea: [0x0e4a5e, 0x3fa79b], key: 0xbfe9ff, keyI: 2.1, hemi: [0x7fd6e6, 0x1d4b3c], hemiI: 1.3, ground: ['#1f5a4a', '#2a6b50', '#174a45'], stone: '#5f7d84', leaf: [0x2f9a63, 0x3fb56f, 0x1f7d58], bush: 0x2e8a5a, petal: [.6, .85, 1] },
  { name: '가을', sub: '단풍 타는 들판', top: 0x33163f, mid: 0xb5442e, low: 0xffb24d, sea: [0xa8402f, 0xf0a25a], key: 0xffcf96, keyI: 2.7, hemi: [0xffb98a, 0x4d3a2a], hemiI: 1.2, ground: ['#57492c', '#665431', '#453c2c'], stone: '#8a7663', leaf: [0xe8482c, 0xf5862b, 0xd32f2f], bush: 0xb5702b, petal: [1, .45, .15] },
  { name: '겨울', sub: '눈 덮인 산마루', top: 0x070b26, mid: 0x2d3f80, low: 0x9fc0ee, sea: [0x3a508f, 0xb4cdf3], key: 0xd6e4ff, keyI: 2.2, hemi: [0xa9c3ff, 0x5a6b95], hemiI: 1.35, ground: ['#6f86ad', '#8098bd', '#5d749f'], stone: '#566489', leaf: [0xdfeaff, 0xf4f8ff, 0xb9cdf0], bush: 0xc9d9f5, petal: [1, 1, 1] },
  { name: '그믐', sub: '달이 사라진 밤', top: 0x05030f, mid: 0x2a1450, low: 0x7a3fb0, sea: [0x1c0f3a, 0x5a2f8f], key: 0xc9b0ff, keyI: 2.3, hemi: [0xa88aff, 0x3a2a5a], hemiI: 1.45, ground: ['#3a3158', '#463b68', '#2c2547'], stone: '#6a5c94', leaf: [0x6a3fb0, 0x8a5ad8, 0x4a2a8a], bush: 0x4f3a86, petal: [.75, .45, 1] },
  { name: '부엌', kind: 'kitchen', top: 0x3a2030, mid: 0xa8584a, low: 0xffc98a, sea: [0x7a3a2c, 0xc98a5a], key: 0xffe6c4, keyI: 2.6, hemi: [0xffdcb8, 0x6a4a3a], hemiI: 1.35, ground: ['#5d3620', '#6b4346', '#573438'], leaf: [0xf0c07a, 0xe8a85a, 0xffd89a], bush: 0xb8805a, petal: [1, .95, .85] },
  { name: '놀이방', kind: 'play', top: 0x1c2a5a, mid: 0x5a6ac0, low: 0xffc4dc, sea: [0x4a5aa8, 0x9ab0f0], key: 0xfff0dc, keyI: 2.5, hemi: [0xc8d4ff, 0x5a4a7a], hemiI: 1.4, ground: ['#3c4a80', '#4a5a94', '#33406e'], leaf: [0xff8fb0, 0x8ad0ff, 0xffe08a], bush: 0x8a7ae0, petal: [1, .85, .3] },
  { name: '목욕탕', kind: 'bath', top: 0x0c3a5a, mid: 0x3a98b8, low: 0xd8f6ff, sea: [0x2a88a8, 0xb8ecf8], key: 0xf0fbff, keyI: 2.3, hemi: [0xc8f0ff, 0x3a6a7a], hemiI: 1.4, ground: ['#2c5f74', '#336c82', '#275668'], leaf: [0xeefaff, 0xd0f0ff, 0xffffff], bush: 0xbfe6f0, petal: [.8, 1, 1.1], wx: 'bubble' },
  { name: '귀신집', kind: 'ghost', top: 0x05080f, mid: 0x1c2c3f, low: 0x3f7a6a, sea: [0x12222c, 0x2f5a50], key: 0xb8ffe0, keyI: 1.9, hemi: [0x8ad8c0, 0x2a2a3a], hemiI: 1.25, ground: ['#352f42', '#3f384e', '#2a2536'], stone: '#5d5670', leaf: [0x3f5a52, 0x2f4a48, 0x55706a], bush: 0x3a5048, petal: [.4, 1.3, .9], wx: 'snow' },
  { name: '용암골', kind: 'lava', top: 0x14060a, mid: 0x5a1a14, low: 0xff7a3a, sea: [0xc8300c, 0xffa040], key: 0xffc8a0, keyI: 2.3, hemi: [0xff9a6a, 0x4a1c14], hemiI: 1.2, ground: ['#3a2b2c', '#463433', '#2c2022'], leaf: [0x4a3634, 0x5a4240, 0x3a2a2a], bush: 0x4a3230, petal: [1.5, .5, .12], wx: 'ember' },
  { name: '구름궁', kind: 'cloud', top: 0x1a1a5a, mid: 0x6a6ad0, low: 0xffd8f0, sea: [0xb8b4f0, 0xffffff], key: 0xfff4dc, keyI: 2.4, hemi: [0xdcd8ff, 0x7a7ab8], hemiI: 1.35, ground: ['#5a64a0', '#6670ae', '#4f5892'], stone: '#8a90c8', leaf: [0xffffff, 0xe4e0ff, 0xffe28a], bush: 0xe8e4ff, petal: [1.3, 1.1, .5] },
  { name: '횡단보도', kind: 'road', top: 0x141a3a, mid: 0x5a4a8a, low: 0xffa87a, sea: [0x3a3f5a, 0x7a7a9a], key: 0xffe4c8, keyI: 2.4, hemi: [0xc0c8f0, 0x3a3f50], hemiI: 1.35, ground: ['#4a4e60', '#545870', '#3f4354'], leaf: [0x6a7090, 0x8088a8, 0x5a607a], bush: 0x5a607a, petal: [1, .9, .7] },
  { name: '지하철역', kind: 'subway', top: 0x10141f, mid: 0x3a4660, low: 0xa8c0d8, sea: [0x23283a, 0x55607a], key: 0xf0f8ff, keyI: 2.3, hemi: [0xd0e0f0, 0x3a4050], hemiI: 1.4, ground: ['#566078', '#4d566c', '#454d62'], leaf: [0x6a7690, 0x8a96b0, 0x55607a], bush: 0x55607a, petal: [.8, .95, 1.1] },
  { name: '놀이터', kind: 'park', top: 0x2a3a7a, mid: 0xc87a9a, low: 0xffd8a0, sea: [0x4a8a6a, 0xa8d8a0], key: 0xffecc8, keyI: 2.6, hemi: [0xf0d8d0, 0x5a6a3a], hemiI: 1.35, ground: ['#8f7650', '#a08860', '#7a6442'], leaf: [0x4a9a50, 0x5cb060, 0x3f8a48], bush: 0x4a9a50, petal: [1, .9, .5] },
  { name: '마트', kind: 'mart', top: 0x2a1c3a, mid: 0x9a5a7a, low: 0xffe4c0, sea: [0x6a4a6a, 0xc8a0b0], key: 0xfffaf0, keyI: 2.4, hemi: [0xf0ecff, 0x5a5468], hemiI: 1.4, ground: ['#6a6478', '#5e586c', '#524c60'], leaf: [0xef4f4a, 0xffc93c, 0x4fba6a], bush: 0xb8a0b0, petal: [1, .8, .6] },
  { name: '눈 쌓인 동네', kind: 'town', top: 0x0a1030, mid: 0x3a4a8a, low: 0xffc8a8, sea: [0x5a70a8, 0xd0e0ff], key: 0xe4ecff, keyI: 2.1, hemi: [0xb8ccff, 0x6a7aa0], hemiI: 1.35, ground: ['#7488b0', '#8094bc', '#667ba4'], leaf: [0xf0f6ff, 0xdce8ff, 0xffffff], bush: 0xe0eaff, petal: [1.1, 1.1, 1.2] }
];

function groundTex(s, i) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), R = N / 2, U = R / 18;
  const tone = () => { x.globalAlpha = 1; const v = x.createRadialGradient(R, R, R * .5, R, R, R); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0008'); x.fillStyle = v; x.fillRect(0, 0, N, N); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }; if (s.kind) { floor(s.kind, x, N, R, U, s, BASE); return tone(); }
  x.fillStyle = s.ground[0]; x.fillRect(0, 0, N, N);
  for (let k = 0; k < 900; k++) { x.globalAlpha = rnd(.06, .22); x.fillStyle = s.ground[k % 3]; x.beginPath(); x.ellipse(rnd(N), rnd(N), rnd(8, 46), rnd(6, 26), rnd(3), 0, 7); x.fill(); }
  x.globalAlpha = .5; for (let k = 0; k < 3600; k++) { const a = rnd(N), b = rnd(N); x.strokeStyle = s.ground[1 + k % 2]; x.lineWidth = 1.4; x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(-3, 3), b - rnd(4, 10)); x.stroke(); }
  // 마당 돌바닥
  const slab = (r0, r1, n, off) => { for (let k = 0; k < n; k++) { const a0 = (k + off) / n * 6.283 + .012, a1 = (k + 1 + off) / n * 6.283 - .012; x.globalAlpha = rnd(.3, .5); x.fillStyle = s.stone; x.beginPath(); x.arc(R, R, r1 * U, a0, a1); x.arc(R, R, r0 * U, a1, a0, true); x.closePath(); x.fill(); x.globalAlpha = .22; x.strokeStyle = '#000'; x.lineWidth = 3; x.stroke(); } };
  slab(BASE + .15, BASE + 1.05, 52, 0); slab(4.6, 5.3, 28, .5); slab(2.1, 4.4, 14, 0); slab(1.2, 1.95, 9, .3);
  // 구름무늬
  x.globalAlpha = .3; x.strokeStyle = s.stone; x.lineWidth = 6; x.lineCap = 'round';
  for (let k = 0; k < 8; k++) { x.save(); x.translate(R, R); x.rotate(k / 8 * 6.283); x.translate(8.6 * U, 0); x.beginPath(); for (let t = 0; t < 9; t += .2) { const r = 4 + t * 4.2; x.lineTo(Math.cos(t) * r, Math.sin(t) * r); } x.stroke(); x.beginPath(); x.arc(38, 40, 22, 2.6, 5.6); x.stroke(); x.restore(); }
  // 계절 장식
  const [r, g, b] = s.petal; x.fillStyle = `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`;
  if (i !== 1) for (let k = 0; k < 520; k++) { const a = rnd(6.28), q = rnd(6, 17.8) * U; x.globalAlpha = rnd(.25, .65); x.beginPath(); x.ellipse(R + Math.cos(a) * q, R + Math.sin(a) * q, rnd(2, 5), rnd(1.5, 3), a, 0, 7); x.fill(); }
  else for (let k = 0; k < 12; k++) { const a = rnd(6.28), q = rnd(5, 12) * U; x.globalAlpha = .28; x.fillStyle = '#9fe6ff'; x.beginPath(); x.ellipse(R + Math.cos(a) * q, R + Math.sin(a) * q, rnd(16, 44), rnd(8, 20), 0, 0, 7); x.fill(); }
  x.globalAlpha = 1; const v = x.createRadialGradient(R, R, R * .5, R, R, R); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0009'); x.fillStyle = v; x.fillRect(0, 0, N, N);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function tree(P, L, x, z, h, s, i) {
  P.push(part(geo.cyl(.16, .34, h, 7), i === 3 ? 0x5b4a63 : 0x5a3a35, [x, h / 2, z], [rnd(-.08, .08), 0, rnd(-.08, .08)]));
  if (i === 3) { for (let k = 0; k < 4; k++) { const r = 1.75 - k * .38; P.push(part(geo.cone(r, 1.5, 8), k % 2 ? 0x49678f : 0x3d5a84, [x, h * .55 + k * .95, z], [0, k, 0]), part(geo.cone(r * .86, .7, 8), 0xf1f6ff, [x, h * .55 + k * .95 + .5, z], [0, k, 0])); } return; }
  P.push(part(geo.cyl(.08, .16, h * .5, 5), 0x5a3a35, [x + .5, h * .75, z], [0, 0, -.8]));
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + rnd(.6), q = k ? rnd(.7, 1.25) : 0, r = rnd(.85, 1.3) * (k ? 1 : 1.25); P.push(part(geo.ico(r, 1), s.leaf[k % 3], [x + Math.cos(a) * q, h + rnd(-.25, .7) + (k ? 0 : .6), z + Math.sin(a) * q], [rnd(3), rnd(3), 0], [1, .82, 1])); }
}
function lanternPost(P, L, x, z) {
  P.push(part(geo.cyl(.42, .5, .3, 6), 0x77727f, [x, .15, z]), part(geo.cyl(.16, .2, 1, 6), 0x8a8492, [x, .75, z]), part(geo.cyl(.42, .3, .2, 6), 0x77727f, [x, 1.3, z]), part(geo.cone(.62, .45, 6), 0x5d5866, [x, 1.98, z]), part(geo.sph(.1), 0x5d5866, [x, 2.25, z]));
  L.push(part(geo.cyl(.26, .26, .42, 6), 0xffb14a, [x, 1.6, z]));
}
function pavilion(P, L, x, z) {
  P.push(part(geo.box(8, .7, 4.6), 0x8a8492, [x, .35, z]), part(geo.box(3, .35, .9), 0x9b95a3, [x, .18, z + 2.7]));
  for (const a of [-3.3, -1.1, 1.1, 3.3]) for (const b of [-1.7, 1.7]) P.push(part(geo.cyl(.2, .22, 3, 8), 0xa8362f, [x + a, 2.2, z + b]));
  P.push(part(geo.box(7.4, .4, .3), 0x2f7f72, [x, 3.6, z + 1.7]), part(geo.box(7.4, .4, .3), 0x2f7f72, [x, 3.6, z - 1.7]), part(geo.box(6.6, 2.4, .15), 0xf0dcb8, [x, 2.1, z - 1.6]));
  // 휘어진 기와지붕
  const R = geo.roof(10.4, 6.4, 2); P.push(part(R, 0x34394d, [x, 3.75, z])); P.push(part(geo.box(5.4, .35, .4), 0x232737, [x, 5.85, z]));
  for (const a of [-2.7, 2.7]) P.push(part(geo.box(.35, .7, .45), 0x232737, [x + a, 6.05, z]));
  for (const a of [-2.2, 0, 2.2]) { P.push(part(geo.cyl(.02, .02, .5, 4), 0x222222, [x + a, 3.2, z + 1.9])); L.push(part(geo.sph(.32), 0xff7a3c, [x + a, 2.75, z + 1.9], [0, 0, 0], [1, 1.15, 1])); }
}

function buildSeason(i) {
  const s = SEASONS[i], P = [], L = [], g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshStandardMaterial({ map: groundTex(s, i), roughness: i === 1 || i === 7 ? .5 : .92 }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; g.add(top);
  // 섬 아래쪽 바위
  const U = []; for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283, r = rnd(15.2, 17); U.push(part(geo.ico(rnd(1.8, 3), 0), k % 2 ? 0x5b4a5e : 0x4a3b52, [Math.cos(a) * r, rnd(-3.2, -1.7), Math.sin(a) * r], [rnd(3), rnd(3), 0], [1, 1.5, 1])); }
  U.push(part(geo.cyl(17.9, 5, 9, 26), 0x4a3b52, [0, -4.6, 0]));
  const under = new THREE.Mesh(bake(U), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); g.add(under);
  if (s.kind) { if (i === 8 || i === 10) pavilion(P, L, 0, -17.4); deco(s.kind, P, L, s); } else { pavilion(P, L, 0, -17.2);
  for (let k = 0; k < 15; k++) { const a = Math.PI * (.93 + k / 14 * 1.14); if (Math.abs(a - 1.5 * Math.PI) < .32) continue; const r = rnd(14.9, 17.2); tree(P, L, Math.cos(a) * r, Math.sin(a) * r, rnd(2.5, 3.7), s, i); }
  for (let k = 0; k < 7; k++) { const a = -.28 + (k + .5) / 7 * (Math.PI + .56); const q = BASE + 1.7; if (k !== 3) lanternPost(P, L, Math.cos(a) * q, Math.sin(a) * q); }
  for (const a of [Math.PI * 1.27, Math.PI * 1.73]) lanternPost(P, L, Math.cos(a) * 14, Math.sin(a) * 14);
  for (let k = 0; k < 46; k++) { const a = rnd(6.283), r = rnd(14.2, 17.4); P.push(part(geo.ico(rnd(.25, .6), 1), k % 3 ? s.bush : 0x7d7784, [Math.cos(a) * r, .15, Math.sin(a) * r], [rnd(3), rnd(3), 0], [1, .7, 1])); }
  for (let k = 0; k < 950; k++) { const a = rnd(6.283), r = 5.6 + Math.sqrt(rnd(1)) * 12, h = rnd(.14, k % 5 ? .34 : .55); if (r > 12.4 && r < 13.7) continue; P.push(part(geo.cone(.05, h, 3), new THREE.Color(s.ground[1]).offsetHSL(0, .05, rnd(.02, .12)).getHex(), [Math.cos(a) * r, h / 2, Math.sin(a) * r], [rnd(-.3, .3), rnd(3), rnd(-.3, .3)])); }
  for (let k = 0; k < 46; k++) { const a = rnd(6.283), r = rnd(7, 17.4), c = [[0xffd9ec, 0xfff2a8, 0xc9a2ff], [0xa8f0ff, 0xffffff, 0xffb8dc], [0xffb347, 0xffe08a, 0xff7a4a], [0xe4f2ff, 0xb8d8ff, 0xffffff], [0xb07aff, 0xffe28a, 0x7ae0ff]][i][k % 3], X = Math.cos(a) * r, Z = Math.sin(a) * r; if (r > 12.3 && r < 13.8) continue; for (let q = 0; q < 4; q++) P.push(part(geo.ico(.06, 0), new THREE.Color(c).multiplyScalar(.72).getHex(), [X + Math.cos(q * 1.57) * .07, .2, Z + Math.sin(q * 1.57) * .07], [0, 0, 0], [1, .5, 1])); P.push(part(geo.ico(.045, 0), 0xffc93c, [X, .23, Z])); }
  }
  if (i === 1) for (let k = 0; k < 10; k++) { const a = rnd(6.283), r = rnd(14.3, 16.5); P.push(part(geo.cyl(.6, .6, .06, 9), 0x3aa36b, [Math.cos(a) * r, .12, Math.sin(a) * r])); L.push(part(geo.ico(.2, 0), 0xff8fc0, [Math.cos(a) * r, .32, Math.sin(a) * r])); }
  if (i === 2) for (let k = 0; k < 9; k++) { const a = rnd(6.283), r = rnd(14.3, 16.8); P.push(part(geo.sph(.42), 0xe8782a, [Math.cos(a) * r, .3, Math.sin(a) * r], [0, 0, 0], [1.2, .8, 1.2]), part(geo.cyl(.05, .07, .25, 5), 0x4d6b2c, [Math.cos(a) * r, .68, Math.sin(a) * r])); }
  if (i === 3) { for (const a of [2.6, .5]) { const x = Math.cos(a) * 15.6, z = Math.sin(a) * 15.6; P.push(part(geo.sph(.8), 0xf6f9ff, [x, .6, z]), part(geo.sph(.55), 0xf6f9ff, [x, 1.6, z]), part(geo.cone(.09, .4, 5), 0xf5862b, [x, 1.6, z + .6], [1.57, 0, 0]), part(geo.cyl(.5, .5, .08, 10), 0x2a2536, [x, 2.02, z]), part(geo.cyl(.3, .32, .45, 10), 0x2a2536, [x, 2.25, z])); } }
  const m = charMat({ sway: true, rim: .12 }), d = new THREE.Mesh(bake(P), m); d.castShadow = d.receiveShadow = true; g.add(d);
  const l = new THREE.Mesh(bake(L, true), new THREE.MeshBasicMaterial({ vertexColors: true })); l.material.color.setScalar(2.1); g.add(l);
  // 멀리 떠 있는 섬들
  const F = []; for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k / 6 * .9), r = rnd(42, 70), y = rnd(-6, 5), q = rnd(2, 5); const X = Math.cos(a) * r, Z = Math.sin(a) * r; F.push(part(geo.cyl(q, q * .8, .7, 9), s.bush, [X, y, Z]), part(geo.cone(q * .9, q * 1.6, 8), 0x55425e, [X, y - q, Z], [Math.PI, 0, 0]), part(geo.ico(q * .45, 1), s.leaf[k % 3], [X, y + 1.4, Z])); }
  g.add(new THREE.Mesh(bake(F), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  g.userData = { sway: m }; return g;
}

export class World {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.18; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const sc = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(42, 1, .5, 260);
    this.hemi = new THREE.HemisphereLight(); sc.add(this.hemi);
    const k = this.key = new THREE.DirectionalLight(); k.position.set(-9, 20, 8); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 2, far: 50 }); k.shadow.bias = -.0006; k.shadow.normalBias = .04; sc.add(k);
    this.pl = new THREE.PointLight(0xffa04a, 0, 11, 1.6); sc.add(this.pl);
    sc.fog = new THREE.Fog(0, 34, 110);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a,b,c;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      void main(){vec3 n=normalize(v);float y=n.y;vec3 o=mix(c,b,smoothstep(-.08,.2,y));o=mix(o,a,smoothstep(.15,.6,y));
      vec3 m=normalize(vec3(.36,.27,-.87));float d=distance(n,m);float cr=smoothstep(.03,.0,abs(length(n.xy-m.xy-vec2(.03,.01))-.035));
      o+=vec3(1.,.9,.7)*.45*exp(-d*7.);o=mix(o,vec3(1.3,1.12,.78)*(1.-cr*.1),smoothstep(.108,.103,d));
      vec2 q=n.xy/max(.2,abs(n.z)+.3)*70.,g=floor(q);o+=step(.985,h(g))*smoothstep(.22,.0,length(fract(q)-.5))*smoothstep(.12,.5,y)*1.3*h(g+3.);gl_FragColor=vec4(o,1.);}` }));
    sc.add(this.sky);
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(190, 48), new THREE.ShaderMaterial({
      uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, h: { value: new THREE.Color() }, t: { value: 0 } },
      vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a,b,h;uniform float t;varying vec2 v;float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
      void main(){vec2 p=v*.09;float n=N(p+t*.05)*.5+N(p*2.1-t*.04)*.3+N(p*4.3+t*.03)*.2;vec3 o=mix(a,b,smoothstep(.3,.72,n));o=mix(o,h,smoothstep(40.,170.,length(v)));gl_FragColor=vec4(o,1.);}` }));
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.y = -9; sc.add(this.sea);
    this.decal = new Sprites(sc, 700, { flat: true, order: 1 }); this.decal.m.polygonOffset = true; this.decal.m.polygonOffsetFactor = -4;
    this.bul = new Sprites(sc, 900, { order: 8 }); this.add = new Sprites(sc, 1800, { add: true, order: 6, bias: 1.8 });
    this.smk = new Sprites(sc, 260, { order: 4, bias: 1.8 }); this.fl = { i: 0, x: 0, z: 0, c: [1, 1, 1] }; this.sh = []; this.scr = [];
    this.mist = Array.from({ length: 16 }, (_, i) => ({ a: i / 16 * 6.28 + rnd(.3), r: rnd(12.8, 16.5), s: rnd(2.6, 4.6), v: rnd(-.05, .05) }));
    this.fx = new Particles(1500);
    this.wx = Array.from({ length: 170 }, () => ({ x: rnd(-22, 22), y: rnd(0, 15), z: rnd(-20, 16), p: rnd(6.28), s: rnd(.7, 1.3) }));
    this.cache = []; this.time = 0; this.shake = 0; this.shakeOn = true; this.look = new THREE.Vector3(); this.pos = new THREE.Vector3(0, 6, 20); this.q = 0;
    this.v = new THREE.Vector3(); this.r.shadowMap.autoUpdate = false; this.fr = 0; this.setQuality(1); this.season(0);
    const gl = r.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : ''; this.soft = /swiftshader|llvmpipe|software|basic render/i.test(this.gpu);
  }
  season(i) {
    const s = SEASONS[i]; if (this.cur) this.scene.remove(this.cur);
    this.r.shadowMap.needsUpdate = true; this.cur = this.cache[i] ||= buildSeason(i); this.use = [i, ...(this.use || []).filter(k => k !== i)]; this.trim(); this.scene.add(this.cur); this.si = i; this.cur.scale.setScalar(ARENA / BASE);
    const C = (u, v) => u.set(v); C(this.sky.material.uniforms.a.value, s.top); C(this.sky.material.uniforms.b.value, s.mid); C(this.sky.material.uniforms.c.value, s.low);
    const w = this.sea.material.uniforms; C(w.a.value, s.sea[0]); C(w.b.value, s.sea[1]); C(w.h.value, s.low);
    this.scene.fog.color.set(s.low); this.key.color.set(s.key); this.key.intensity = s.keyI; this.hemi.color.set(s.hemi[0]); this.hemi.groundColor.set(s.hemi[1]); this.hemi.intensity = s.hemiI;
  }
  // 0 높음 … 4 가장 가벼움. 셰이더를 다시 만들지 않는 항목만 바꿔서 전환할 때 멈추지 않는다.
  setQuality(q) { this.q = q; this.key.shadow.intensity = q > 3 ? 0 : 1; this.r.shadowMap.needsUpdate = true; this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight, q = this.q, pr = Math.min(devicePixelRatio || 1, [1.5, 1.2, 1, .85, .65][q], Math.sqrt([3.2e6, 2.1e6, 1.4e6, 9e5, 5e5][q] / (w * h))); this.w = w; this.h = h;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const W = Math.max(2, w * pr | 0), H = Math.max(2, h * pr | 0), sm = [4, 0, 0, 0, 0][q];
    if (!this.comp || this.sm !== sm) {
      this.bloom?.dispose(); this.comp?.dispose(); this.sm = sm;
      const c = this.comp = new EffectComposer(this.r, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: sm })); c.setPixelRatio(1);
      c.addPass(new RenderPass(this.scene, this.cam)); const b = this.bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .3, .5, 1), o = b.setSize; b.setSize = (x, y) => { const k = this.q > 1 ? 4 : 2; o.call(b, x / k, y / k); }; c.addPass(b);
      const L = this.lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2(.001, .001) }, asp: { value: 1 }, w: { value: [0, 1, 2].map(() => new THREE.Vector4()) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 px;uniform float asp;uniform vec4 w[3];varying vec2 u;void main(){vec2 p=u;float ca=0.;for(int i=0;i<3;i++)if(w[i].w>0.){vec2 d=(u-w[i].xy)*vec2(asp,1.15);float l=length(d),r=w[i].z*.75,b=exp(-pow((l-r)*13.,2.))*w[i].w;b*=smoothstep(.05,.2,r);p-=normalize(d+1e-4)*b*.024/vec2(asp,1.);ca+=b;}
        vec3 c=texture2D(tDiffuse,p).rgb;{vec3 b=(texture2D(tDiffuse,p+vec2(px.x,0.)).rgb+texture2D(tDiffuse,p-vec2(px.x,0.)).rgb+texture2D(tDiffuse,p+vec2(0.,px.y)).rgb+texture2D(tDiffuse,p-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp((c-b)*.45,-.12,.12),0.);}if(ca>.02){vec2 o=(u-.5)*.012*ca;c.r=texture2D(tDiffuse,p+o).r;c.b=texture2D(tDiffuse,p-o).b;}float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.16);c*=mix(vec3(.93,.92,1.06),vec3(1.05,1.01,.96),smoothstep(0.,.7,g));vec2 q=u-.5;c*=1.-dot(q,q)*.75;gl_FragColor=vec4(c,1.);}` }); c.addPass(L); c.addPass(new OutputPass());
    }
    this.bloom.enabled = q < 3; this.lens.enabled = q < 2; this.fx.k = [1.15, 1, .8, .55, .4][q]; this.comp.setSize(W, H); this.lens.uniforms.px.value.set(1 / W, 1 / H);
  }
  // 첫 등장 때 멈추지 않도록 미리 그려 둔다
  warm(objs) { objs.forEach(o => { o.visible = true; this.scene.add(o); o.traverse(m => m.frustumCulled = false); }); this.r.shadowMap.needsUpdate = true; this.comp.render(0); objs.forEach(o => { o.traverse(m => m.frustumCulled = true); this.scene.remove(o); }); }
  // 맵이 많으니 최근에 쓴 것만 기억해 메모리를 아낀다
  trim() { while (this.use.length > 5) { const k = this.use.pop(), g = this.cache[k]; if (!g || g === this.cur) continue; g.traverse(m => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); this.cache[k] = null; } }
  prepare(i) { if (this.cache[i]) return; this.use.splice(1, 0, i); const g = this.cache[i] = buildSeason(i), c = this.cur; this.scene.remove(c); this.warm([g]); this.scene.add(c); this.r.shadowMap.needsUpdate = true; this.comp.render(0); }
  flash(x, z, c, i = 40) { const f = this.fl; i = Math.min(i, 26); if (f.i > i) return; f.i = i; f.x = x; f.z = z; f.c = c.map(v => Math.min(1, v)); }
  shock(x, z, s = 1) { if (this.sh.length < 3) this.sh.push({ x, z, s, t: 0 }); }
  scorch(x, z, r) { this.scr.push({ x, z, r, t: 5 }); if (this.scr.length > 14) this.scr.shift(); }
  project(x, y, z) { const v = this.v.set(x, y, z).project(this.cam); return [(v.x * .5 + .5) * this.w, (-v.y * .5 + .5) * this.h, v.z]; }
  weather(dt) {
    const i = this.si, [r, g, b] = SEASONS[i].petal, wx = SEASONS[i].wx, B = i === 1 || wx ? this.add : this.bul;
    for (const o of this.wx) {
      if (i === 1) { o.y -= 24 * dt; if (o.y < 0) { if (Math.random() < .3) this.decal.add(o.x, .06, o.z, .28, .28, 0, S.RING, .6, .9, 1, .5); o.y = 15; o.x = rnd(-22, 22); o.z = rnd(-20, 16); } B.add(o.x, o.y, o.z, .018, .42, .06, S.STREAK, .5, .75, .95, .5); continue; }
      if (wx) { const u = wx === 'snow' ? .25 : wx === 'ember' ? 2.2 : 1; if (o.s > 1.05 && wx !== 'ember') continue; o.y += u * o.s * dt; o.p += dt * 1.5; o.x += Math.sin(o.p) * .8 * dt; if (o.y > 14) { o.y = 0; o.x = rnd(-22, 22); o.z = rnd(-20, 14); } if (wx === 'bubble') { this.bul.add(o.x, o.y, o.z, .3 * o.s, .3 * o.s, 0, S.RING, .8, 1.1, 1.3, .55); B.add(o.x - .08, o.y + .1, o.z, .08, .08, 0, S.SOFT, 1, 1.2, 1.3, .7); } else B.add(o.x, o.y, o.z, wx === 'ember' ? .1 : .16, wx === 'ember' ? .1 : .16, 0, S.SOFT, r, g, b, .5 + .4 * Math.sin(o.p * 2)); continue; }
      const v = i === 3 ? 1.5 : 1.1; o.y -= v * o.s * dt; o.p += dt * 1.7; o.x += (Math.sin(o.p) * .7 + .5) * dt; if (o.y < .1) { o.y = 14; o.x = rnd(-22, 20); o.z = rnd(-20, 14); }
      if (i === 3) B.add(o.x, o.y, o.z, .085 * o.s, .085 * o.s, 0, S.SOFT, 1.2, 1.2, 1.3, .9); else B.add(o.x, o.y, o.z, .15 * o.s, .15 * o.s * (.35 + .65 * Math.abs(Math.sin(o.p * 1.3))), o.p, S.PETAL, r, g, b, .85);
    }
    if (i === 1) for (let k = 0; k < 14; k++) { const a = this.time * .2 + k * 2.4, q = 8 + 5 * Math.sin(k * 7.1); this.add.add(Math.cos(a) * q, 1 + Math.sin(this.time + k) * .6, Math.sin(a * 1.3) * q, .2, .2, 0, S.SOFT, 1.1, 1.6, .5, .6 + .4 * Math.sin(this.time * 3 + k)); }
  }
  render(dt) {
    this.time += dt; this.sea.material.uniforms.t.value = this.time; const u = this.cur.userData.sway.userData.u; u.uT.value = this.time;
    { const f = this.fl; f.i = Math.max(0, f.i * (1 - dt * 9) - dt * 6); if (f.i > this.pl.intensity) { this.pl.intensity = f.i; this.pl.position.set(f.x, 2.4, f.z); this.pl.color.setRGB(...f.c); } else this.pl.color.set(0xffa04a); } const F = this.lens?.uniforms; for (let i = this.sh.length - 1; i >= 0; i--) if ((this.sh[i].t += dt / .55) >= 1) this.sh.splice(i, 1);
    if (F) { F.asp.value = this.w / this.h; for (let i = 0; i < 3; i++) { const q = this.sh[i], v = F.w.value[i]; if (q) { const p = this.project(q.x, .6, q.z); v.set(p[0] / this.w, 1 - p[1] / this.h, q.t, q.s * (1 - q.t)); } else v.w = 0; } }
    for (let i = this.scr.length - 1; i >= 0; i--) { const q = this.scr[i]; if ((q.t -= dt) <= 0) { this.scr.splice(i, 1); continue; } const f = q.t / 5; this.decal.add(q.x, .03, q.z, q.r, q.r, q.x, S.SOFT, .02, .01, .02, .75 * Math.min(1, f * 2)); if (f > .88) this.decal.add(q.x, .035, q.z, q.r * .8, q.r * .8, 0, S.SOFT, 1.2, .35, .08, (f - .88) * 3); }
    { const c = SEASONS[this.si].low, R = (c >> 16) / 255, G = (c >> 8 & 255) / 255, B = (c & 255) / 255; if (this.q < 3) for (const m of this.mist) { m.a += m.v * dt; this.decal.add(Math.cos(m.a) * m.r, .5, Math.sin(m.a) * m.r, m.s * 1.5, m.s, m.a + 1.57, S.SOFT, R, G, B, .24); } }
    this.weather(dt); this.fx.update(dt, this.add, this.decal, this.smk);
    this.shake = Math.max(0, this.shake - dt * 2.6); const k = this.shakeOn ? this.shake * this.shake * .55 : 0;
    { const K = this.key, T = K.target; if (ARENA > 14) { T.position.set(this.look.x, 0, this.look.z); K.position.set(this.look.x - 9, 20, this.look.z + 8); T.updateMatrixWorld(); } else if (T.position.x || T.position.z) { T.position.set(0, 0, 0); K.position.set(-9, 20, 8); T.updateMatrixWorld(); } } this.cam.position.set(this.pos.x + rnd(-k, k), this.pos.y + rnd(-k, k), this.pos.z); this.cam.lookAt(this.look.x, this.look.y, this.look.z); this.cam.updateMatrixWorld();
    this.decal.flush(this.time); this.smk.flush(this.time); this.bul.flush(this.time); this.add.flush(this.time);
    this.fr++; if (this.q < 4 && this.fr % [1, 1, 2, 3][this.q] === 0) this.r.shadowMap.needsUpdate = true;
    this.comp.render(dt);
  }
}
