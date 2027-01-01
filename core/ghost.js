// 유령: 내 최고 기록으로 달리던 모습을 비치는 그림자로 다시 보여 준다
import * as THREE from 'three';
const mat = new THREE.MeshBasicMaterial({ color: 0xa678ff, transparent: true, opacity: .5, depthWrite: false, fog: false });
export function makeGhost({ G, W, store, build }) {
  let g = null, m = null, mc = -1, rec = [], nx = 0, at = 0, dl = null;
  const key = t => 'ghost.' + t;
  return {
    start(tr, on) { rec = []; nx = 0; at = 0; dl = null; g = on ? store.get(key(tr), null) : null; if (!Array.isArray(g?.d) || g.d.length < 50) g = null; if (m) m.visible = false; if (g && mc !== g.c) { if (m) W.scene.remove(m); const b = build(g.c); b.lod?.(1); m = b.root; mc = g.c; m.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = false; } else if (o.isSprite || o.isPoints) o.visible = false; }); W.scene.add(m); } return !!g; },
    step(t, b) {
      if (!b.fin && t >= nx) { nx += .1; rec.push(Math.round(b.x * 10), Math.round(b.y * 10), Math.round(b.z * 10), Math.round(b.a * 100), b.prog | 0); }
      if (!g) return; const n = g.d.length / 5, f = t / .1, i = f | 0, D = g.d; if (i >= n - 1) { m.visible = false; } else { const k = f - i, p = i * 5, q = p + 5, L = o => (D[p + o] + (D[q + o] - D[p + o]) * k); m.visible = Math.hypot(D[p] / 10 - b.x, D[p + 2] / 10 - b.z) > 4; m.position.set(L(0) / 10, L(1) / 10 + .05, L(2) / 10); m.rotation.set(0, -L(3) / 100 + Math.PI / 2, 0); }
      if (!b.fin) { while (at < n - 1 && D[at * 5 + 4] < b.prog) at++; dl = t - at * .1; }
    },
    get on() { return !!g; }, get delta() { return dl; }, hide() { if (m) m.visible = false; },
    save(tr, c, fin) { if (rec.length > 250 && rec.length < 9000) store.set(key(tr), { c, f: fin, d: rec }); }
  };
}
