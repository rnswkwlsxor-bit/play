// 도형을 조립해 만드는 캐릭터들. 부품을 하나의 메시로 합쳐 그리기 횟수를 줄인다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const memo = new Map(), M = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
export const G = {
  sph: (r, a = 14, b = 10) => M(`s${r},${a}`, () => new THREE.SphereGeometry(r, a, b)),
  box: (x, y, z) => M(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z)),
  cyl: (a, b, h, n = 10) => M(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n)),
  cone: (r, h, n = 10) => M(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n)),
  ico: (r, d = 0) => M(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  tor: (r, t, a = 6.2832) => M(`t${r},${t},${a}`, () => new THREE.TorusGeometry(r, t, 7, 18, a)),
  roof(w, d, h) {
    const g = new THREE.PlaneGeometry(w, d, 14, 12); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, z = p.getZ(i) / d * 2, e = Math.abs(z); p.setY(i, h * Math.pow(Math.max(0, 1 - e), 1.5) + .55 * Math.pow(Math.abs(x), 3) * (.4 + e * .8)); if (e < .2) p.setX(i, p.getX(i) * (.78 + e)); }
    g.computeVertexNormals(); return g;
  }
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function part(g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) { return { g, color, p, r, s }; }
export function bake(parts, flat) {
  const out = parts.map(({ g, color, p, r, s }) => {
    let q = g.index ? g.toNonIndexed() : g.clone(); q.deleteAttribute('uv');
    _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s)); q.applyMatrix4(_m); q.computeBoundingBox();
    const c = new THREE.Color(color), P = q.attributes.position, n = P.count, C = new Float32Array(n * 3), b = q.boundingBox, H = Math.max(.001, b.max.y - b.min.y);
    for (let i = 0; i < n; i++) { const k = flat ? 1 : .7 + .38 * (P.getY(i) - b.min.y) / H; C[i * 3] = c.r * k; C[i * 3 + 1] = c.g * k; C[i * 3 + 2] = c.b * k; }
    q.setAttribute('color', new THREE.BufferAttribute(C, 3)); return q;
  });
  const g = mergeGeometries(out); out.forEach(o => o.dispose()); return g;
}
export function charMat({ sway = false, rim = .28 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 }), u = { uT: { value: 0 }, uRim: { value: rim } }; m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform float uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);outgoingLight+=(diffuseColor.rgb*.6+vec3(.35,.35,.45))*rm*uRim;\n#include <opaque_fragment>');
    if (sway) s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw=max(0.,position.y-2.)*.03;transformed.x+=sin(uT*1.4+position.x*.4+position.z*.3)*sw;transformed.z+=cos(uT*1.1+position.x*.5)*sw*.6;');
  };
  m.customProgramCacheKey = () => sway ? 'sway' : 'rim'; return m;
}
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true }); glowMat.color.setScalar(1.9);
const cacheG = new Map();
function node(key, parts, mat, glow) {
  if (!cacheG.has(key)) cacheG.set(key, bake(parts, glow)); const m = new THREE.Mesh(cacheG.get(key), glow ? glowMat : mat); m.castShadow = !glow; return m;
}
const eyes = (y, z, dx, r, col = 0x1c1024) => [part(G.sph(r), 0xffffff, [-dx, y, z], [0, 0, 0], [1, 1.15, .6]), part(G.sph(r), 0xffffff, [dx, y, z], [0, 0, 0], [1, 1.15, .6]), part(G.sph(r * .55), col, [-dx * .92, y - .01, z + r * .42]), part(G.sph(r * .55), col, [dx * .92, y - .01, z + r * .42]), part(G.sph(r * .2), 0xffffff, [-dx * .8, y + r * .3, z + r * .85]), part(G.sph(r * .2), 0xffffff, [dx * 1.02, y + r * .3, z + r * .85])];

/* ---------- 주인공 ---------- */
export function dokkaebi(v = 0) {
  const skin = [0x3fb8c9, 0xf0705a, 0x7cc24a, 0x4a86e8, 0xf2c230, 0x8a6ad8][v], dark = [0x2a8fa6, 0xc94a3f, 0x558f2e, 0x2f5fc0, 0xc9921a, 0x5f45a8][v], hair = [0x2b1b45, 0x3b1420, 0x5a2f1a, 0x12305a, 0x3a2a10, 0xe8e4ff][v], vest = [0xff6b35, 0x3e5bd6, 0xf07fae, 0x5fe0d8, 0x4a3a8a, 0x2a1c4a][v], light = [0xc9f2ee, 0xffd9c2, 0xe6f5c4, 0xd4e6ff, 0xfff2c0, 0xe4d8ff][v];
  const root = new THREE.Group(), sq = new THREE.Group(), mat = charMat(); root.add(sq); const o = { root, sq, mat };
  const add = (n, k, P, p = sq, glow) => { const m = o[n] = node('d' + v + k, P, mat, glow); p.add(m); return m; };
  add('body', 'body', [part(G.sph(.5), skin, [0, .62, 0], [0, 0, 0], [1, .95, .92]), part(G.sph(.53), vest, [0, .72, -.05], [0, 0, 0], [1, .72, .95]), part(G.cyl(.47, .52, .26, 12), 0x5b3a8c, [0, .36, 0]), part(G.tor(.49, .055), 0xffd257, [0, .5, 0], [1.57, 0, 0])]);
  add('belly', 'belly', [part(G.sph(.36), light, [0, 0, .0])]); o.belly.position.set(0, .6, .22);
  const head = o.head = new THREE.Group(); head.position.y = 1.22; sq.add(head);
  const H = [part(G.sph(.55, 18, 14), skin, [0, .1, 0], [0, 0, 0], [1.08, .95, 1]), part(G.cone(.15, .4, 6), skin, [-.62, .2, 0], [0, 0, 1.15]), part(G.cone(.15, .4, 6), skin, [.62, .2, 0], [0, 0, -1.15]), ...eyes(.18, .46, .22, .135), part(G.box(.2, .05, .06), hair, [-.23, .4, .47], [0, 0, -.25]), part(G.box(.2, .05, .06), hair, [.23, .4, .47], [0, 0, .25]), part(G.sph(.09), 0xff9d9d, [-.4, 0, .38], [0, 0, 0], [1, .6, .5]), part(G.sph(.09), 0xff9d9d, [.4, 0, .38], [0, 0, 0], [1, .6, .5])];
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, b = i % 2; H.push(part(G.cone(.2, .46, 5), hair, [Math.cos(a) * .33, .48 + b * .08, Math.sin(a) * .3 - .12], [Math.sin(a) * .9 - .2, 0, -Math.cos(a) * .9])); }
  H.push(part(G.sph(.45), hair, [0, .3, -.15], [0, 0, 0], [1.1, .8, .95]));
  const horns = v === 1 ? [-.24, .24] : [0]; const deco = { // 빨래: 팬티 모자와 집게, 배달: 안전모, 잔소리: 뽀글머리와 머리띠, 리모컨: 더듬이 안테나
    2: () => [part(G.sph(.6, 18, 12), 0xf7f4ff, [0, .3, -.03], [-.1, 0, 0], [1.08, .74, 1.04]), part(G.tor(.6, .06), 0xff8fb8, [0, .3, 0], [1.45, 0, 0], [1.07, 1, 1]), ...[[-.35, .62, .28], [.35, .62, .28], [0, .72, .05], [-.2, .5, .5], [.22, .52, .5]].map(q => part(G.sph(.075), 0xff5f8f, q)), part(G.box(.09, .42, .14), 0xffc24a, [.62, .62, 0], [0, 0, -.5]), part(G.box(.09, .42, .14), 0xe89a2a, [.7, .58, 0], [0, 0, -.7])],
    3: () => [part(G.sph(.64, 18, 12), 0xef3f3a, [0, .3, -.06], [-.12, 0, 0], [1.06, .84, 1.06]), part(G.box(.14, .1, 1.1), 0xffffff, [0, .84, -.06]), part(G.cyl(.64, .64, .07, 18), 0x2a2f45, [0, .3, .02], [.1, 0, 0]), part(G.box(.8, .07, .3), 0x2a2f45, [0, .38, .6], [.25, 0, 0])],
    4: () => [...Array.from({ length: 20 }, (_, i) => { const a = i * 2.4, r = .52 * Math.sqrt(i / 20) + .1; return part(G.sph(.19, 8, 6), i % 3 ? 0x6b3a1c : 0x7d4824, [Math.cos(a) * r * 1.1, .82 - r * r * .9, Math.sin(a) * r - .14]); }), part(G.tor(.58, .07, 3.14), 0xff6fa5, [0, .32, .06], [-.25, 0, 0], [1, .95, 1])],
    5: () => [part(G.box(.5, .1, .4), 0x2a2f45, [0, .74, -.05]), ...[-1, 1].flatMap(i => [part(G.cyl(.025, .035, .8, 6), 0xcfd6e6, [i * .3, 1.08, -.05], [0, 0, -i * .55]), part(G.sph(.1), i < 0 ? 0xff5a4a : 0x5affa0, [i * .51, 1.42, -.05])]), part(G.box(.3, .5, .1), 0x20243a, [.75, -.05, .35], [0, .4, -.2]), part(G.sph(.05), 0xff5a4a, [.72, .1, .42]), ...[0, 1, 2, 3].map(i => part(G.sph(.035), 0xffffff, [.7 + (i % 2) * .1, -.05 - (i >> 1) * .11, .42]))]
  }[v]; if (deco) { H.splice(-10); H.push(...deco()); if (v === 2 || v === 5) H.push(part(G.sph(.45), hair, [0, .2, -.2], [0, 0, 0], [1.1, .8, .95])); if (v > 2) horns.length = 0; }
  for (const x of horns) H.push(part(G.cone(.13, .5, 8), 0xffd257, [x, .78, .12], [.15, 0, -x * .8]), part(G.tor(.11, .025), 0xe09a2a, [x * 1.04, .68, .11], [1.7, 0, 0]));
  add('face', 'face', H, head);
  add('mouth', 'mouth', [part(G.sph(.2), 0x4a0f24, [0, 0, 0], [0, 0, 0], [1, 1, .5]), part(G.sph(.12), 0xff6f86, [0, -.07, .05], [0, 0, 0], [1, .6, .5])], head); o.mouth.position.set(0, -.12, .47);
  add('teeth', 'teeth', [part(G.cone(.05, .13, 5), 0xffffff, [-.12, 0, 0]), part(G.cone(.05, .13, 5), 0xffffff, [.12, 0, 0])], head); o.teeth.position.set(0, -.13, .56);
  for (const [n, x] of [['fl', -.2], ['fr', .2]]) { add(n, 'foot', [part(G.sph(.17), dark, [0, .1, .06], [0, 0, 0], [1, .65, 1.35])]); o[n].position.x = x; }
  add('al', 'arm', [part(G.sph(.15), skin, [0, -.17, 0], [0, 0, 0], [.85, 1.5, .85]), part(G.sph(.14), dark, [0, -.38, 0])]); o.al.position.set(-.52, .84, 0);
  const ar = o.ar = new THREE.Group(); ar.position.set(.52, .84, 0); sq.add(ar); add('ar2', 'arm', [], ar);
  const C = [part(G.cyl(.2, .07, .95, 9), 0xc98a3a, [0, .5, 0]), part(G.sph(.2), 0xc98a3a, [0, .98, 0]), part(G.cyl(.09, .09, .12, 8), 0x7a3b2a, [0, .06, 0])];
  for (let i = 0; i < 10; i++) { const a = i * 2.4, y = .42 + i * .058; C.push(part(G.cone(.055, .14, 5), 0xffe28a, [Math.cos(a) * (.1 + y * .13), y, Math.sin(a) * (.1 + y * .13)], [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5])); }
  add('club', 'club', C, ar); o.club.position.set(0, -.4, .1); o.club.rotation.x = .9; return o;
}
export function goldClub() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .55, emissive: 0xffa21a, emissiveIntensity: .55 }), P = [part(G.cyl(1.5, .5, 6, 14), 0xffc93c, [0, 3.4, 0]), part(G.sph(1.5), 0xffc93c, [0, 6.4, 0]), part(G.cyl(.6, .6, .7, 12), 0xc2452d, [0, .4, 0])];
  for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 2.4 + i * .17, r = .6 + y * .17; P.push(part(G.cone(.3, .8, 6), 0xfff0b0, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5])); } return new THREE.Mesh(bake(P), m);
}

/* ---------- 적 ---------- */
const E = {
  lantern: { y: .7, B: [part(G.cyl(.18, .3, .14, 10), 0x7a2331, [0, 1.18, 0]), part(G.cyl(.3, .18, .14, 10), 0x7a2331, [0, .08, 0]), part(G.cyl(.03, .03, .3, 5), 0x3a2230, [0, 1.36, 0]), ...eyes(.7, .47, .19, .12), part(G.sph(.1), 0x5a0f1c, [0, .42, .5], [0, 0, 0], [1.2, .8, .5]), part(G.cyl(.05, .1, .34, 6), 0xffd257, [0, -.14, 0])], L: [part(G.sph(.5), 0xff5b3a, [0, .63, 0], [0, 0, 0], [1.08, .95, 1.08])] },
  mushroom: { y: 0, B: [part(G.cyl(.3, .42, .6, 10), 0xfff0d8, [0, .32, 0]), part(G.sph(.8, 14, 8), 0xd43a6a, [0, .72, 0], [0, 0, 0], [1, .62, 1]), part(G.cyl(.74, .5, .14, 14), 0xffd9c8, [0, .62, 0]), ...[0, 1, 2, 3, 4, 5].map(i => part(G.sph(.14), 0xfff5e0, [Math.cos(i * 1.05) * .52, 1.02, Math.sin(i * 1.05) * .52], [0, 0, 0], [1, .6, 1])), part(G.sph(.18), 0xfff5e0, [0, 1.2, 0], [0, 0, 0], [1, .5, 1]), ...eyes(.4, .32, .14, .09)], L: [] },
  kite: { y: 1.1, B: [part(G.box(1.1, .07, 1.1), 0xf4e3bd, [0, .5, 0], [1.1, .0, .0]), part(G.box(.52, .08, .52), 0x2f63c9, [-.26, .63, -.13], [1.1, 0, 0]), part(G.box(.52, .08, .52), 0xd63d3d, [.26, .4, .1], [1.1, 0, 0]), ...eyes(.62, .3, .22, .13), ...[0, 1, 2, 3].map(i => part(G.box(.16, .05, .3), [0xffd257, 0xd63d3d, 0x2f63c9, 0x35b28f][i], [Math.sin(i) * .1, -.02 - i * .1, -.35 - i * .3], [.4, i * .4, 0]))], L: [part(G.sph(.1), 0xffc04a, [-.6, .8, -.25]), part(G.sph(.1), 0xffc04a, [.6, .8, -.25])] },
  stone: { y: 0, B: [part(G.ico(.75, 1), 0x7e8794, [0, .85, 0], [0, 0, 0], [1, 1.05, .9]), part(G.ico(.36, 0), 0x6a7280, [-.85, .75, .1]), part(G.ico(.36, 0), 0x6a7280, [.85, .75, .1]), part(G.box(.36, .4, .46), 0x5c6470, [-.34, .2, 0]), part(G.box(.36, .4, .46), 0x5c6470, [.34, .2, 0]), part(G.box(.9, .16, .2), 0x4d5560, [0, 1.24, .55]), part(G.sph(.5), 0x5f9a5a, [0, 1.45, -.1], [0, 0, 0], [1.1, .4, 1])], L: [part(G.box(.2, .1, .1), 0xffa020, [-.25, 1.05, .68]), part(G.box(.2, .1, .1), 0xffa020, [.25, 1.05, .68])] },
  toad: { y: 0, B: [part(G.sph(.7), 0x7a4fae, [0, .48, 0], [0, 0, 0], [1.15, .75, 1.05]), part(G.sph(.55), 0xd9b8f0, [0, .38, .22], [0, 0, 0], [1.05, .65, .95]), part(G.sph(.22), 0x7a4fae, [-.36, .95, .22]), part(G.sph(.22), 0x7a4fae, [.36, .95, .22]), ...eyes(1, .38, .36, .14), part(G.box(.8, .05, .1), 0x3a1a5a, [0, .5, .73]), part(G.sph(.22), 0x633b96, [-.7, .16, .35], [0, 0, 0], [1, .6, 1.4]), part(G.sph(.22), 0x633b96, [.7, .16, .35], [0, 0, 0], [1, .6, 1.4])], L: [part(G.sph(.12), 0xd24bff, [-.4, .85, -.35]), part(G.sph(.15), 0xd24bff, [.25, .95, -.4]), part(G.sph(.1), 0xd24bff, [0, .95, -.15])] },
  drum: { y: .35, B: [part(G.cyl(.5, .28, .6, 14), 0xc23b2e, [-.32, .7, 0], [0, 0, 1.57]), part(G.cyl(.28, .5, .6, 14), 0xc23b2e, [.32, .7, 0], [0, 0, 1.57]), part(G.cyl(.55, .55, .08, 16), 0xfff0d2, [-.65, .7, 0], [0, 0, 1.57]), part(G.cyl(.55, .55, .08, 16), 0xfff0d2, [.65, .7, 0], [0, 0, 1.57]), part(G.tor(.52, .05), 0x2c5fae, [-.62, .7, 0], [0, 1.57, 0]), part(G.tor(.52, .05), 0x2c5fae, [.62, .7, 0], [0, 1.57, 0]), ...eyes(.8, .36, .17, .12)], L: [part(G.sph(.12), 0xffd24a, [0, 1.3, 0])] },
  ice: { y: .3, B: [part(G.cone(.5, 1.1, 7), 0x86b9ef, [0, .55, 0]), part(G.sph(.42), 0xdcefff, [0, 1.2, 0]), part(G.cyl(.56, .56, .05, 14), 0x20304f, [0, 1.48, 0]), part(G.cyl(.25, .29, .34, 12), 0x20304f, [0, 1.66, 0]), ...eyes(1.2, .34, .15, .1, 0x10306b)], L: [part(G.ico(.16, 0), 0x7fdcff, [-.65, .8, .1]), part(G.ico(.16, 0), 0x7fdcff, [.65, .8, .1])] },
  /* 보스 */
  bee: {
    y: 1, B: [part(G.sph(1, 18, 14), 0xffc93c, [0, 1.2, -.3], [0, 0, 0], [1, .95, 1.25]), part(G.tor(.98, .13), 0x3b1f2e, [0, 1.2, -.6]), part(G.tor(.84, .13), 0x3b1f2e, [0, 1.2, -1.05]), part(G.cone(.2, .7, 8), 0x3b1f2e, [0, 1.2, -1.75], [-1.57, 0, 0]), part(G.sph(.72, 18, 14), 0xffdf8a, [0, 1.7, .75]), ...eyes(1.8, 1.32, .28, .2), part(G.sph(.12), 0xff7a9a, [-.5, 1.55, 1.2]), part(G.sph(.12), 0xff7a9a, [.5, 1.55, 1.2]), part(G.tor(.16, .03, 3.14), 0x7a2331, [0, 1.52, 1.42], [0, 0, 3.14]), ...[0, 1, 2, 3, 4, 5, 6].map(i => part(G.sph(.26), i % 2 ? 0xff7fb0 : 0xffb6d2, [Math.cos(i * .9 - .3) * .5, 2.35 + (i % 2) * .1, .6 + Math.sin(i * .9 - .3) * .4])), part(G.cyl(.02, .04, .6, 5), 0x3b1f2e, [-.3, 2.7, .9], [.5, 0, .3]), part(G.cyl(.02, .04, .6, 5), 0x3b1f2e, [.3, 2.7, .9], [.5, 0, -.3]),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(G.sph(.6), i % 2 ? 0xf06fa5 : 0xff9cc4, [Math.cos(i * .785) * 1.25, .12, Math.sin(i * .785) * 1.35 - .2], [0, -i * .785, 0], [1.1, .3, .7]))], L: [part(G.sph(.14), 0xffe28a, [-.45, 2.95, 1.1]), part(G.sph(.14), 0xffe28a, [.45, 2.95, 1.1]), part(G.sph(.5), 0xffd27a, [0, .1, -.2], [0, 0, 0], [1, .4, 1])]
  },
  wing: { y: 0, B: [part(G.sph(.8), 0xe8fbff, [.85, 0, 0], [0, 0, .3], [1, .06, .55]), part(G.sph(.55), 0xd4f1ff, [.65, -.1, .6], [0, -.5, .2], [1, .06, .5])], L: [] },
  imugi: { y: .5, B: [part(G.sph(.95, 16, 12), 0x1fa38f, [0, .9, 0], [0, 0, 0], [1, .78, 1.1]), part(G.sph(.6), 0x2bb89f, [0, .72, .95], [0, 0, 0], [1.05, .6, 1]), part(G.sph(.12), 0x0d4f4a, [-.2, .95, 1.5]), part(G.sph(.12), 0x0d4f4a, [.2, .95, 1.5]), ...eyes(1.35, .55, .42, .22), part(G.cone(.14, .9, 7), 0xf2e3b0, [-.45, 1.9, -.25], [-.5, 0, .35]), part(G.cone(.14, .9, 7), 0xf2e3b0, [.45, 1.9, -.25], [-.5, 0, -.35]), part(G.cyl(.02, .05, 1.5, 5), 0xffd257, [-.75, .85, 1.35], [.4, 0, 1.1]), part(G.cyl(.02, .05, 1.5, 5), 0xffd257, [.75, .85, 1.35], [.4, 0, -1.1]), ...[0, 1, 2, 3].map(i => part(G.cone(.24, .7, 6), 0x9fe8d2, [0, 1.6 - i * .06, -.2 - i * .28], [-.9, 0, 0])), part(G.cone(.07, .25, 5), 0xffffff, [-.3, .5, 1.35], [3.14, 0, 0]), part(G.cone(.07, .25, 5), 0xffffff, [.3, .5, 1.35], [3.14, 0, 0])], L: [part(G.sph(.2), 0x8affea, [0, 1.75, .45])] },
  seg: { y: .5, B: [part(G.sph(.8, 14, 10), 0x1a907f, [0, .75, 0], [0, 0, 0], [1, .85, 1]), part(G.sph(.66), 0xbff0d8, [0, .55, 0], [0, 0, 0], [1.05, .75, 1.05]), part(G.cone(.24, .6, 6), 0x9fe8d2, [0, 1.5, -.1], [-.4, 0, 0])], L: [] },
  scare: {
    y: .2, B: [part(G.cyl(.1, .12, 1.5, 7), 0x7a5230, [0, .5, 0]), part(G.cone(1, 1.9, 9), 0x8c2f2a, [0, 1.75, 0]), part(G.cone(1.08, .7, 9), 0xe0b04a, [0, 1, 0]), part(G.cyl(.13, .13, 3.6, 7), 0x7a5230, [0, 2.15, 0], [0, 0, 1.57]), part(G.cyl(.3, .42, .9, 8), 0x8c2f2a, [-1.05, 2.15, 0], [0, 0, 1.57]), part(G.cyl(.42, .3, .9, 8), 0x8c2f2a, [1.05, 2.15, 0], [0, 0, 1.57]), part(G.sph(.68, 16, 12), 0xe9c98a, [0, 3, .05]), part(G.cone(1.35, .75, 12), 0xc79a45, [0, 3.62, 0]), part(G.cyl(1.4, 1.35, .08, 12), 0xa87c33, [0, 3.3, 0]), part(G.box(.5, .08, .1), 0x4a2a1a, [0, 2.72, .66]), part(G.tor(.7, .12), 0xd63d3d, [0, 2.45, 0], [1.57, 0, 0]), ...[-1, 1].flatMap(s => [part(G.cyl(.05, .05, 2.2, 6), 0x5a3a20, [s * 1.85, 2, .3], [.5, 0, 0]), part(G.tor(.7, .08, 2.2), 0xdfe8f0, [s * 1.85, 3, .3], [0, 1.57, 0])]), ...[-1, 1].map(s => part(G.cone(.3, .5, 6), 0xe0b04a, [s * 1.7, 2.15, 0], [0, 0, s * 1.57]))],
    L: [part(G.box(.26, .12, .1), 0xff5a20, [-.25, 3.08, .64], [0, 0, -.3]), part(G.box(.26, .12, .1), 0xff5a20, [.25, 3.08, .64], [0, 0, .3])]
  },
  frost: {
    y: 0, B: [part(G.sph(1.5, 18, 14), 0x6f9fe0, [0, 1.6, 0], [0, 0, 0], [1.05, .95, .95]), part(G.sph(1.15), 0xd9ebff, [0, 1.4, .55], [0, 0, 0], [1, .9, .8]), part(G.cyl(1.35, 1.6, .7, 12), 0x243a78, [0, .72, 0]), part(G.tor(1.45, .12), 0xffd257, [0, 1.05, 0], [1.57, 0, 0]), part(G.sph(.95, 18, 14), 0x8fb8f0, [0, 3.15, .2]), ...eyes(3.25, 1, .34, .2, 0x10306b), part(G.box(.5, .1, .1), 0x20306b, [-.38, 3.62, 1.02], [0, 0, -.35]), part(G.box(.5, .1, .1), 0x20306b, [.38, 3.62, 1.02], [0, 0, .35]), ...[0, 1, 2, 3, 4].map(i => part(G.cone(.24, .9 - Math.abs(i - 2) * .12, 6), 0xf2f8ff, [(i - 2) * .3, 2.5 - Math.abs(i - 2) * -.06, .95], [Math.PI - .1, 0, 0])), part(G.cone(.12, .3, 5), 0xffffff, [-.3, 2.95, 1.12]), part(G.cone(.12, .3, 5), 0xffffff, [.3, 2.95, 1.12]), part(G.cyl(.78, .72, .3, 8), 0xffd257, [0, 3.95, .15]), part(G.box(.55, .6, .8), 0x4a6cb8, [-.7, .3, .15]), part(G.box(.55, .6, .8), 0x4a6cb8, [.7, .3, .15])],
    L: [...[0, 1, 2, 3, 4, 5, 6].map(i => part(G.cone(.15, i % 2 ? .5 : .85, 5), 0x8fe4ff, [Math.cos(i * .9) * .66, 4.3 + (i % 2 ? 0 : .15), .15 + Math.sin(i * .9) * .66]))]
  },
  moon: {
    y: .9, B: [part(G.sph(1.35, 20, 16), 0x2a1c4a, [0, 1.5, 0], [0, 0, 0], [1, 1.05, .95]), part(G.cone(1.5, 1.7, 14), 0x1c1236, [0, .55, -.05], [Math.PI, 0, 0]), part(G.sph(.98, 18, 14), 0xf2ead0, [0, 1.75, .62], [0, 0, 0], [1, 1, .55]), part(G.sph(.92, 18, 14), 0x2a1c4a, [.36, 1.95, .82], [0, 0, 0], [1, 1, .5]), part(G.sph(.17), 0xffe28a, [-.42, 1.78, 1.12], [0, 0, 0], [1, 1.25, .5]), part(G.sph(.08), 0x1a0a30, [-.4, 1.76, 1.21]), part(G.sph(.17), 0xb07aff, [.34, 1.84, 1.25], [0, 0, 0], [1, 1.25, .5]), part(G.sph(.08), 0x1a0a30, [.36, 1.82, 1.34]), part(G.cone(.42, 1.5, 9), 0x3d2870, [-.8, 2.75, -.1], [0, 0, .5]), part(G.cone(.42, 1.5, 9), 0x3d2870, [.8, 2.75, -.1], [0, 0, -.5]), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => part(G.cone(.3, 1, 6), i % 2 ? 0x3d2870 : 0x5a3aa0, [Math.cos(i * .785) * 1.15, .55, Math.sin(i * .785) * 1.1], [Math.PI - Math.sin(i * .785) * .4, 0, Math.cos(i * .785) * .4])), part(G.tor(1.2, .09), 0xffd257, [0, 1.05, 0], [1.57, 0, 0])],
    L: [part(G.sph(.2), 0xffe28a, [0, 1.05, 1.28]), part(G.sph(.12), 0xb07aff, [-1.15, 3.35, -.1]), part(G.sph(.12), 0xb07aff, [1.15, 3.35, -.1])]
  },
  sock: { y: 0, B: [part(G.cyl(.42, .4, 1.3, 12), 0xe9f0ff, [0, .75, 0]), part(G.sph(.45), 0xe9f0ff, [0, 0, .08]), part(G.sph(.42), 0xe9f0ff, [0, -.05, .55], [0, 0, 0], [1, .9, 1.25]), part(G.sph(.36), 0x8fbf4a, [0, -.05, .82]), ...[.55, .85, 1.15].map((y, i) => part(G.cyl(.445, .445, .14, 12), [0xff6f8f, 0x4a8aff, 0xff6f8f][i], [0, y, 0])), part(G.cyl(.47, .45, .2, 12), 0xffffff, [0, 1.42, 0]), part(G.sph(.12), 0x6a8f2a, [.36, .1, .4])], L: [] },
  moto: { y: 0, B: [...[-.75, .75].flatMap(z => [part(G.tor(.32, .11), 0x20222e, [0, .38, z], [0, 1.57, 0]), part(G.cyl(.16, .16, .16, 10), 0xcfd6e6, [0, .38, z], [0, 0, 1.57])]), part(G.box(.42, .2, 1), 0xef3f3a, [0, .5, 0]), part(G.box(.5, .75, .14), 0xef3f3a, [0, .9, .62], [-.2, 0, 0]), part(G.cyl(.05, .05, .9, 6), 0x2a2f45, [0, 1.32, .6], [0, 0, 1.57]), part(G.box(.44, .16, .6), 0x2a2f45, [0, .7, -.25]), part(G.box(.8, .7, .66), 0xffc93c, [0, 1.08, -.82]), part(G.box(.84, .08, .7), 0xe09a2a, [0, 1.44, -.82]), part(G.box(.4, .3, .04), 0xef3f3a, [0, 1.08, -1.16])], L: [part(G.sph(.15), 0xfff2b0, [0, 1.05, .74])] },
  jar: { y: 0, B: [part(G.sph(.8, 16, 12), 0x4a3a5e, [0, .8, 0], [0, 0, 0], [1, .95, 1]), part(G.cyl(.5, .62, .3, 14), 0x4a3a5e, [0, 1.5, 0]), part(G.tor(.52, .09), 0x6a5684, [0, 1.64, 0], [1.57, 0, 0]), part(G.cyl(.5, .4, .2, 14), 0x3a2c4c, [0, .1, 0]), part(G.box(.5, .62, .06), 0xf4e3bd, [0, .85, .78], [-.1, 0, 0]), part(G.box(.32, .07, .08), 0xc1201a, [0, 1, .8], [-.1, 0, 0]), part(G.box(.07, .4, .08), 0xc1201a, [0, .84, .8], [-.1, 0, 0]), part(G.box(.26, .07, .08), 0xc1201a, [0, .7, .8], [-.1, 0, 0])], L: [part(G.cyl(.44, .44, .04, 14), 0xb45aff, [0, 1.66, 0])] },
  gran: { y: 0, B: [part(G.cone(.72, 1.3, 12), 0x8a4a6a, [0, .65, 0]), part(G.sph(.5), 0xf2dcc0, [0, .95, .02], [0, 0, 0], [1, .8, .9]), part(G.sph(.58, 18, 14), 0xb8d8a8, [0, 1.6, 0], [0, 0, 0], [1.06, .94, 1]), part(G.sph(.56), 0xf4f4f8, [0, 1.75, -.14], [0, 0, 0], [1.08, .86, .95]), part(G.sph(.26), 0xf4f4f8, [0, 2.3, -.1]), part(G.cyl(.04, .04, .9, 6), 0xffd257, [0, 2.28, -.1], [0, 0, 1.4]), part(G.cone(.1, .34, 8), 0xffd257, [0, 2.02, .4], [.5, 0, 0]), part(G.box(.22, .04, .05), 0x3a2030, [-.22, 1.64, .52], [0, 0, -.2]), part(G.box(.22, .04, .05), 0x3a2030, [.22, 1.64, .52], [0, 0, .2]), part(G.sph(.1), 0xff9d9d, [-.38, 1.48, .42], [0, 0, 0], [1, .6, .5]), part(G.sph(.1), 0xff9d9d, [.38, 1.48, .42], [0, 0, 0], [1, .6, .5]), part(G.tor(.13, .025, 3.14), 0x7a3a3a, [0, 1.42, .56], [0, 0, 3.14]), part(G.cyl(.05, .06, 2.3, 7), 0x7a5230, [.85, 1.15, .2]), part(G.cyl(.05, .05, .5, 6), 0x7a5230, [1.02, 2.3, .2], [0, 0, 1.57])], L: [part(G.sph(.26), 0xff9a3c, [1.24, 1.98, .2], [0, 0, 0], [1, 1.2, 1])] },
  fist: { y: 0, B: [part(G.sph(.6), 0x6f9fe0, [0, 0, 0]), part(G.cyl(.62, .62, .25, 10), 0xffd257, [0, .45, 0]), part(G.sph(.7), 0x243a78, [0, .8, 0], [0, 0, 0], [.9, .8, .9])], L: [] }
};
export function enemy(type) {
  const d = E[type], root = new THREE.Group(), sq = new THREE.Group(), mat = charMat({ rim: .35 }), o = { root, sq, mat, y: d.y }; sq.position.y = d.y; root.add(sq);
  sq.add(o.body = node('e' + type, d.B, mat)); if (d.L.length) sq.add(o.glow = node('g' + type, d.L, null, true)); return o;
}

/* ---------- 살림살이 ---------- */
const ring8 = (r, y, c, s = .05) => Array.from({ length: 8 }, (_, i) => part(G.sph(s, 6, 5), c, [Math.cos(i * .785) * r, y, Math.sin(i * .785) * r]));
const TOOL = {
  pan: () => [part(G.cyl(.62, .5, .16, 20), 0x3a3f4c, [0, 0, 0]), part(G.cyl(.54, .54, .02, 20), 0x20242d, [0, .085, 0]), part(G.box(.16, .1, .95), 0xd9483a, [0, .04, 1]), part(G.cyl(.3, .32, .05, 14), 0xffffff, [0, .11, 0]), part(G.sph(.13), 0xffc02e, [0, .15, 0], [0, 0, 0], [1, .6, 1])],
  cooker: () => [part(G.cyl(.62, .56, .7, 18), 0xf2efe8, [0, 0, 0]), part(G.sph(.62, 18, 12), 0xd9483a, [0, .34, 0], [0, 0, 0], [1, .55, 1]), part(G.cyl(.12, .14, .18, 10), 0x2c3240, [0, .74, 0]), part(G.box(.42, .28, .1), 0x2c3240, [0, -.02, .57]), part(G.box(.3, .14, .12), 0x7dffb0, [0, .02, .58]), part(G.box(.14, .12, .2), 0x2c3240, [-.68, .2, 0]), part(G.box(.14, .12, .2), 0x2c3240, [.68, .2, 0])],
  fridge: () => [part(G.box(1.05, 1.95, .95), 0x8fd3dc, [0, .3, 0]), part(G.box(1.07, .05, .97), 0x5aa3b0, [0, .72, 0]), part(G.box(.08, .4, .1), 0xf5f5f5, [-.38, 1, .52]), part(G.box(.08, .7, .1), 0xf5f5f5, [-.38, .2, .52]), part(G.sph(.09), 0xff7a9a, [.2, 1, .5], [0, 0, 0], [1, 1, .4]), part(G.sph(.09), 0xffd257, [.34, .84, .5], [0, 0, 0], [1, 1, .4])],
  fan: () => [part(G.cyl(.45, .5, .12, 16), 0x4a7fd0, [0, -.55, 0]), part(G.cyl(.07, .09, .7, 8), 0xf2efe8, [0, -.2, 0]), part(G.tor(.6, .05), 0xf2efe8, [0, .45, .1]), part(G.tor(.38, .025), 0xf2efe8, [0, .45, .16]), part(G.sph(.17), 0x4a7fd0, [0, .45, .05]), ...[0, 1, 2, 3].map(i => part(G.sph(.24), 0x6fb0f0, [Math.cos(i * 1.57) * .29, .45 + Math.sin(i * 1.57) * .29, .08], [0, .4, i * 1.57], [1, .62, .15]))],
  vacuum: () => [part(G.sph(.55, 16, 12), 0x9a5fd0, [0, 0, -.15], [0, 0, 0], [1, .8, 1.25]), part(G.cyl(.24, .24, .14, 12), 0x2c3240, [-.52, -.24, -.3], [0, 0, 1.57]), part(G.cyl(.24, .24, .14, 12), 0x2c3240, [.52, -.24, -.3], [0, 0, 1.57]), part(G.cyl(.09, .09, 1, 8), 0x2c3240, [0, .35, .75], [1.05, 0, 0]), part(G.box(.8, .14, .32), 0xffd257, [0, -.3, 1.2]), part(G.sph(.14), 0x7dffd9, [0, .38, -.3])],
  toaster: () => [part(G.box(1, .66, .62), 0xf0654a, [0, 0, 0]), part(G.box(1.04, .1, .66), 0xd8dde4, [0, -.32, 0]), part(G.box(.8, .05, .1), 0x2a1a1a, [0, .33, -.13]), part(G.box(.8, .05, .1), 0x2a1a1a, [0, .33, .13]), part(G.box(.66, .42, .09), 0xe0a860, [0, .46, -.13]), part(G.box(.66, .42, .09), 0xe0a860, [0, .4, .13]), part(G.box(.12, .1, .14), 0x2c3240, [.56, .1, 0])],
  micro: () => [part(G.box(1.25, .78, .8), 0xe9ebf0, [0, 0, 0]), part(G.box(.8, .56, .06), 0x20242d, [-.16, 0, .4]), part(G.box(.62, .38, .07), 0xffc860, [-.16, 0, .41]), ...[.18, 0, -.18].map(y => part(G.cyl(.06, .06, .05, 8), 0xe2533c, [.46, y, .41], [1.57, 0, 0]))],
  washer: () => [part(G.box(1.15, 1.2, 1.05), 0xf4f6fa, [0, 0, 0]), part(G.tor(.38, .08), 0x9aa6b8, [0, -.06, .53]), part(G.sph(.36), 0x58b4f0, [0, -.06, .46], [0, 0, 0], [1, 1, .4]), part(G.sph(.12), 0xffffff, [.1, .06, .58]), part(G.sph(.08), 0xffffff, [-.12, -.12, .6]), part(G.box(1.1, .2, .04), 0x4a7fd0, [0, .48, .53])]
};
const toolM = charMat({ rim: .35 });
export function tool(k) { const id = 'tool' + k; if (!cacheG.has(id)) cacheG.set(id, bake(TOOL[k]())); const m = new THREE.Mesh(cacheG.get(id), toolM); m.castShadow = true; return m; }
export const toolKeys = Object.keys(TOOL);
