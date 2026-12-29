// 빚어 만든 모델(models.bin)을 읽어 쓰는 곳
import * as THREE from 'three';
const MT = [[.16, 0, 0], [.82, 0, 0], [.45, 0, 0], [.18, 1, 0], [.5, .1, 0], [.88, 0, 0], [.05, .3, 0], [.5, 0, 1], [.06, 0, 0], [.25, .85, 0]];
let H, B, base; const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, LT = Array.from({ length: 256 }, (_, i) => Math.round(lin(i) * 65535));
export async function loadModels(url) { const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4 + 4, n))); B = b; base = 8 + n; }
const memo = new Map();
/* slots: 색 자리 A,B,C,D 에 넣을 색 */
export function geo(name, lod = 0, slots, tf) {
  const key = name + lod + (slots || '') + (tf ? tf.join() : ''); if (memo.has(key)) return memo.get(key); const m = H[name][lod], D = new DataView(B, base + m.v, m.n * 16), P = new Float32Array(m.n * 3), N = new Int8Array(m.n * 4), C = new Uint16Array(m.n * 4), M = new Uint8Array(m.n * 4), [ox, oy, oz] = m.o, s = m.s / 65535, sl = (slots || []).map(c => [LT[c >> 16], LT[c >> 8 & 255], LT[c & 255]]);
  for (let i = 0; i < m.n; i++) { const o = i * 16; P[i * 3] = D.getUint16(o, true) * s + ox; P[i * 3 + 1] = D.getUint16(o + 2, true) * s + oy; P[i * 3 + 2] = D.getUint16(o + 4, true) * s + oz; for (let a = 0; a < 3; a++) N[i * 4 + a] = D.getInt8(o + 8 + a); const k = D.getUint8(o + 7), c = k && sl[k - 1] || [LT[D.getUint8(o + 12)], LT[D.getUint8(o + 13)], LT[D.getUint8(o + 14)]]; C.set(c, i * 4); C[i * 4 + 3] = 65535; const q = MT[D.getUint8(o + 11)]; M[i * 4] = q[0] * 255; M[i * 4 + 1] = q[1] * 255; M[i * 4 + 2] = q[2] * 255; M[i * 4 + 3] = D.getUint8(o + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B, base + m.i, m.c), 1)); g.computeBoundingSphere(); memo.set(key, g); return g;
}
/* 한 재질로 도장, 금속, 고무, 불빛을 모두 그린다 */
export function sculptMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0, envMapIntensity: 1, ...o }); m.userData.glow = { value: 1.6 }; m.userData.rim = { value: .35 };
  m.onBeforeCompile = s => { s.uniforms.uGlow = m.userData.glow; s.uniforms.uRim = m.userData.rim; s.vertexShader = 'attribute vec4 aM;varying vec4 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;'); s.fragmentShader = 'varying vec4 vM;uniform float uGlow,uRim;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a=opacity;diffuseColor.rgb*=mix(1.,vM.w,.45);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vM.z*uGlow;').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vM.w;reflectedLight.indirectSpecular*=vM.w*vM.w;float rl=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*rl*uRim*(.5+.5*geometryNormal.y);'); }; return m;
}
export const names = () => Object.keys(H);
