// 도깨비마다 다른 생활형 능력. 탄을 먹으면 차고, 가득 차면 다음에 뱉을 때 저절로 나간다.
import { HEROES } from './tale.js'; import { enemy } from './models.js';
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, any = L => L[Math.random() * L.length | 0];
const NAG = ['숙제했니?!', '양치는!', '방 치워라!', '일찍 자라!', '손 씻었니!', '골고루 먹어야지!', '폰 그만 봐!', '겉옷 입어라!'];
export function makeHero(K) {
  const { G, W, fx, S, up, hurt, blast, shake, play, nearEnemy, pow, buzz, pop, item, ARENA, toast } = K, D = f => f * (1 + G.stage * .45) * pow();
  let cl = [], socks = [], waves = [], late = [], bike = null; const mesh = [], live = () => G.en.filter(e => e.hp > 0 && e.born <= 0);
  const sockM = i => { if (!mesh[i]) { mesh[i] = enemy('sock').root; W.scene.add(mesh[i]); } return mesh[i]; };
  const reset = () => { cl = []; socks = []; waves = []; late = []; mesh.forEach(m => m.visible = false); if (bike) bike.visible = false; G.stop = 0; };
  // 탄을 적에게 돌려보낸다
  const back = b => { const e = nearEnemy(b.x, b.z), a = e ? Math.atan2(e.z - b.z, e.x - b.x) : Math.atan2(-b.vz, -b.vx); G.shots.push({ x: b.x, z: b.z, y: .9, vx: Math.cos(a) * 14, vz: Math.sin(a) * 14, sp: 15, d: D(b.p ? 9 : 5), e, t: 1.6, age: 0, r: .36, main: true, sub: true }); b.life = 0; b.big = 0; b.dead = true; };
  const sweep = () => { for (let i = G.bul.length - 1; i >= 0; i--) if (G.bul[i].dead) { G.bul[i] = G.bul[G.bul.length - 1]; G.bul.pop(); } };
  function eat(p, n) { if (!G.st) return; const h = HEROES[p.i], o = p.sk || 0; p.sk = Math.min(1, o + n / h.need); if (o < 1 && p.sk >= 1) { play('star'); pop(p.x, 3.4, p.z, h.a + ' 준비!', '#8dffd9', 26, 1.2); } }
  function spit(p) {
    if (!G.st || !(p.sk >= 1)) return; p.sk = 0; const h = HEROES[p.i]; K.name(h.a); buzz(60);
    if (p.i === 0) { p.rk = 1.25; p.ra = p.face; play('fart'); pop(p.x, 3, p.z, '뿌우우웅!!', '#d8ff7a', 44, 1.2); shake(.6); }
    if (p.i === 1) for (let i = 0; i < 6; i++) late.push({ t: i * .42, f: () => hic(p) });
    if (p.i === 2) { play('throw'); for (let i = 0; i < 3; i++) socks.push({ x: p.x, z: p.z, a: p.face + (i - 1) * .8, t: 4.6, hit: new Map(), i }); pop(p.x, 3, p.z, '석 달 묵은 양말!', '#cfe88a', 32, 1.2); }
    if (p.i === 3) { p.moto = 4; p.drop = .5; play('vroom'); pop(p.x, 3, p.z, '배달이요~!', '#ffd257', 38, 1.2); }
    if (p.i === 4) { const L = [...NAG].sort(() => Math.random() - .5); for (let i = 0; i < 3; i++) late.push({ t: i * .55, f: () => { waves.push({ x: p.x, z: p.z, r: 0, hit: new Set() }); play('nag', i); shake(.35); p.sqv += 5; pop(p.x, 3.1, p.z, L[i], '#ffb3d1', 46, 1.1); } }); }
    if (p.i === 5) { G.stop = 4; play('stop'); W.shock(p.x, p.z, 1.4); W.flash(p.x, p.z, [.5, .9, 1.6], 90); pop(p.x, 3.2, p.z, '일시정지!', '#a8f0ff', 42, 1.4); }
  }
  function hic(p) {
    if (p.down) return; p.sqv += 11; play('hic'); pop(p.x, 3, p.z, '딸꾹!', '#ffd0b8', 34, .7); W.shock(p.x, p.z, .6); const R = 4.8; fx.emit(p.x, .3, p.z, 0, 0, 0, .35, .5, 1.6, .7, .5, S.RING, 0, 0, R); fx.sparks(p.x, .8, p.z, 12, 12, [1.5, .7, .5], .3);
    let n = 0; for (const b of G.bul) if (!b.suck && hyp(b.x - p.x, b.z - p.z) < R && n++ < 24) back(b); sweep(); for (const e of live()) if (hyp(e.x - p.x, e.z - p.z) < R + e.r) { hurt(e, D(16), '#ffd0b8'); if (!e.boss) { const a = Math.atan2(e.z - p.z, e.x - p.x); e.vx += Math.cos(a) * 12; e.vz += Math.sin(a) * 12; } }
  }
  function step(dt) {
    for (let i = late.length - 1; i >= 0; i--) if ((late[i].t -= dt) <= 0) late.splice(i, 1)[0].f();
    if (G.stop > 0 && (G.stop -= dt) <= 0) { G.stop = 0; play('gate'); toast('다시 재생!'); }
    for (const p of G.pl) {
      if (p.rk > 0 && !p.down) { p.rk -= dt; const l = hyp(p.I.x, p.I.z); if (l > .2) { const w = Math.atan2(p.I.z, p.I.x), q = ((w - p.ra + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; p.ra += q * Math.min(1, dt * 7); } else { const e = nearEnemy(p.x, p.z); if (e) { const w = Math.atan2(e.z - p.z, e.x - p.x), q = ((w - p.ra + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; p.ra += q * Math.min(1, dt * 5); } } if (hyp(p.x, p.z) > ARENA - 1) p.ra = Math.atan2(-p.z, -p.x) + rnd(-.5, .5); p.da = p.ra; p.dT = .04; p.inv = Math.max(p.inv, .4); p.gT = (p.gT || 0) - dt; if (p.gT <= 0) { p.gT = .1; cl.push({ x: p.x - Math.cos(p.ra), z: p.z - Math.sin(p.ra), r: rnd(1.5, 2.1), t: 4, l: 4, a: rnd(0, 6) }); if (Math.random() < .4) pop(p.x, 1.6, p.z, any(['뿡', '뿌웅', '뽕', '뿌직']), '#d8ff7a', 24, .7); } for (const e of live()) if (!(e.gh > G.clock) && hyp(e.x - p.x, e.z - p.z) < e.r + 1.1) { e.gh = G.clock + .35; hurt(e, D(30), '#e6ff9a'); shake(.4); play('boom'); blast(p.x, p.z, 1.5, [.9, 1.2, .3]); } }
      if (p.moto > 0) { p.moto -= dt; p.inv = Math.max(p.inv, .3); if (Math.random() < .7) fx.smoke(p.x, .3, p.z, 1, 2, .5, [.6, .58, .62], .6); p.drop -= dt; if (p.drop <= 0) { p.drop = 1.5; if (!(G.cakes > 3)) { item(p.x, p.z); pop(p.x, 2.6, p.z, any(['짜장면이요!', '치킨이요!', '떡 왔어요!']), '#ffd257', 24, .9); } } for (const e of live()) if (!(e.gh > G.clock) && hyp(e.x - p.x, e.z - p.z) < e.r + 1.2) { e.gh = G.clock + .4; hurt(e, D(28), '#ffd257'); shake(.45); play('clang'); fx.sparks(e.x, 1, e.z, 16, 12, [1.6, 1.1, .4], .34); if (!e.boss) { const a = Math.atan2(e.z - p.z, e.x - p.x); e.vx += Math.cos(a) * 20; e.vz += Math.sin(a) * 20; } } }
    }
    for (let i = cl.length - 1; i >= 0; i--) { const c = cl[i]; c.t -= dt; if (c.t <= 0) { cl.splice(i, 1); continue; } for (const e of live()) if (hyp(e.x - c.x, e.z - c.z) < c.r + e.r) { e.slow = Math.max(e.slow, .4); if (!(e.st > G.clock)) { e.st = G.clock + .35; hurt(e, D(6), '#d8ff7a'); if (Math.random() < .25) pop(e.x, 2.6, e.z, any(['윽!', '냄새!', '우웩']), '#d8ff7a', 20, .7); } } for (const b of G.bul) if (!b.suck && !b.p && hyp(b.x - c.x, b.z - c.z) < c.r * .8) { b.life = Math.min(b.life, .01); b.big = 0; } }
    for (let i = socks.length - 1; i >= 0; i--) { const s = socks[i]; s.t -= dt; if (s.t <= 0) { fx.smoke(s.x, .8, s.z, 5, 3, .7, [.55, .7, .3], .8); sockM(s.i).visible = false; socks.splice(i, 1); continue; } let e = null, d = 99; for (const o of live()) { if (s.hit.get(o) > G.clock) continue; const q = hyp(o.x - s.x, o.z - s.z); if (q < d) { d = q; e = o; } } if (e) { const w = Math.atan2(e.z - s.z, e.x - s.x), q = ((w - s.a + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; s.a += q * Math.min(1, dt * 6); } else s.a += dt * 3.4; s.x += Math.cos(s.a) * 11 * dt; s.z += Math.sin(s.a) * 11 * dt; if (hyp(s.x, s.z) > ARENA) s.a = Math.atan2(-s.z, -s.x); if (Math.random() < .4) fx.smoke(s.x, 1, s.z, 1, 1, .5, [.5, .7, .25], .7);
      for (const o of live()) if (!(s.hit.get(o) > G.clock) && hyp(o.x - s.x, o.z - s.z) < o.r + 1) { s.hit.set(o, G.clock + 1.1); hurt(o, D(20), '#cfe88a'); o.frz = o.boss ? .4 : 1.9; play('slap'); shake(.3); pop(o.x, 2.7, o.z, any(['꼬르륵…', '냄새!!', '기절']), '#cfe88a', 24, .9); fx.sparks(o.x, 1.2, o.z, 12, 9, [.9, 1.3, .3], .3); } for (const b of G.bul) if (!b.suck && hyp(b.x - s.x, b.z - s.z) < 1.1) { b.life = Math.min(b.life, .01); b.big = 0; } }
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.r += dt * 17; if (w.r > 13) { waves.splice(i, 1); continue; } let n = 0; for (const b of G.bul) if (!b.suck && Math.abs(hyp(b.x - w.x, b.z - w.z) - w.r) < 1 && n++ < 16) back(b); if (n) sweep(); for (const e of live()) if (!w.hit.has(e) && hyp(e.x - w.x, e.z - w.z) < w.r + e.r) { w.hit.add(e); hurt(e, D(15), '#ffb3d1'); e.frz = Math.max(e.frz || 0, e.boss ? .45 : 1.7); if (Math.random() < .5) pop(e.x, 2.6, e.z, any(['죄송해요…', '네…', '할게요!']), '#ffd9e8', 20, .9); } }
  }
  function draw(dt, t) {
    const N = W.add, L = W.decal, M = W.smk;
    for (const c of cl) { const f = Math.min(1, c.t * 1.5) * Math.min(1, (c.l - c.t) * 5); L.add(c.x, .06, c.z, c.r * 1.15, c.r * 1.15, c.a + t, S.VORTEX, .75, 1.05, .15, .55 * f); M.add(c.x + Math.sin(t + c.a) * .3, .9, c.z, c.r * .95, c.r * .8, 0, S.SMOKE, .62, .8, .2, .55 * f, c.a); }
    for (const s of socks) { const m = sockM(s.i); m.visible = true; m.position.set(s.x, 1.1 + Math.sin(t * 9 + s.i) * .2, s.z); m.rotation.set(0, t * 11 + s.i, .5); m.scale.setScalar(1.05); L.add(s.x, .05, s.z, 1.1, 1.1, 0, S.SOFT, 0, 0, 0, .5); L.add(s.x, .08, s.z, 1.5, 1.5, t * 3, S.VORTEX, .8, 1.1, .2, .5); }
    for (const w of waves) { const f = 1 - w.r / 13; for (const o of [0, .5, 1]) L.add(w.x, .1, w.z, Math.max(.1, w.r - o), Math.max(.1, w.r - o), 0, S.RING, 1.5, .55, 1, f * (1 - o * .35)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + w.r * .1; N.add(w.x + Math.cos(a) * w.r, 1, w.z + Math.sin(a) * w.r, .5, .5, 0, S.STAR, 1.6, .7, 1.1, f); } }
    const p = G.pl.find(p => p.moto > 0); if (p) { if (!bike) { bike = enemy('moto').root; W.scene.add(bike); } bike.visible = true; bike.position.set(p.x, 0, p.z); bike.rotation.y = Math.PI / 2 - (p.spd > 1 ? Math.atan2(p.vz, p.vx) : p.face); bike.scale.setScalar(1.1); p.m.root.position.y += .55; } else if (bike) bike.visible = false;
    if (G.stop > 0) for (const p of G.pl) { L.add(p.x, .1, p.z, 12, 12, -t, S.DASHRING, .4, .9, 1.4, .55); L.add(p.x, .11, p.z, 1.7, 1.7, 0, S.ARC, .5, 1.2, 1.6, 1, G.stop / 4); }
    for (const p of G.pl) if (G.st && p.sk >= 1 && !p.down) { N.add(p.x, 1.1, p.z, 2, 2, t * 2, S.STAR, .4, 1.3, 1, .35 + .2 * Math.sin(t * 9)); if (Math.random() < .3) fx.emit(p.x + rnd(-.7, .7), .3, p.z + rnd(-.7, .7), 0, 3, 0, .6, .3, .4, 1.4, 1, S.STAR); }
  }
  return { eat, spit, step, draw, reset };
}
