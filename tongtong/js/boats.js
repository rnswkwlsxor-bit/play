// 통통배와 선장들
import * as THREE from 'three';
import { G as geo, part, bake, outline } from './kit.js';
import { geo as mdl, sculptMat } from '../../core/mesh.js';
export const KM = sculptMat({ envMapIntensity: 1.1 });
// sp 빠르기, tn 회전, bs 부스터, c 배 색, a 띠 색, cost 조개로 데려오기
export const RACERS = [
  { id: 'otter', n: '수달', c: 0xff5a3c, a: 0xffd23f, f: 0xa86f45, l: 0xffe6c0, sp: 3, tn: 3, bs: 3 }, { id: 'duck', n: '오리', c: 0x2f9df0, a: 0xffffff, f: 0xffd92e, l: 0xff8a2a, sp: 2, tn: 5, bs: 2 }, { id: 'cat', n: '고양이', c: 0xff7da8, a: 0xffffff, f: 0xfff4e6, l: 0xffa8b8, sp: 3, tn: 4, bs: 2 }, { id: 'bear', n: '곰', c: 0x35b56a, a: 0xffd23f, f: 0x8a5636, l: 0xe8b98a, sp: 5, tn: 1, bs: 3 },
  { id: 'rabbit', n: '토끼', c: 0x9a6cf0, a: 0xffc0de, f: 0xffffff, l: 0xffb6c8, sp: 2, tn: 4, bs: 3 }, { id: 'frog', n: '개구리', c: 0xffb21f, a: 0x4ec83f, f: 0x5fd04a, l: 0xd8f0a0, sp: 2, tn: 3, bs: 4 }, { id: 'penguin', n: '펭귄', c: 0x18b8c4, a: 0xffffff, f: 0x2f4580, l: 0xffffff, sp: 4, tn: 2, bs: 3 }, { id: 'goblin', n: '도깨비', c: 0xc8324a, a: 0x2b2350, f: 0x36c4d6, l: 0xffd257, sp: 3, tn: 2, bs: 4 },
  { id: 'fox', n: '여우', c: 0xf4f0ea, a: 0xff7a2a, f: 0xff8a34, l: 0xffffff, sp: 4, tn: 3, bs: 3, cost: 80 }, { id: 'panda', n: '판다', c: 0x3a4258, a: 0x8fe06a, f: 0xffffff, l: 0xf4f4f4, sp: 4, tn: 2, bs: 4, cost: 180 }, { id: 'croc', n: '악어', c: 0x2a7f5c, a: 0xff5a3c, f: 0x6fbf4a, l: 0xe8f0a8, sp: 5, tn: 2, bs: 4, cost: 320 }, { id: 'unicorn', n: '유니콘', c: 0xffffff, a: 0xff8fd0, f: 0xfff6ff, l: 0xffc0e4, sp: 4, tn: 4, bs: 5, cost: 600 },
  { id: 'shiba', n: '택배 시바', c: 0x2f6fe0, a: 0xffc21f, sp: 4, tn: 3, bs: 3, cost: 120 }, { id: 'pigeon', n: '둘기', c: 0x7a86a4, a: 0x3fd0a8, sp: 3, tn: 5, bs: 2, cost: 140 }, { id: 'hamster', n: '알바 햄찌', c: 0x2fae5a, a: 0xffffff, sp: 3, tn: 4, bs: 4, cost: 220 }, { id: 'pig', n: '꿀이', c: 0xe8402f, a: 0xffe08a, sp: 5, tn: 2, bs: 3, cost: 260 },
  { id: 'koala', n: '코코', c: 0x6a7cf0, a: 0xfff0b0, sp: 2, tn: 5, bs: 4, cost: 300 }, { id: 'raccoon', n: '너구리', c: 0x3fc48a, a: 0x2a2834, sp: 4, tn: 4, bs: 3, cost: 360 }, { id: 'tiger', n: '관장 범이', c: 0xffffff, a: 0xff3a3a, sp: 5, tn: 3, bs: 4, cost: 480 }, { id: 'capy', n: '카피', c: 0xffa03a, a: 0xffffff, sp: 4, tn: 4, bs: 4, cost: 540 }
];
/* 배 몸통: 뒤에서 앞으로 단면을 이어 붙인다 */
const W = t => 1.3 * Math.pow(Math.max(0, 1 - t ** 3.1), .62) * (.9 + .1 * Math.min(1, t * 5)), SH = t => .82 + .62 * t ** 2.6, KE = t => -.42 + 1.05 * t ** 3.4, Zz = t => -2.6 + 5.7 * t;
function hull(c, a) {
  const N = 18, M = 16, V = [], C = [], I = [], k = new THREE.Color(), bands = [[0, .16, a], [.16, .8, c], [.8, 1, 0xffffff]];
  for (const [u0, u1, col] of bands) for (const s of [-1, 1]) { const b = V.length / 3, m = 5; for (let i = 0; i <= N; i++) for (let j = 0; j <= m; j++) { const t = i / N, u = u0 + (u1 - u0) * j / m, w = W(t), y0 = SH(t), y1 = KE(t); const x = w * Math.pow(Math.max(0, Math.cos(u * 1.5708)), .55), y = y0 + (y1 - y0) * u; V.push(s * x, y, Zz(t) + (1 - u) * .35 * t * t); k.set(col).multiplyScalar(1.05 - .28 * u); C.push(k.r, k.g, k.b); if (i && j) { const q = b + i * (m + 1) + j, p = q - m - 1; s > 0 ? I.push(p - 1, q - 1, p, p, q - 1, q) : I.push(p - 1, p, q - 1, p, q, q - 1); } } }
  { const b = V.length / 3; V.push(0, .1, Zz(0)); k.set(c).multiplyScalar(.8); C.push(k.r, k.g, k.b); for (let j = 0; j <= 20; j++) { const q = j / 10 - 1, u = 1 - Math.abs(q), x = Math.sign(q) * W(0) * Math.pow(Math.max(0, Math.cos(u * 1.5708)), .55); V.push(x, SH(0) + (KE(0) - SH(0)) * u, Zz(0)); C.push(k.r, k.g, k.b); if (j) I.push(b, b + j + 1, b + j); } }
  { const b = V.length / 3; k.set(0xffdca0); for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { const t = i / N; V.push(s * W(t) * .98, SH(t) - .1, Zz(t) + .35 * t * t); C.push(k.r, k.g, k.b); if (i && s > 0) { const q = b + i * 2; I.push(q - 2, q, q - 1, q - 1, q, q + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
let rimG; const rim = () => rimG ||= (() => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * .995; p.push(new THREE.Vector3(-W(t), SH(t), Zz(t) + .35 * t * t)); } for (let i = 14; i >= 0; i--) { const t = i / 14 * .995; p.push(new THREE.Vector3(W(t), SH(t), Zz(t) + .35 * t * t)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true, 'centripetal'), 72, .2, 7, true); })();
const cache = {}, INK = new THREE.MeshBasicMaterial({ color: 0x14224a, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
const boatMat = () => { const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x555555 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimL=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);outgoingLight+=vec3(.55,.75,.9)*rimL*.45+diffuseColor.rgb*.1;\n#include <opaque_fragment>'); }; return m; };
export function boat(i) {
  const d = RACERS[i], root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); const mat = boatMat();
  if (!cache[i]) {
    const P = [part(hull(d.c, d.a), null), part(rim(), d.id === 'fox' || d.id === 'unicorn' ? d.a : d.c), part(geo.box(1.9, .5, .5), d.a, [0, 1.05, -1.55]), part(geo.box(1.7, 1.05, .35), d.a, [0, 1.45, -1.72], [-.18, 0, 0])];
    for (const s of [-1, 1]) P.push(part(geo.box(.62, .62, .95), 0x2a3358, [s * .55, 1.02, -2.75]), part(geo.box(.66, .22, 1), d.a, [s * .55, 1.38, -2.75]), part(geo.cyl(.2, .26, .5, 10), 0xc8d4e8, [s * .55, .72, -3.3], [Math.PI / 2, 0, 0]), part(geo.box(.14, .9, .3), 0x2a3358, [s * .55, .35, -2.95]));
    // 앞유리, 뒤 날개, 앞 등
    P.push(part(geo.sph(1, 14, 8), 0x9fe8ff, [0, 1.12, 1.02], [.35, 0, 0], [1.02, .62, .34]), part(geo.sph(1, 14, 8), 0xffffff, [0, 1.02, 1.06], [.35, 0, 0], [1.1, .52, .3]), part(geo.sph(.2, 10, 8), 0xfff2a0, [0, 1.46, 2.75], [0, 0, 0], [1.3, .8, 1]));
    for (const s of [-1, 1]) P.push(part(geo.box(.12, 1.05, .5), d.c, [s * 1.02, 1.5, -2.2], [-.25, 0, 0])); P.push(part(geo.box(2.7, .14, .78), d.a, [0, 2.06, -2.36], [.12, 0, 0]), part(geo.box(.16, .42, .9), d.c, [-1.35, 2.08, -2.36]), part(geo.box(.16, .42, .9), d.c, [1.35, 2.08, -2.36]));
    P.push(part(geo.tor(.34, .07), 0x2a3358, [0, 1.66, .74], [-.55, 0, 0]));
    const bg = bake(P); cache[i] = [bg, outline(bg, .05)];
  }
  const b = new THREE.Mesh(cache[i][0], mat), b2 = new THREE.Mesh(cache[i][1], INK), man = new THREE.Group(), head = new THREE.Group(), sl = [d.c, d.a]; man.position.set(0, 1.62, -.2); man.scale.setScalar(1.06); head.position.y = -.05; const tr = new THREE.Mesh(mdl('t_base', 0, sl), KM), fc = new THREE.Mesh(mdl('h_' + d.id, 0, sl), KM); head.add(fc); man.add(tr, head); tilt.add(b, man, b2); return { root, tilt, head, mat, ink: [b2, b2], lod(l) { if (this.l === l) return; this.l = l; tr.geometry = mdl('t_base', l, sl); fc.geometry = mdl('h_' + d.id, l, sl); } };
}
/* 선장 얼굴 그림: 메뉴와 순위표에 쓴다 */
export function portraits(r, size = 144) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, .1, 50), W = size * 2, rt = new THREE.WebGLRenderTarget(W, W, { colorSpace: THREE.SRGBColorSpace, samples: 0 }), cv = document.createElement('canvas'), big = document.createElement('canvas'), buf = new Uint8Array(W * W * 4); big.width = big.height = W; cv.width = cv.height = size; const k = new THREE.DirectionalLight(0xfff4e0, 2.6), k2 = new THREE.DirectionalLight(0xbfd8ff, 1.2); k.position.set(-2, 4, 5); k2.position.set(4, 1, -2); s.add(new THREE.HemisphereLight(0xffffff, 0xb8c8e8, 2.1), k, k2); const bx = big.getContext('2d'), cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; const old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(); r.setClearColor(0, 0);
  const out = RACERS.map(d => { const m = new THREE.Mesh(mdl('h_' + d.id, 0, [d.c, d.a]), KM), t = new THREE.Mesh(mdl('t_base', 1, [d.c, d.a]), KM), tall = { rabbit: 1, unicorn: .7, goblin: .5, koala: .75, pig: .65, capy: .45, pigeon: .3 }[d.id] || 0; m.position.y = -.05; s.add(m, t); m.rotation.y = -.12; const y = .66 + tall * .42; c.position.set(-.9, y + .25, 5.2 + tall * 1.9); c.lookAt(0, y, 0); r.setRenderTarget(rt); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, W, W, buf); s.remove(m, t); const id = bx.createImageData(W, W), n = W * 4; for (let q = 0; q < W; q++) id.data.set(buf.subarray((W - 1 - q) * n, (W - q) * n), q * n); bx.putImageData(id, 0, 0); cx.clearRect(0, 0, size, size); cx.drawImage(big, 0, 0, size, size); return cv.toDataURL(); });
  r.setRenderTarget(null); rt.dispose(); r.setClearColor(old, oa); return out;
}
export const itemBox = () => new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), new THREE.MeshLambertMaterial({ color: 0xffd23f, transparent: true, opacity: .72, emissive: 0x8a5a00 }));
export const duckG = () => bake([part(geo.sph(.6), 0xffe04a, [0, .4, 0], [0, 0, 0], [1, .8, 1.25]), part(geo.sph(.4), 0xffe04a, [0, 1.05, .35]), part(geo.box(.34, .1, .3), 0xff8a2a, [0, .98, .78]), part(geo.sph(.07), 0x1a1a2a, [-.18, 1.15, .68]), part(geo.sph(.07), 0x1a1a2a, [.18, 1.15, .68])]);
export const shellG = () => bake([part(geo.sph(.5), 0xffd0e0, [0, 0, 0], [0, 0, 0], [1, .9, .35]), ...[-.6, -.3, 0, .3, .6].map(a => part(geo.box(.07, .8, .1), 0xff8fb0, [Math.sin(a) * .22, .02, .15], [0, 0, -a])), part(geo.box(.3, .16, .2), 0xff8fb0, [0, -.42, 0])]);

// 고래: +z 쪽이 머리
export function whale() {
  const g = new THREE.SphereGeometry(1, 26, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z < 0 ? Math.max(.1, 1 - Math.pow(-z, 1.5) * .92) : 1; p.setXYZ(i, p.getX(i) * 1.75 * k, p.getY(i) * 1.6 * k + (z < 0 ? z * z * .5 : 0), z * 5.6); } g.computeVertexNormals();
  const P = [part(g, 0x46627e), part(geo.sph(1, 20, 14), 0xd8dfe2, [0, -.5, 1.3], [0, 0, 0], [1.42, 1.18, 3.7])]; for (const s of [-1, 1]) P.push(part(geo.sph(1), 0x3a536c, [s * 2.2, -.5, 1.4], [0, s * .5, s * -.4], [1.4, .14, .6]), part(geo.sph(1), 0x3a536c, [s * 1.25, .6, -5.9], [0, s * .6, 0], [1.45, .13, .62]), part(geo.sph(.16), 0x141a22, [s * 1.5, .15, 3.2])); P.push(part(geo.cone(.35, .9, 6), 0x3a536c, [0, 1.5, -1.9], [-.6, 0, 0]));
  return new THREE.Mesh(bake(P), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x8899aa }));
}

export const eggG = () => bake([part(geo.sph(1, 20, 12), 0xffffff, [0, .3, 0], [0, 0, 0], [1.9, .95, 1.6]), part(geo.sph(1, 16, 10), 0xffa41f, [0, .75, 0], [0, 0, 0], [1, .7, .95])]);
