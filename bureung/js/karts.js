// 카트와 선수들
import * as THREE from 'three';
import { geo, sculptMat } from './mesh.js';
// sp 빠르기, tn 회전, bs 부스터, c 차 색, a 포인트 색, k 차 종류, cost 코인으로 데려오기
export const RACERS = [
  { id: 'otter', n: '수달', k: 0, c: 0xff4a24, a: 0xffc91f, sp: 3, tn: 3, bs: 3 }, { id: 'duck', n: '오리', k: 1, c: 0x1f74f2, a: 0xffffff, sp: 2, tn: 5, bs: 2 }, { id: 'cat', n: '고양이', k: 0, c: 0xff6fa6, a: 0xfff4fa, sp: 3, tn: 4, bs: 2 }, { id: 'bear', n: '곰', k: 2, c: 0x23a453, a: 0xffc21f, sp: 5, tn: 1, bs: 3 },
  { id: 'rabbit', n: '토끼', k: 3, c: 0x8a52f0, a: 0xffb0da, sp: 2, tn: 4, bs: 3 }, { id: 'frog', n: '개구리', k: 2, c: 0xffa51a, a: 0x3fbf35, sp: 2, tn: 3, bs: 4 }, { id: 'penguin', n: '펭귄', k: 1, c: 0x10b5c8, a: 0xffe04a, sp: 4, tn: 2, bs: 3 }, { id: 'goblin', n: '도깨비', k: 3, c: 0xe02846, a: 0x2a2350, sp: 3, tn: 2, bs: 4 },
  { id: 'fox', n: '여우', k: 1, c: 0xf6f2ec, a: 0xff6a1a, sp: 4, tn: 3, bs: 3, cost: 80 }, { id: 'panda', n: '판다', k: 2, c: 0x2f3550, a: 0x8fe06a, sp: 4, tn: 2, bs: 4, cost: 180 }, { id: 'croc', n: '악어', k: 0, c: 0x147a52, a: 0xff5a3c, sp: 5, tn: 2, bs: 4, cost: 320 }, { id: 'unicorn', n: '유니콘', k: 3, c: 0xffffff, a: 0xff7ac8, sp: 4, tn: 4, bs: 5, cost: 600 },
  { id: 'shiba', n: '택배 시바', k: 2, c: 0x2f6fe0, a: 0xffc21f, sp: 4, tn: 3, bs: 3, cost: 120 }, { id: 'pigeon', n: '둘기', k: 1, c: 0x7a86a4, a: 0x3fd0a8, sp: 3, tn: 5, bs: 2, cost: 140 }, { id: 'hamster', n: '알바 햄찌', k: 0, c: 0x2fae5a, a: 0xffffff, sp: 3, tn: 4, bs: 4, cost: 220 }, { id: 'pig', n: '꿀이', k: 2, c: 0xe8402f, a: 0xffffff, sp: 5, tn: 2, bs: 3, cost: 260 },
  { id: 'koala', n: '코코', k: 0, c: 0x6a7cf0, a: 0xfff0b0, sp: 2, tn: 5, bs: 4, cost: 300 }, { id: 'raccoon', n: '너구리', k: 3, c: 0x3fc48a, a: 0x2a2834, sp: 4, tn: 4, bs: 3, cost: 360 }, { id: 'tiger', n: '관장 범이', k: 3, c: 0xffffff, a: 0xff3a3a, sp: 5, tn: 3, bs: 4, cost: 480 }, { id: 'capy', n: '카피', k: 1, c: 0xffa03a, a: 0xffffff, sp: 4, tn: 4, bs: 4, cost: 540 }
];
// 차 종류마다 바퀴 자리 [x, y, z, 크기]와 앉은 높이
export const KART = [{ y: 1.8, tire: 0, w: [[1.24, .6, 1.5, 1], [1.3, .66, -1.45, 1.1]] }, { y: 1.74, tire: 0, w: [[1.32, .6, 1.55, 1], [1.36, .66, -1.5, 1.1]] }, { y: 1.95, tire: 1, w: [[1.28, .7, 1.5, 1.14], [1.3, .72, -1.48, 1.18]] }, { y: 1.74, tire: 0, w: [[1.34, .6, 1.48, 1], [1.36, .68, -1.46, 1.14]] }];
export const KM = sculptMat({ envMapIntensity: 1.35 });
export function boat(i) {
  const d = RACERS[i], k = KART[d.k], root = new THREE.Group(), tilt = new THREE.Group(), M = (n, p) => { const m = new THREE.Mesh(geo(n, 0, [d.c, d.a]), KM); m.castShadow = m.receiveShadow = true; p.add(m); return m; }; root.add(tilt); const body = M('kart' + d.k, tilt), man = new THREE.Group(), head = new THREE.Group(); man.position.set(0, k.y, -.18); tilt.add(man); const torso = M('t_base', man); head.position.y = -.05; man.add(head); const face = M('h_' + d.id, head);
  return { root, tilt, man, head, k, lod(l) { if (this.l === l) return; this.l = l; body.geometry = geo('kart' + d.k, l, [d.c, d.a]); torso.geometry = geo('t_base', l, [d.c, d.a]); face.geometry = geo('h_' + d.id, l, [d.c, d.a]); } };
}
/* 선수 얼굴 그림: 메뉴와 순위표에 쓴다 */
export function portraits(r, size = 144) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, .1, 50), W = size * 2, rt = new THREE.WebGLRenderTarget(W, W, { colorSpace: THREE.SRGBColorSpace, samples: 0 }), cv = document.createElement('canvas'), big = document.createElement('canvas'), buf = new Uint8Array(W * W * 4); big.width = big.height = W; cv.width = cv.height = size; const k = new THREE.DirectionalLight(0xfff4e0, 2.6), k2 = new THREE.DirectionalLight(0xbfd8ff, 1.2); k.position.set(-2, 4, 5); k2.position.set(4, 1, -2); s.add(new THREE.HemisphereLight(0xffffff, 0xb8c8e8, 2.1), k, k2); const bx = big.getContext('2d'), cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high'; const old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha(); r.setClearColor(0, 0);
  const out = RACERS.map(d => { const m = new THREE.Mesh(geo('h_' + d.id, 0, [d.c, d.a]), KM), t = new THREE.Mesh(geo('t_base', 1, [d.c, d.a]), KM), tall = { rabbit: 1, unicorn: .7, goblin: .5, koala: .75, pig: .65, capy: .45, pigeon: .3 }[d.id] || 0; m.position.y = -.05; s.add(m, t); m.rotation.y = -.12; const y = .66 + tall * .42; c.position.set(-.9, y + .25, 5.2 + tall * 1.9); c.lookAt(0, y, 0); r.setRenderTarget(rt); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, W, W, buf); s.remove(m, t); const id = bx.createImageData(W, W), n = W * 4; for (let q = 0; q < W; q++) id.data.set(buf.subarray((W - 1 - q) * n, (W - q) * n), q * n); bx.putImageData(id, 0, 0); cx.clearRect(0, 0, size, size); cx.drawImage(big, 0, 0, size, size); return cv.toDataURL(); });
  r.setRenderTarget(null); rt.dispose(); r.setClearColor(old, oa); return out;
}
export const inst = (n, max, slots, lod = 0, mat = KM) => { const m = new THREE.InstancedMesh(geo(n, lod, slots), mat, max); m.frustumCulled = false; m.count = 0; m.castShadow = true; m.receiveShadow = true; return m; };
/* 길 위를 뛰어넘는 깜짝 손님 */
export const jumper = i => { const m = new THREE.Mesh(geo(['cow', 'train', 'rex', 'rocket'][i], 0), KM); m.scale.setScalar([2.5, 1.1, 1.1, 1.1][i]); m.castShadow = true; return m; };
