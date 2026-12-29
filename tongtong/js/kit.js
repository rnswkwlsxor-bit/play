// 도형 부품을 하나의 메시로 합치는 도구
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
    if (color === null) return q; const c = new THREE.Color(color), P = q.attributes.position, n = P.count, C = new Float32Array(n * 3), b = q.boundingBox, H = Math.max(.001, b.max.y - b.min.y);
    for (let i = 0; i < n; i++) { const k = flat ? 1 : .7 + .38 * (P.getY(i) - b.min.y) / H; C[i * 3] = c.r * k; C[i * 3 + 1] = c.g * k; C[i * 3 + 2] = c.b * k; }
    q.setAttribute('color', new THREE.BufferAttribute(C, 3)); return q;
  });
  const g = mergeGeometries(out); out.forEach(o => o.dispose()); return g;
}
