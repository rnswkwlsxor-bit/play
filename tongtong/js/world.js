// 물, 하늘, 코스, 섬, 스프라이트
import * as THREE from 'three';
import { G as geo, part, bake } from './kit.js';
const rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, hyp = Math.hypot;
export const HALF = 12.5;

/* 물결 높이: 화면(셰이더)과 배(JS)가 같은 식을 쓴다 */
export const wave = (x, z, t) => .34 * Math.sin(x * .085 + t * 1.1) + .26 * Math.sin(z * .11 - t * 1.35 + x * .03) + .12 * Math.sin((x + z) * .23 + t * 2.1);
const WAVE = 'float wv(vec2 p,float t){return .34*sin(p.x*.085+t*1.1)+.26*sin(p.y*.11-t*1.35+p.x*.03)+.12*sin((p.x+p.y)*.23+t*2.1);}';

export const S = { SOFT: 0, FOAM: 1, CHEV: 2, RING: 3, STAR: 4, DROP: 5, PAD: 6 };
const VERT = `attribute vec4 aPos,aSize,aCol;varying vec2 vU;varying vec4 vC;varying vec2 vS;
void main(){vU=position.xy*2.;vC=aCol;vS=aSize.zw;float c=cos(aPos.w),s=sin(aPos.w);vec2 p=vU*aSize.xy;p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
#ifdef FLAT
gl_Position=projectionMatrix*viewMatrix*vec4(aPos.x+p.x,aPos.y,aPos.z+p.y,1.);
#else
vec4 m=viewMatrix*vec4(aPos.xyz,1.);m.xy+=p;gl_Position=projectionMatrix*m;
#endif
}`;
const FRAG = `precision highp float;uniform float uT;varying vec2 vU;varying vec4 vC;varying vec2 vS;
void main(){float d=length(vU);int k=int(vS.x+.5);vec3 c=vC.rgb;float a=0.;
if(k==0)a=pow(max(0.,1.-d),2.);
else if(k==1){float n=.72+.16*sin(vU.x*9.+vS.y*7.)*sin(vU.y*8.-vS.y*5.);a=smoothstep(n,n-.22,d)*(1.-.5*smoothstep(.45,.1,d));}
else if(k==2){float y=vU.x-(1.-abs(vU.y))*.55;float r=fract(y*1.1-uT*1.8);a=smoothstep(.36,.42,r)*smoothstep(.86,.8,r)*step(abs(vU.y),.95)*step(abs(vU.x),.96);}
else if(k==3)a=smoothstep(1.,.93,d)*smoothstep(.72,.9,d);
else if(k==4){float q=pow(abs(vU.x),.55)+pow(abs(vU.y),.55);a=smoothstep(1.,.4,q);}
else if(k==5){a=smoothstep(.95,.7,d);c+=.5*smoothstep(.4,.0,length(vU-vec2(-.3,.35)));}
else if(k==6){a=step(max(abs(vU.x),abs(vU.y)),1.)*(.55+.45*smoothstep(.8,.95,max(abs(vU.x),abs(vU.y))));}
a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(c,min(a,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export class Sprites {
  constructor(scene, max, { flat, add, order = 0 }) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position);
    this.p = new Float32Array(max * 4); this.s = new Float32Array(max * 4); this.c = new Float32Array(max * 4);
    this.at = [['aPos', this.p], ['aSize', this.s], ['aCol', this.c]].map(([n, a]) => { const b = new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; });
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, defines: flat ? { FLAT: 1 } : {}, polygonOffset: !!flat, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.g = g; this.max = max; this.n = 0; scene.add(this.mesh);
  }
  add(x, y, z, sx, sy, rot, k, r, g, b, a = 1, t = 0) { if (this.n >= this.max) return; const i = this.n++ * 4, { p, s, c } = this; p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = rot; s[i] = sx; s[i + 1] = sy; s[i + 2] = k; s[i + 3] = t; c[i] = r; c[i + 1] = g; c[i + 2] = b; c[i + 3] = a; }
  flush(t) { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.m.uniforms.uT.value = t; for (const b of this.at) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } this.n = 0; }
}
export class Particles {
  constructor(max) { this.max = max; this.a = []; this.f = []; }
  emit(x, y, z, vx, vy, vz, l, s, r, g, b, k = 0, gr = 9, grow = 0, add = false) { if (this.a.length >= this.max) return; const o = this.f.pop() || {}; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.t = o.l = l; o.s = s; o.r = r; o.g = g; o.b = b; o.k = k; o.gr = gr; o.w = grow; o.ad = add; this.a.push(o); }
  update(dt, nor, add) { const A = this.a; for (let i = A.length - 1; i >= 0; i--) { const o = A[i]; o.t -= dt; if (o.t <= 0) { A[i] = A[A.length - 1]; A.pop(); this.f.push(o); continue; } o.vy -= o.gr * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const f = o.t / o.l, s = o.w ? o.s + o.w * (1 - f) : o.s * (.4 + .6 * f); (o.ad ? add : nor).add(o.x, o.y, o.z, s, s, 0, o.k, o.r, o.g, o.b, Math.min(1, f * 1.8)); } }
}

/* ---------- 코스 ---------- */
export const TRACKS = [
  { name: '햇살 포구', sub: '등대가 있는 맑은 바다', pts: [[0, -92], [70, -100], [132, -62], [122, 8], [62, 34], [74, 92], [10, 122], [-62, 96], [-52, 30], [-112, 8], [-134, -52], [-72, -96]], sky: [0x2b6cb0, 0x86bce0, 0xe4f0f0], deep: 0x07506f, shal: 0x1c93a0, sun: [.5, .5, -.6], sunC: 0xfff1d0, light: 0xfff0d6, li: 2.5, hemi: [0xdcecf5, 0x6f8f8a], hi: 1.5, sand: 0xe9d9ae, rock: 0xa89a86, grass: [0x6f9a4c, 0x5a8a46, 0x86a858], tree: [0x3f7a48, 0x558f4e, 0x74a156], acc: 0xe2533c, ridge: 0x6f9ab8, cloud: .62, song: 0 },
  { name: '연꽃 호수', sub: '노을 지는 정자와 돌다리', pts: [[0, -72], [78, -82], [142, -112], [174, -42], [112, 0], [132, 62], [70, 112], [2, 72], [-62, 112], [-132, 72], [-102, 0], [-152, -62], [-80, -100]], sky: [0x3b4f86, 0xc78f80, 0xf7d3a0], deep: 0x123a4c, shal: 0x2b6a72, sun: [-.55, .17, -.8], sunC: 0xffc27a, light: 0xffd0a0, li: 2.5, hemi: [0xe8c8c0, 0x5f6a6a], hi: 1.35, sand: 0xb9a68a, rock: 0x7f756e, grass: [0x7c8447, 0x6d7a42, 0x958f4e], tree: [0xb4532f, 0xcc8438, 0x8a7a38], acc: 0xd2603a, ridge: 0x7d6f8c, cloud: .5, song: 1 },
  { name: '달빛 빙하', sub: '오로라 아래 얼음 바다', pts: [[0, -112], [90, -122], [152, -72], [92, -28], [142, 42], [102, 112], [32, 84], [-10, 22], [-62, 58], [-72, 130], [-142, 112], [-156, 22], [-92, -20], [-134, -92], [-62, -132]], sky: [0x060d24, 0x16355e, 0x3b6d8e], deep: 0x061d36, shal: 0x12506c, sun: [.35, .5, -.7], sunC: 0xdfeaff, light: 0xcfe0ff, li: 2, hemi: [0x9fbfe6, 0x3a5a78], hi: 1.55, sand: 0x9fc4dc, rock: 0x6f93ae, grass: [0xe6f0f8, 0xd2e4f2, 0xf4f9fd], tree: [0x2c5a66, 0x37707a, 0xdfeaf2], acc: 0x39b8d8, ridge: 0x23466a, cloud: 0, song: 2 }
];
export function makeTrack(d) {
  const c = new THREE.CatmullRomCurve3(d.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'), L = c.getLength(), N = Math.round(L / 2), P = c.getSpacedPoints(N).slice(0, N), n = N;
  const X = P.map(p => p.x), Z = P.map(p => p.z), A = X.map((_, i) => Math.atan2(Z[(i + 1) % n] - Z[(i - 1 + n) % n], X[(i + 1) % n] - X[(i - 1 + n) % n]));
  const K = A.map((_, i) => { let q = A[(i + 6) % n] - A[(i - 6 + n) % n]; q = ((q + Math.PI * 3) % TAU) - Math.PI; return q / 24; });
  const T = { d, n, L, X, Z, A, K, at(i, o = 0) { i = ((Math.round(i) % n) + n) % n; return [X[i] - Math.sin(A[i]) * o, Z[i] + Math.cos(A[i]) * o, A[i]]; }, dist(x, z, step = 3) { let m = 1e9; for (let i = 0; i < n; i += step) { const q = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (q < m) m = q; } return Math.sqrt(m); } };
  // 발판, 점프대, 상자, 조개
  const f = v => Math.round(v * n), flat = i => Math.abs(K[((i % n) + n) % n]) < .016, seek = v => { let i = f(v); for (let k = 0; k < 60 && !flat(i + k); k++) if (flat(i - k)) return i - k; else if (flat(i + k + 1)) return i + k + 1; return i; };
  T.pads = [.1, .34, .58, .83].map((v, i) => ({ i: seek(v), o: [-5, 5, 0, -4][i] })).map(p => { const [x, z, a] = T.at(p.i, p.o); return { x, z, a }; });
  T.ramps = [.22, .69].map((v, i) => { const [x, z, a] = T.at(seek(v), i ? 3 : -3); return { x, z, a }; });
  T.boxes = [.16, .46, .74, .93].flatMap(v => [-7.5, -2.5, 2.5, 7.5].map(o => { const [x, z] = T.at(f(v), o); return { x, z, t: 0 }; }));
  T.rapid = [seek(.4), 30]; T.whale = [f(.24), f(.5), f(.3)][TRACKS.indexOf(d)];
  T.shells = []; for (let g = 0; g < 9; g++) { const v = (g + .4) / 9, o = [-6, 0, 6, 4, -4][g % 5]; for (let k = 0; k < 5; k++) { const [x, z] = T.at(f(v) + k * 3, o + Math.sin(k * .8) * 1.5); T.shells.push({ x, z, t: 0 }); } }
  return T;
}

/* 섬: 물가 → 모래 → 풀 언덕이 이어지는 둥근 땅 */
function islandGeo(d, i, r, h) {
  const R = [0, .22, .44, .62, .76, .86, .95, 1.06, 1.22], n = 24, V = [], C = [], I = [], a1 = rnd(0, 6), a2 = rnd(0, 6), c = new THREE.Color(), g = d.grass, ice = i === 2, hf = q => q < .8 ? .75 + h * Math.pow(Math.cos(q / .8 * 1.5708), .9) : q < 1.06 ? .75 - (q - .8) / .26 * .85 : -.9;
  R.forEach((q, k) => { for (let s = 0; s < n; s++) { const a = s / n * TAU, w = r * q * (1 + .16 * Math.sin(a * 2 + a1) + .09 * Math.sin(a * 5 + a2)), y = hf(q) + (k && k < 6 ? rnd(-.12, .12) * h * (ice ? 2.2 : .5) : 0); V.push(Math.cos(a) * w, y, Math.sin(a) * w); q > .97 ? c.set(d.sand).multiplyScalar(.72) : q > .8 ? c.set(d.sand) : c.set(g[(Math.random() * 3) | 0]).multiplyScalar(rnd(.9, 1.06)); C.push(c.r, c.g, c.b); if (k) { const p = (k - 1) * n, o = k * n, e = (s + 1) % n; I.push(p + s, p + e, o + s, p + e, o + e, o + s); } } });
  let G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); if (ice) G = G.toNonIndexed(); G.computeVertexNormals(); return [G, hf];
}
function island(P, SH, d, i, x, z, r) {
  const h = i === 2 ? rnd(1.5, 5) * Math.min(1.5, r / 6) : r > 5 ? rnd(1.6, 3.4) : rnd(.4, 1), [g, hf] = islandGeo(d, i, r, h); P.push(part(g, null, [x, 0, z])); SH.push([x, z, r]);
  const spots = Math.min(9, r * (i === 2 ? .7 : 1.05) | 0); for (let k = 0; k < spots; k++) { const a = rnd(0, TAU), q = Math.sqrt(rnd(.02, .5)), X = x + Math.cos(a) * q * r, Z = z + Math.sin(a) * q * r, y = hf(q) - .25; i === 2 ? pine(P, X, y, Z, d) : i === 0 && k % 3 === 0 ? palm(P, X, y, Z) : k % 4 === 3 ? conifer(P, X, y, Z, d) : tree(P, X, y, Z, d); }
  for (let k = 0; k < 4; k++) { const a = rnd(0, TAU); P.push(part(geo.ico(1, 0), new THREE.Color(d.rock).multiplyScalar(rnd(.8, 1.08)).getHex(), [x + Math.cos(a) * r * rnd(.92, 1.1), .1, z + Math.sin(a) * r * rnd(.92, 1.1)], [rnd(0, 3), rnd(0, 3), 0], [rnd(.4, 1.2), rnd(.4, 1), rnd(.4, 1.2)])); }
}
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
function tree(P, x, y, z, d) { const s = rnd(.85, 1.45), c = d.tree[Math.random() * 3 | 0]; P.push(part(geo.cyl(.13, .26, 2, 6), 0x5f4635, [x, y + .9 * s, z], [0, 0, rnd(-.08, .08)], [s, s, s])); for (let k = 0; k < 4; k++) { const a = k * 2.1, q = k ? .72 : 0; P.push(part(geo.ico(k ? .82 : 1.12, 1), shade(c, rnd(.86, 1.12)), [x + Math.cos(a) * q * s, y + (2.35 + (k ? rnd(-.35, .3) : .35)) * s, z + Math.sin(a) * q * s], [rnd(0, 3), rnd(0, 3), 0], [s, s * .86, s])); } }
function conifer(P, x, y, z, d) { const s = rnd(.9, 1.5), c = d.tree[0]; P.push(part(geo.cyl(.1, .16, 1, 5), 0x5f4635, [x, y + .4, z])); for (let k = 0; k < 4; k++) P.push(part(geo.cone(1.05 - k * .23, 1.25, 8), shade(c, .82 + k * .08), [x, y + (1.1 + k * .68) * s, z], [0, k, 0], [s, s, s])); }
function palm(P, x, y, z) { const s = rnd(1, 1.4), l = rnd(-.25, .25); P.push(part(geo.cyl(.11, .2, 3.6, 6), 0x8f7350, [x, y + 1.6 * s, z], [0, 0, l], [s, s, s])); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; P.push(part(geo.cone(.26, 2.1, 4), k % 2 ? 0x4c8a4c : 0x639c52, [x - l * 1.8 * s + Math.cos(a) * .92, y + 3.3 * s + (k % 2) * .16, z + Math.sin(a) * .92], [Math.sin(a) * 1.95, 0, -Math.cos(a) * 1.95], [s, s, s * .4])); } }
function pine(P, x, y, z, d) { const s = rnd(.8, 1.3); for (let k = 0; k < 4; k++) P.push(part(geo.cone((1 - k * .22) * s, 1.1 * s, 8), k % 2 ? 0xe4eef6 : d.tree[k ? 1 : 0], [x, y + (.7 + k * .62) * s, z], [0, k, 0])); }
function house(P, L, x, y, z, a, c) { P.push(part(geo.box(2.8, 2, 2.4), 0xefe6d4, [x, y + 1, z], [0, a, 0]), part(geo.cone(2.35, 1.3, 4), c, [x, y + 2.6, z], [0, a + .785, 0], [1.05, 1, .95]), part(geo.box(.6, 1.1, 2.5), 0x6a4c38, [x, y + .55, z], [0, a, 0])); L.push(part(geo.box(.5, .5, 2.46), 0xffe2a8, [x + .9 * Math.cos(a), y + 1.25, z - .9 * Math.sin(a)], [0, a, 0])); }
function pavilion(P, L, x, y, z, a) { const c = Math.cos(a), s = Math.sin(a), at = (u, w) => [x + u * c + w * s, z - u * s + w * c]; P.push(part(geo.cyl(4.6, 5, 1.2, 10), 0x8a8078, [x, y - .2, z])); for (const u of [-2.6, 0, 2.6]) for (const w of [-2, 2]) { const [X, Z] = at(u, w); P.push(part(geo.cyl(.17, .2, 3.4, 8), 0x8f3b30, [X, y + 2, Z])); if (u) L.push(part(geo.sph(.26), 0xffc070, [X, y + 3, Z])); } P.push(part(geo.box(6.2, .3, 5), 0x3f6f66, [x, y + 3.7, z], [0, a, 0]), part(geo.roof(8.8, 7, 2.3), 0x3c4350, [x, y + 3.8, z], [0, a, 0]), part(geo.box(4.4, .28, .35), 0x2c323d, [x, y + 6.05, z], [0, a, 0])); }

const U = { t: { value: 0 } }; // 물결 시각을 모두가 함께 쓴다
function floatMat() { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = 'uniform float uT;' + WAVE + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=wv(transformed.xz,uT);'); }; m.customProgramCacheKey = () => 'float'; return m; }

/* 뱃길: 물 위에 깔린 밝은 길 + 끊기지 않는 난간. 앞으로 갈 구간만 그려서 헷갈리지 않게 한다 */
function buildLane(T) {
  const { n, X, Z, A, K } = T, W = 10, V = [], D = [], I = [], hw = HALF + .4;
  for (let k = 0; k <= n; k++) { const j = k % n, kk = Math.min(1, Math.abs(K[j]) / .035), rp = ((k - T.rapid[0] + n) % n) < T.rapid[1] ? Math.min(1, ((k - T.rapid[0] + n) % n) / 4, (T.rapid[1] - (k - T.rapid[0] + n) % n) / 4) : 0; for (let w = 0; w <= W; w++) { const u = w / W * 2 - 1; V.push(X[j] - Math.sin(A[j]) * u * hw, 0, Z[j] + Math.cos(A[j]) * u * hw); D.push(u, k * T.L / n, kk, rp); } }
  for (let q = 0; q < 2; q++) for (let k = 0; k < n; k++) for (let w = 0; w < W; w++) { const a = k * (W + 1) + w, b = a + W + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(D, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, uniforms: { t: U.t, c: { value: new THREE.Color(T.d.sky[2]).lerp(new THREE.Color(0xffffff), .55) }, ac: { value: new THREE.Color(0xffd98a) }, len: { value: T.L } }, vertexShader: `uniform float t;attribute vec4 d;varying vec4 v;varying float q;${WAVE}void main(){v=d;vec3 p=position;p.y=wv(p.xz,t)+.13;vec4 m=viewMatrix*vec4(p,1.);q=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform float t;uniform vec3 c,ac;varying vec4 v;varying float q;float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    void main(){float u=v.x,e=abs(u);float far=1.-smoothstep(110.,165.,q);float a=.17;vec3 o=c;
    float ed=smoothstep(.9,.935,e)*smoothstep(.985,.955,e);
    float s=fract((v.y+abs(u)*7.)/26.);float ch=smoothstep(.0,.03,s)*smoothstep(.16,.12,s)*smoothstep(.62,.5,e);o=mix(o,ac,ch*v.z);a+=ch*(.14+.34*v.z);
    vec2 g=vec2(floor(u*22.),floor(v.y*.12-t*2.4+H(vec2(floor(u*22.),3.))*9.));float st=step(.55,H(g))*smoothstep(.5,.2,abs(fract(u*22.)-.5));a+=v.w*(.12+st*.5);
    a=max(a,ed*.85);gl_FragColor=vec4(o,a*far);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 0; m.userData.seg = W * 6;
  // 난간과 굽은 길 표지
  const list = [], off = [0]; let cnt = 0, last = -99; const acc = T.d.acc, w1 = 0xf3efe6, w2 = 0xd9d6cf;
  for (let k = 0; k < n; k += 2) {
    const P = [], cur = Math.abs(K[k]) > .016; for (const s of [-1, 1]) { const o = s * (HALF + .9), [x, z, a] = T.at(k, o), [x2, z2] = T.at(k + 2, o), l = hyp(x2 - x, z2 - z), an = Math.atan2(z2 - z, x2 - x), al = (k >> 1) % 2, col = cur ? (al ? acc : w1) : al ? w1 : w2; P.push(part(geo.cyl(.34, .34, 1, 8), col, [(x + x2) / 2, .4, (z + z2) / 2], [Math.PI / 2, 0, Math.PI / 2 - an], [1, l * .95, 1])); if (k % 8 === 0) P.push(part(geo.sph(.6, 12, 8), cur ? acc : 0xe8b04a, [x, .42, z]), part(geo.cyl(.05, .05, 1.1, 5), 0x46505c, [x, 1.3, z]), part(geo.sph(.13, 8, 6), 0xfff0c0, [x, 1.9, z])); }
    if (Math.abs(K[k]) > .02 && k - last > 9 && n - k > 6) { last = k; const s = K[k] > 0 ? -1 : 1, [x, z, a] = T.at(k + 6, s * (HALF + 3)), R = Math.PI / 2 - a, ux = Math.cos(R), uz = -Math.sin(R), fx = -Math.cos(a), fz = -Math.sin(a); P.push(part(geo.box(5.4, 1.9, .2), 0x1f3346, [x, 2.5, z], [0, R, 0]), part(geo.box(5.7, .14, .26), w1, [x, 3.5, z], [0, R, 0]), part(geo.box(5.7, .14, .26), w1, [x, 1.5, z], [0, R, 0])); for (const q of [-2, 2]) P.push(part(geo.cyl(.1, .1, 2.6, 6), 0x46505c, [x + ux * q, .6, z + uz * q])); const dir = -s; for (const q of [-1.6, 0, 1.6]) for (const v of [-1, 1]) P.push(part(geo.box(.95, .26, .12), 0xffc94a, [x + ux * q + fx * .16, 2.5 + v * .3, z + uz * q + fz * .16], [0, R, v * dir * .72])); }
    const G = bake(P); list.push(G); cnt += G.attributes.position.count; off.push(cnt);
  }
  const N = cnt, attrs = ['position', 'normal', 'color'], F = new THREE.BufferGeometry(); for (const k of attrs) { const a = new Float32Array(N * 6); let o = 0; for (const G of list) { a.set(G.attributes[k].array, o); o += G.attributes[k].array.length; } a.copyWithin(N * 3, 0, N * 3); F.setAttribute(k, new THREE.BufferAttribute(a, 3)); } list.forEach(G => G.dispose());
  const rail = new THREE.Mesh(F, floatMat()); rail.frustumCulled = false; const H = off.length - 1, at = k => (k >= H ? N : 0) + off[k % H];
  return { lane: m, rail, focus(i) { const a = ((i - 14 + n) % n), len = Math.min(n - 20, 100); g.setDrawRange(a * W * 6, len * W * 6); const s = (a >> 1) % H, e = s + (len >> 1); F.setDrawRange(at(s), (e >= 2 * H ? 2 * N : at(e)) - at(s)); } };
}
/* 섬 둘레의 얕은 물과 잔물결 */
function shallows(list, d) {
  const V = [], C = [], I = [], n = 26, RR = [[1.0, .0], [1.12, .62], [1.2, .34], [1.55, .26], [2.1, 0]], w = new THREE.Color(0xffffff), s = new THREE.Color(d.shal).lerp(new THREE.Color(d.sand), .25), sun = d.sky[2]; w.lerp(new THREE.Color(sun), .3);
  for (const [x, z, r] of list) { const b = V.length / 3; RR.forEach(([q, a], k) => { for (let j = 0; j < n; j++) { const an = j / n * TAU, m = r * q * (1 + .05 * Math.sin(an * 4 + x)); V.push(x + Math.cos(an) * m, 0, z + Math.sin(an) * m); const c = k < 3 ? w : s; C.push(c.r, c.g, c.b, a); if (k) { const p = b + (k - 1) * n, o = b + k * n, e = (j + 1) % n; I.push(p + j, p + e, o + j, p + e, o + e, o + j); } } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { t: U.t }, vertexShader: `uniform float t;attribute vec4 c;varying vec4 v;varying float q;${WAVE}void main(){v=c;vec3 p=position;p.y=wv(p.xz,t)+.08;v.a*=.8+.2*sin(t*1.3+p.x*.4+p.z*.3);vec4 m=viewMatrix*vec4(p,1.);q=-m.z;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying vec4 v;varying float q;void main(){gl_FragColor=vec4(v.rgb,v.a*(1.-smoothstep(110.,240.,q)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
}
/* 먼 산줄기 두 겹 */
function ridges(d) {
  const V = [], C = [], I = [], n = 220, hz = new THREE.Color(d.sky[2]).lerp(new THREE.Color(d.sky[1]), .3); [[430, 78, .42, 3], [310, 40, .72, 11]].forEach(([R, H, k, s]) => { const b = V.length / 3, top = new THREE.Color(d.ridge).lerp(hz, 1 - k), bot = top.clone().lerp(hz, .75); for (let j = 0; j <= n; j++) { const a = j / n * TAU, h = H * (.35 + .3 * Math.sin(a * 3 + s) + .22 * Math.sin(a * 7 + s * 2) + .13 * Math.sin(a * 17 + s) + .07 * Math.sin(a * 41 + s * 3)); for (const [y, c] of [[-4, bot], [Math.max(3, h), top]]) { V.push(Math.cos(a) * R, y, Math.sin(a) * R); C.push(c.r, c.g, c.b); } if (j < n) { const p = b + j * 2; I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
}

function buildScene(T, i) {
  const d = T.d, g = new THREE.Group(), P = [], L = [], SH = [], n = T.n, used = [];
  { const [x, z, a] = T.at(0), nx = -Math.sin(a), nz = Math.cos(a), w = HALF + 2, R = -a + Math.PI / 2; for (const s of [-1, 1]) P.push(part(geo.cyl(.42, .6, 11, 12), 0xf3efe6, [x + nx * w * s, 4, z + nz * w * s]), part(geo.cyl(.47, .5, 1.4, 12), d.acc, [x + nx * w * s, 7, z + nz * w * s]), part(geo.sph(.62), 0xe8b04a, [x + nx * w * s, 9.8, z + nz * w * s])); P.push(part(geo.box(w * 2, 2.1, .4), 0x1f3346, [x, 8, z], [0, R, 0]), part(geo.box(w * 2, .16, .5), 0xe8b04a, [x, 9.12, z], [0, R, 0])); for (let k = 0; k < 22; k++) for (const v of [0, 1]) if ((k + v) % 2) P.push(part(geo.box(w / 11, .62, .5), 0xf3efe6, [x + nx * (k - 10.5) * w / 11, 7.25 + v * .62, z + nz * (k - 10.5) * w / 11], [0, R, 0])); }
  for (const r of T.ramps) { const c = Math.cos(r.a), s = Math.sin(r.a), R = Math.PI / 2 - r.a, at = (u, v) => [r.x + c * u - s * v, r.z + s * u + c * v]; P.push(part(geo.box(7, .26, 7), 0xc99a62, [r.x, .95, r.z], [-.33, R, 0])); for (const v of [-3.5, 3.5]) { const [x, z] = at(0, v); P.push(part(geo.box(.34, .5, 7.2), d.acc, [x, 1.15, z], [-.33, R, 0])); } for (const u of [-2, 0, 2]) for (const v of [-1, 1]) { const [x, z] = at(u, v * 1.05); P.push(part(geo.box(2.5, .1, .5), 0xfff3d8, [x, 1.13 + u * .33, z], [-.33, R + v * -.5, 0])); } }
  const free = (x, z, r) => T.dist(x, z) > HALF + r * 1.25 + 5 && used.every(u => hyp(u[0] - x, u[1] - z) > u[2] + r + 3), place = (r, R, f, tries = 60) => { for (let k = 0; k < tries; k++) { const x = rnd(-R, R), z = rnd(-R, R); if (free(x, z, r)) { used.push([x, z, r]); f(x, z, r); return true; } } };
  place(12, 125, (x, z) => { island(P, SH, d, i, x, z, 12); if (i === 0) { P.push(part(geo.cyl(2.1, 2.5, 1.6, 14), 0xb8a98f, [x, 3.6, z])); for (let k = 0; k < 6; k++) P.push(part(geo.cyl(1.5 - k * .12, 1.62 - k * .12, 2.3, 16), k % 2 ? 0xf5f0e6 : 0xc9503c, [x, 5.4 + k * 2.3, z])); P.push(part(geo.cyl(1.35, 1.35, .25, 16), 0x2c3a48, [x, 18, z]), part(geo.cone(1.15, 1.2, 14), 0xc9503c, [x, 20.2, z])); L.push(part(geo.cyl(.65, .65, 1.4, 12), 0xfff0b0, [x, 18.9, z])); } else if (i === 1) pavilion(P, L, x, 3.6, z, rnd(0, 3)); }, 500);
  for (let k = 0; k < 4; k++) place(9, 175, (x, z) => { island(P, SH, d, i, x, z, 9); if (i === 0) for (let q = 0; q < 3; q++) house(P, L, x + (q - 1) * 3.8, 2.2, z + rnd(-2.5, 2.5), rnd(-.4, .4), [0xb5573f, 0x5a7f9c, 0xc48a4a][q]); if (i === 1 && k < 2) pavilion(P, L, x, 3.2, z, rnd(0, 3)); });
  for (let k = 0; k < 30; k++) place(rnd(3.5, 9), 215, (x, z, r) => island(P, SH, d, i, x, z, r)); for (let k = 0; k < 12; k++) place(rnd(1.6, 2.6), 175, (x, z, r) => island(P, SH, d, i, x, z, r));
  if (i === 1) { const Q = []; for (let k = 0; k < 190; k++) { const u = used[Math.random() * used.length | 0], a = rnd(0, TAU), q = u[2] * rnd(1.35, 2), x = u[0] + Math.cos(a) * q, z = u[1] + Math.sin(a) * q; if (T.dist(x, z) < HALF + 3) continue; Q.push(part(geo.cyl(1, 1, .06, 10), k % 2 ? 0x5f8a56 : 0x4d7a50, [x, .16, z], [0, 0, 0], [rnd(.5, 1.2), 1, rnd(.5, 1.2)])); if (k % 4 === 0) Q.push(part(geo.ico(.36, 1), 0xe9a9b8, [x, .42, z], [0, 0, 0], [1, .8, 1])); } const m = new THREE.Mesh(bake(Q), floatMat()); m.frustumCulled = false; g.add(m);
    for (const v of [.3, .64]) { const [x, z, a] = T.at(v * n), nx = -Math.sin(a), nz = Math.cos(a), w = 18; for (let k = 0; k <= 26; k++) { const u = k / 13 - 1, y = 8.6 - u * u * 6; P.push(part(geo.box(1.62, 1.3, 4), shade(0x8d857c, rnd(.88, 1.06)), [x + nx * u * w, y, z + nz * u * w], [0, -a - Math.PI / 2, Math.atan(12 * u / w)])); if (k % 2 === 0) for (const s of [-1, 1]) P.push(part(geo.box(.3, 1, .3), 0x9a9288, [x + nx * u * w + Math.cos(a) * 1.8 * s, y + 1.1, z + nz * u * w + Math.sin(a) * 1.8 * s])); } for (const s of [-1, 1]) { P.push(part(geo.cyl(1.7, 2.1, 6, 10), 0x7d756d, [x + nx * w * s, 1, z + nz * w * s])); for (const q of [.3, .7]) L.push(part(geo.sph(.32), 0xffc070, [x + nx * w * q * s, 7.2 - q * q * 5.4, z + nz * w * q * s])); } } }
  g.add(new THREE.Mesh(bake(P), new THREE.MeshLambertMaterial({ vertexColors: true })), new THREE.Mesh(bake(L.length ? L : [part(geo.sph(.1), 0xffffff, [0, -9, 0])], true), new THREE.MeshBasicMaterial({ vertexColors: true })), shallows(SH, d), ridges(d)); const ln = buildLane(T); g.add(ln.lane, ln.rail); g.children.forEach(m => { m.matrixAutoUpdate = false; }); g.userData.focus = ln.focus; return g;
}

export class World {
  constructor(cv) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; r.info.autoReset = false;
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(0, 110, 420); this.hemi = new THREE.HemisphereLight(); this.key = new THREE.DirectionalLight(); s.add(this.hemi, this.key);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(600, 28, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, sc: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() }, au: { value: 0 }, cl: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader: `uniform vec3 a,b,c,sc,sd;uniform float au,t,cl;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){vec3 n=normalize(v);float y=max(0.,n.y);vec3 o=mix(c,b,smoothstep(0.,.24,y));o=mix(o,a,smoothstep(.16,.8,y));vec3 S=normalize(sd);float d=distance(n,S);o+=sc*(.32*exp(-d*4.)+.25*exp(-d*14.));o=mix(o,sc*1.3,smoothstep(.062,.054,d));
      if(cl>0.&&n.y>.0){vec2 p=n.xz/(y+.16)*1.5+t*.006;float q=N(p)*.52+N(p*2.1+3.)*.29+N(p*4.7+7.)*.19;float m=smoothstep(1.-cl,1.18-cl*.5,q+.12)*smoothstep(.02,.16,y);vec3 k=mix(mix(c,vec3(1.),.55),b,.28*smoothstep(.45,.8,q));k+=sc*.22*exp(-d*3.);o=mix(o,k,m*.8);}
      if(au>.5){float x=atan(n.z,n.x);float w=.26+.06*sin(x*2.+t*.1)+.03*sin(x*5.-t*.17);float q=smoothstep(w-.03,w+.02,y)*exp(-(y-w)*6.);o+=(vec3(.12,.62,.45)*q+vec3(.22,.16,.5)*q*smoothstep(.06,.3,y-w))*(.5+.3*N(vec2(x*16.+t*.25,1.)));vec2 s=n.xz/(y+.35)*46.,g=floor(s);o+=step(.982,h(g))*smoothstep(.25,0.,length(fract(s)-.5))*smoothstep(.1,.4,y)*.8;}
      gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.sky.renderOrder = .2; s.add(this.sky);
    const wg = new THREE.PlaneGeometry(1, 1, 90, 90); wg.rotateX(-Math.PI / 2); { const p = wg.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => Math.sign(v) * (Math.abs(v * 2) ** 1.9) * 420; p.setXYZ(i, f(p.getX(i)), 0, f(p.getZ(i))); } }
    this.water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: { t: U.t, o: { value: new THREE.Vector2() }, dp: { value: new THREE.Color() }, sh: { value: new THREE.Color() }, ka: { value: new THREE.Color() }, kb: { value: new THREE.Color() }, kc: { value: new THREE.Color() }, hz: { value: new THREE.Color() }, sc: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() } },
      vertexShader: `uniform float t;uniform vec2 o;varying vec3 w;${WAVE}void main(){vec3 p=position;p.xz+=o;float f=1.-smoothstep(90.,200.,length(position.xz));p.y=wv(p.xz,t)*f;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader: `uniform float t;uniform vec3 dp,sh,ka,kb,kc,hz,sc,sd;varying vec3 w;float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
      vec3 sky(vec3 r){float y=max(0.,r.y);vec3 o=mix(kc,kb,smoothstep(0.,.24,y));return mix(o,ka,smoothstep(.16,.8,y));}
      void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 p=w.xz;float n0=N(p*.05+t*.03);vec2 q=p+n0*9.;
      vec2 g=vec2(.0289*cos(p.x*.085+t*1.1)+.0276*cos((p.x+p.y)*.23+t*2.1),.0286*cos(p.y*.11-t*1.35+p.x*.03)+.0276*cos((p.x+p.y)*.23+t*2.1));
      float f=.42,A=.075;vec2 d=vec2(.8,.6);for(int i=0;i<5;i++){float ph=dot(q,d)*f+t*(1.1+f*.55)+n0*6.;g+=d*cos(ph)*A*exp(-D*f*.011);d=vec2(d.x*.36-d.y*.93,d.x*.93+d.y*.36);f*=1.75;A*=.84;}
      vec3 n=normalize(vec3(-g.x,1.,-g.y));float F=.03+.97*pow(1.-max(0.,dot(V,n)),5.);vec3 S=normalize(sd);vec3 o=mix(dp,sh,clamp(.22+w.y*.28+n0*.28+dot(n.xz,-S.xz)*.6,0.,1.));o*=.82+.3*max(0.,dot(n,S));
      vec3 r=reflect(-V,n);r.y=abs(r.y);o=mix(o,sky(r)*vec3(.86,.94,1.),clamp(F,0.,.5));float s=max(0.,dot(r,S));o+=sc*(pow(s,420.)*1.8+pow(s,36.)*.13);o=mix(o,hz,smoothstep(150.,430.,D));gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.water.renderOrder = .1; this.water.frustumCulled = false; s.add(this.water);
    this.dec = new Sprites(s, 900, { flat: true, order: 1 }); this.nor = new Sprites(s, 700, { order: 3 }); this.add = new Sprites(s, 500, { add: true, order: 4 }); this.fx = new Particles(520);
    this.cams = [0, 1].map(() => new THREE.PerspectiveCamera(62, 1, .4, 700)); this.time = 0; this.foc = [0, 0]; this.cache = []; this.q = 1;
    const gl = r.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info'); this.gpu = ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : ''; this.soft = /swiftshader|llvmpipe|software|basic render/i.test(this.gpu); this.load(0); this.quality(1);
  }
  load(i) {
    const c = this.cache[i] ||= (() => { const T = makeTrack(TRACKS[i]); return { T, g: buildScene(T, i) }; })(); if (this.cur) this.scene.remove(this.cur.g); this.cur = c; this.scene.add(c.g); const d = c.T.d, u = this.sky.material.uniforms, w = this.water.material.uniforms, sd = new THREE.Vector3(...d.sun).normalize();
    [u.a, u.b, u.c].forEach((q, k) => q.value.set(d.sky[k])); u.sc.value.set(d.sunC); u.sd.value.copy(sd); u.au.value = i === 2 ? 1 : 0; w.dp.value.set(d.deep); w.sh.value.set(d.shal); w.ka.value.set(d.sky[0]); w.kb.value.set(d.sky[1]); w.kc.value.set(d.sky[2]); w.hz.value.set(d.sky[2]).lerp(new THREE.Color(d.sky[1]), .3); u.cl.value = d.cloud; w.sc.value.set(d.sunC); w.sd.value.copy(sd);
    this.scene.fog.color.copy(w.hz.value); this.key.color.set(d.light); this.key.intensity = d.li; this.key.position.set(sd.x * -.4, 1, -sd.z).multiplyScalar(50); this.hemi.color.set(d.hemi[0]); this.hemi.groundColor.set(d.hemi[1]); this.hemi.intensity = d.hi * 1.35; return c.T;
  }
  quality(q) { this.q = q; this.resize(); }
  resize() { const w = innerWidth, h = innerHeight, q = this.q, pr = Math.min(devicePixelRatio || 1, [2, 1.4, 1.1, .85, .62][q], Math.sqrt([4e6, 2.3e6, 1.5e6, 9e5, 5e5][q] / (w * h))); this.w = w; this.h = h; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); }
  draw(dt, views) {
    this.time += dt; const t = this.time; this.sky.material.uniforms.t.value = t; const u = this.water.material.uniforms; u.t.value = t; this.fx.update(dt, this.nor, this.add); this.dec.flush(t); this.nor.flush(t); this.add.flush(t); this.r.info.reset(); const n = views, { w, h } = this; this.r.setScissorTest(n > 1);
    for (let i = 0; i < n; i++) { const c = this.cams[i], H = n > 1 ? Math.floor(h / 2) : h, y = n > 1 ? (i ? 0 : h - H) : 0; if (n > 1) this.r.setScissor(0, y, w, H); this.r.setViewport(0, y, w, H); const as = w / H; c.aspect = as; this.cur.g.userData.focus(this.foc[i] || 0); c.fov = (as < .8 ? 76 : as > 2.4 ? 47 : 58) + (c.kick || 0); c.updateProjectionMatrix(); this.sky.position.copy(c.position); u.o.value.set(Math.round(c.position.x / 2) * 2, Math.round(c.position.z / 2) * 2); this.r.render(this.scene, c); }
  }
}
