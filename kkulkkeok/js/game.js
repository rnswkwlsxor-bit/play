import { World, S, ARENA, BASE, setArena, SEASONS } from './engine.js';
import { dokkaebi, enemy, goldClub, tool, toolKeys } from './models.js';
import { makeTools, TN } from './tools.js';
import { DIFF, UP, RN, EN, POOL, BOSS } from './data.js';
import { HEROES } from './tale.js';
import { makeAI } from './bosses.js';
import { makeFuse } from './fuse.js';
import { makeHaz } from './hazards.js';
import { makeHero } from './hero.js';
import { makeStory } from './story.js';
import { makeDis } from './disaster.js';
import { portrait } from './art.js';
import { HERO as BK, EV as BE, ENEMY as BN } from './barks.js';
import * as A from './audio.js';
import { round, tune, boss as bossOf, pack } from './endless.js';
const WIDE = 14.2; // 기본 마당 넓이

const $ = i => document.getElementById(i), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('kkulkkeok.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { v === null ? localStorage.removeItem('kkulkkeok.' + k) : localStorage.setItem('kkulkkeok.' + k, JSON.stringify(v)); } catch { } } };
const VW = { near: .84, mid: 1, far: 1.2 }, opt = Object.assign({ m: .6, s: .8, shake: true, q: 'auto', vw: 'mid' }, store.get('opt', {}));
const W = new World($('gl')), fx = W.fx, T = $('txt'), tx = T.getContext('2d');
const KC = { lantern: [1.5, .5, .2], mushroom: [1.4, .35, .6], kite: [.5, .8, 1.5], stone: [1.2, .8, .4], toad: [1, .3, 1.5], drum: [1.5, .4, .25], ice: [.45, 1, 1.6], frost: [.5, .95, 1.6], imugi: [.3, 1.3, 1], moon: [.9, .5, 1.6], jar: [.9, .4, 1.4], ricer: [1.6, .6, .3], bear: [1.4, .9, .5], duck: [1.5, 1.2, .3], mangtae: [.5, 1.2, .8], king: [1.6, .8, .2], mandu: [1.4, 1.2, .9], ottugi: [1.5, .5, .4], bubble: [.5, 1.1, 1.5], ghost: [.8, 1.2, 1.3], spark: [1.6, .6, .1] };
const EAT = [1, .47, .08], PSN = [.85, .2, 1], JADE = [.25, 1.1, .85], GOLD = [1.3, .85, .2], HOT = [1.5, .5, .1];

const G = { state: 'title', D: DIFF.normal, dk: 'normal', stage: 0, wave: 0, loop: 0, up: {}, pl: [], en: [], bul: [], shots: [], items: [], warns: [], fires: [], bolts: [], pops: [], queue: [], score: 0, combo: 0, comboT: 0, ult: 3, rr: 2, t: 0, clock: 0, frz: 0, slow: 1, slowT: 0, stat: { eat: 0, perfect: 0, kill: 0, max: 0 }, tut: null, clearT: 0, late: [], cine: null };
const up = id => G.up[id] || 0, tr = id => G.tr?.[id] || 0, pow = () => 1 + tr('pow') * .1; Object.assign(G, { st: null, tr: null, stop: 0, hits: 0, lamp: null, emb: null });

/* ================= 플레이어 ================= */
const models = [], model = i => { if (!models[i]) { const m = models[i] = dokkaebi(i); m.root.visible = false; W.scene.add(m.root); } return models[i]; }; model(0); model(1);
const NAME = HEROES.map(h => h.n.replace('깨비', '')); let hero = store.get('hero', 0);
const newPlayer = (i, n, c = i) => ({ i: c, ...stats(c), m: model(c), x: n > 1 ? (i ? 1.5 : -1.5) : 0, z: 3, vx: 0, vz: 0, face: -Math.PI / 2, hp: G.D.hp + up('heart') + tr('hp') + stats(c).hpb, belly: 0, res: 0, breath: 1, inh: false, inT: 0, lock: false, dT: 0, dCd: 0, inv: 1, da: 0, sparkT: 0, potT: 0, pot: up('pot') > 0, vamp: 0, down: false, rev: 0, sq: 0, sqv: 0, walk: 0, swing: 0, open: 0, spitQ: [], I: { x: 0, z: 0, eat: false, dash: false, ult: false, thr: false }, tool: null, big: 0, sk: .35, rk: 0, moto: 0 });
const stats = c => { const h = HEROES[c]; return { hpb: h.hp, cb: h.bl, pw: h.pw, spm: h.sp }; }, pwr = p => pow() * p.pw * (p.buff > 0 ? 1.5 : 1);
const maxHp = p => G.D.hp + up('heart') + tr('hp') + (p?.hpb || 0), cap = p => Math.max(6, 10 + up('belly') * 4 + tr('cap') + ((p || G.pl[0])?.cb || 0)), range = () => 3.3 * (1 + up('wide') * .18), alive = () => G.pl.filter(p => !p.down);
function near(x, z) { let b = null, d = 1e9; for (const p of G.pl) { if (p.down) continue; const q = hyp(p.x - x, p.z - z); if (q < d) { d = q; b = p; } } return b || G.pl[0] || { x: 0, z: 0 }; }
function nearEnemy(x, z, r = 99, skip) { let b = null, d = r; for (const e of G.en) { if (e.hp <= 0 || e.born > 0 || e === skip) continue; const q = hyp(e.x - x, e.z - z) - e.r; if (q < d) { d = q; b = e; } } return b; }

function pop(x, y, z, s, c = '#fff', k = 20, life = .8) { if (G.pops.length < 60) G.pops.push({ x: x + rnd(-.25, .25), y, z, s, c, k, t: life, l: life }); }
const shake = v => { W.shake = Math.min(1.25, Math.max(W.shake, v)); }, freeze = t => { G.frz = Math.max(G.frz, t); };
const buzz = n => { try { navigator.vibrate?.(n); } catch { } };
// 폭발: 불덩이 + 불티 + 연기 + 충격파 + 그을음 + 번쩍임
function blast(x, z, R, c = HOT, big = false) {
  fx.emit(x, 1, z, 0, .6, 0, .34 + R * .06, R * .55, ...c, S.BLAST, 0, 0, R * .75); fx.sparks(x, 1, z, 9 + R * 9, 6 + R * 3, c, .3 + R * .05); fx.smoke(x, .7, z, 2 + R * 2, 1 + R, .5 + R * .28, [.2, .15, .2], .9 + R * .12); fx.emit(x, .3, z, 0, 0, 0, .3 + R * .05, R * .3, c[0], c[1], c[2], S.RING, 0, 0, R * 1.15); W.flash(x, z, c, 12 + R * 12); if (R > 1.4) W.scorch(x, z, R * .9); if (big) W.shock(x, z, Math.min(1.6, R * .35));
}
const burst = (x, y, z, n, c, sp = 6) => fx.burst(x, y, z, n, sp, .6, .34, c);

// 말풍선
const any = L => L[Math.random() * L.length | 0]; let saidT = 0; G.says = [];
function say(o, t, life = 1.9) { const i = G.says.findIndex(q => q.o === o); if (i >= 0) G.says.splice(i, 1); if (G.says.length > 4) G.says.shift(); G.says.push({ o, t, l: life, a: 0 }); if (o.m && o.belly !== undefined) A.play('voice', o.i * 3 + 1); }
function bark(p, ev, ch = 1, gap = 3) { if (G.tut || G.clock - saidT < gap || Math.random() > ch) return; const h = BK[HEROES[p.i].k], L = h[ev] ? (BE[ev] ? [...h[ev], ...BE[ev]] : h[ev]) : BE[ev]; if (!L) return; saidT = G.clock; say(p, any(L)); }
let bnT; function banner(e, a, b, c = '') { const n = $('tn'); n.innerHTML = `${e.startsWith('data:') ? `<img src="${e}" alt="">` : `<i>${e}</i>`}<div><b>${a}</b><span>${b}</span></div>`; n.className = ''; void n.offsetWidth; n.className = 'on ' + c; clearTimeout(bnT); bnT = setTimeout(() => n.className = '', 3100); }
function hurtPlayer(p, x, z) {
  if (p.inv > 0 || p.down || G.state !== 'play' || G.tut) { if (G.tut && p.inv <= 0) { p.inv = .8; shake(.3); A.play('hurt'); pop(p.x, 2, p.z, '앗!', '#ff8f8f', 24); } return; }
  if (p.pot) { p.pot = false; p.potT = (14 + (G.D.x || 0) * 2) / (up('pot') || 1); p.inv = .8; burst(p.x, 1, p.z, 20, JADE, 7); pop(p.x, 2.4, p.z, '솥뚜껑이 막았다!', '#7dffd9', 20); A.play('perfect'); return; }
  p.hp -= G.st ? 1 : G.D.hit || 1; G.hits++; G.heat = (G.heat || 0) * .25; p.inv = Math.max(.75, 1.35 - (G.D.x || 0) * .05); bark(p, p.hp <= 2 && G.dk !== 'kid' ? 'low' : 'hurt', .55, 2); G.combo = 0; shake(.8); freeze(.09); A.play('hurt'); burst(p.x, 1, p.z, 22, [1.5, .3, .3], 8); $('hurt').classList.remove('on'); void $('hurt').offsetWidth; $('hurt').classList.add('on');
  const a = Math.atan2(p.z - z, p.x - x); p.vx = Math.cos(a) * 9; p.vz = Math.sin(a) * 9; fx.sparks(p.x, 1, p.z, 20, 11, [1.6, .3, .35], .4); W.flash(p.x, p.z, [1, .2, .25], 40); W.shock(p.x, p.z, .7); buzz(70); p.inh = false; p.lock = true;
  if (p.hp <= 0 && G.dk === 'kid' && (G.st || G.pl.length > 1 && G.rv > 0 || G.rv > 0)) { if (!G.st) G.rv--; p.hp = maxHp(p); p.inv = 4; G.clr = 1; W.shock(p.x, p.z, 1.4); pop(p.x, 2.4, p.z, G.st ? '다시 힘내자!' : `다시 힘내자! 기운 ${G.rv}번 남음`, '#8dffb0', 30, 1.6); A.play('heal'); return; }
  if (p.hp <= 0) { p.hp = 0; p.down = true; p.rev = 0; p.belly = 0; p.spitQ.length = 0; if (!alive().length) lose(); else pop(p.x, 2, p.z, '구해 줘!', '#ffd257', 24, 1.6); }
}
function heal(p, n) { if (p.down) return; const h = Math.min(maxHp(p), p.hp + n); if (h > p.hp) { p.hp = h; pop(p.x, 2.3, p.z, '체력 +' + n, '#8dffb0', 20); A.play('heal'); burst(p.x, 1, p.z, 12, [.4, 1.3, .6], 4); } }

function eat(p, b, perfect) {
  const v = b.p ? 3 : perfect ? 2 : 1, c = cap(p); p.belly = Math.min(c, p.belly + v); G.stat.eat++; G.score += perfect ? 20 : 5; p.sqv += 2.2; bumpCombo(); HR.eat(p, v); FU.eat();
  if (perfect) { G.stat.perfect++; A.play('perfect'); buzz(15); fx.sparks(p.x, 1.2, p.z, 9, 8, JADE, .28); W.flash(p.x, p.z, JADE, 26); pop(p.x, 2.5, p.z, '완벽!', '#7dffd9', 24); fx.emit(p.x, 1, p.z, 0, 0, 0, .3, .4, .3, 1.3, 1, S.RING, 0, 0, 3); } else A.play('eat', p.belly); fx.emit(p.x, 1.2, p.z, 0, .5, 0, .16, .7, 1.4, .7, .2, S.STAR);
  if (up('vamp')) { p.vamp++; if (p.vamp >= (45 + (G.D.x || 0) * 12) / up('vamp')) { p.vamp = 0; heal(p, 1); } }
  if (p.belly >= c && !p.full) { p.full = true; pop(p.x, 2.8, p.z, '만복!', '#ffd257', 30, 1); bark(p, 'full', .4, 5); } if (G.tut) G.tut.eat++;
}
function spit(p) {
  p.inh = false; p.rel = G.clock; for (const b of G.bul) if (b.suck === p) { b.dead = true; eat(p, b, b.pf); } p.res = 0;
  const n = p.belly; if (!n) return; const full = n >= cap(p); p.belly = 0; p.full = false; p.swing = 1; p.sqv -= 6;
  const dmg = 10 * (1 + up('spice') * .25) * pwr(p), fire = (k, dl, sh) => p.spitQ.push({ dl, d: dmg * k, sh });
  const go = (k, off, sh) => { if (full) fire(n * 1.5 * (up('feast') ? 2 : 1) * k, off, { ...sh, mega: true }); else { const c = Math.min(n, 14); for (let i = 0; i < c; i++) fire(n / c * k, off + i * .032, sh); } };
  go(1, 0, {}); if (up('twin')) go(.5, .28, { tw: true });
  { const a = p.face, fxx = p.x + Math.cos(a) * .8, fzz = p.z + Math.sin(a) * .8; fx.sparks(fxx, 1.2, fzz, full ? 34 : 6 + n, full ? 17 : 11, HOT, full ? .5 : .32, a, full ? 1.5 : 1.1, .5); fx.emit(fxx, 1.2, fzz, Math.cos(a) * 3, 0, Math.sin(a) * 3, .16, full ? 2.6 : 1.3, 1.6, .7, .2, S.FLAME); fx.smoke(fxx, 1, fzz, full ? 7 : 2, 3, full ? .8 : .45, [.32, .24, .26], .7); W.flash(fxx, fzz, HOT, full ? 60 : 22); if (full) { W.shock(p.x, p.z, 1); buzz(45); p.vx -= Math.cos(a) * 9; p.vz -= Math.sin(a) * 9; } }
  if (full) { A.play('mega'); shake(.55); pop(p.x, 2.8, p.z, '만복포!!', '#ff9a3c', 34, 1); } else A.play('spit', n); FU.spit(p, n, full); HR.spit(p);
  if (up('zap')) { let x = p.x, z = p.z, sk = null; for (let i = 0; i < 1 + up('zap') * 2; i++) { const e = nearEnemy(x, z, 9, sk); if (!e) break; G.bolts.push({ x0: x, z0: z, x1: e.x, z1: e.z, t: .2 }); hurt(e, (6 + n) * (1 + up('spice') * .15), '#a8e8ff'); x = e.x; z = e.z; sk = e; } }
}
function fireShot(p, q) {
  let best = null, bs = 1e9; for (const e of G.en) { if (e.hp <= 0 || e.born > 0 || e.inv > 0) continue; const d = hyp(e.x - p.x, e.z - p.z) + (e.pend >= e.hp ? 50 : 0); if (d < bs) { bs = d; best = e; } } if (best) best.pend += q.d;
  const a = best ? Math.atan2(best.z - p.z, best.x - p.x) : p.face; if (best) p.aim = a; const s = q.sh.mega ? 0 : rnd(-.75, .75), sp = q.sh.mega ? 15 : 17; const off = q.sh.tw ? 1.1 : 0;
  G.shots.push({ x: p.x + Math.cos(a + 1.57) * off, z: p.z + Math.sin(a + 1.57) * off, y: 1.1, vx: Math.cos(a + s) * sp, vz: Math.sin(a + s) * sp, sp, d: q.d, e: best, t: 2.2, age: 0, r: q.sh.mega ? 1.1 : .42, mega: q.sh.mega, tw: q.sh.tw, main: true });
}
function bumpCombo() { G.combo++; G.comboT = 2.6; if (G.combo > G.stat.max) G.stat.max = G.combo; }

/* ================= 적 ================= */
function spawn(t, x, z, elite) {
  const B = t.boss, d = B ? t : EN[t], ty = B ? t.t : t, m = enemy(ty), k = G.D.ehp * (G.st ? G.st.k : G.D.hk || 1) * (G.pl.length > 1 ? 1.45 : 1);
  const e = { t: ty, x, z, vx: 0, vz: 0, r: d.r * (elite ? 1.35 : 1), m, hp: 0, max: Math.round(B ? d.hp * G.D.ehp * (G.st ? G.st.bk : 1) * (G.pl.length > 1 ? 1.5 : 1) : d.hp * k * (elite ? 3 : 1) * (ty === 'jar' && G.st ? 1 + G.st.c * .7 : 1)), boss: !!B, elite: !!elite, phase: 0, wait: 0, born: B ? 1.6 : .8, bornL: B ? 1.6 : .8, face: Math.PI / 2, sq: 0, flash: 0, pend: 0, slow: 0, inv: 0, orb: 0, seed: rnd(0, 9), n: d.n, pt: d.pt || 3000 };
  e.hp = e.max; if (m.hero) e.sc = HEROES[ty === 'king' ? 14 : 12].sz * 1.95; m.root.visible = false; if (!B && Math.random() < .16 && !G.tut) G.late.push({ t: 1.4, f: () => { if (!e.gone && G.en.includes(e)) say(e, any([...(BN[ty] || []), ...BN.any])); } }); m.root.scale.setScalar((B ? 1.15 : 1) * (elite ? 1.4 : 1)); if (elite) m.mat.color.set(0xffd98a); W.scene.add(m.root);
  if (ty === 'bee') { e.wings = [enemy('wing'), enemy('wing')]; e.wings[1].root.scale.x = -1; e.wings.forEach(w => { w.root.position.set(0, 1.9, -.2); m.sq.add(w.root); }); }
  if (ty === 'imugi') { e.segs = []; e.hist = []; e.mode = 'swim'; e.sv = 1; e.pa = 0; for (let i = 0; i < 11; i++) { const s = enemy('seg'); s.root.visible = false; W.scene.add(s.root); e.segs.push({ m: s, x, z, r: .75 * (1 - i * .05) }); } }
  if (ty === 'frost') { e.fists = [-1, 1].map(s => { const f = enemy('fist'); f.root.position.set(s * 2.1, 1.1, .8); m.sq.add(f.root); return f; }); }
  e.ai = AI(e); G.en.push(e); return e;
}
function shoot(x, z, a, sp, o = {}) { if (G.bul.length > 640) return; sp *= G.D.spd * (G.st?.sf || 1); G.bul.push({ x, z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, p: !!o.p || G.D.px > 0 && !o.big && Math.random() < G.D.px, r: o.r || .34, w: o.w || 0, ac: o.ac || 0, big: o.big || 0, life: o.life || 14, crow: o.crow, age: 0, suck: null }); }
const warn = (x, z, r, t, f) => G.warns.push({ x, z, r, t, l: t, f }), line = (x, z, a, len, w, t) => G.warns.push({ x, z, a, len, w, t, l: t });
// 등불을 지킬 때는 적이 등불도 노린다
const aimAt = (x, z) => G.lamp && G.lamp.hp > 0 && Math.random() < .38 ? G.lamp : near(x, z);
const AI = makeAI({ G, shoot, near: aimAt, warn, line, play: A.play, shake, spawn, burst, blast, bark: (e, L) => say(e, any(L), 2.2) });

function hurt(e, d, c = '#fff') { const p0 = G.pl[0];
  if (e.hp <= 0 || e.born > 0) return; if (e.inv > 0) d *= .15; d = Math.max(1, Math.round(d * rnd(.92, 1.08))); e.hp -= d; if (G.tut) e.hp = e.max; e.flash = 1; pop(e.x, e.boss ? 3.4 : 1.9, e.z, d, c, clamp(15 + d * .16, 16, 40), .65); A.play('hit');
  { const a = p0 ? Math.atan2(e.z - p0.z, e.x - p0.x) : rnd(0, 6.28); fx.sparks(e.x, 1.1, e.z, d > 40 ? 8 : 2, 9, KC[e.t] || HOT, .26, a, 1.6, .8); }
  if (e.boss && e.hp > 0) { const ph = e.hp / e.max < .34 ? 2 : e.hp / e.max < .67 ? 1 : 0; if (ph > e.phase) { e.phase = ph; e.inv = 1.1; clearBullets(); shake(.9); freeze(.12); W.shock(e.x, e.z, 1.4); W.flash(e.x, e.z, KC[e.t] || HOT, 70); fx.sparks(e.x, 1.4, e.z, 40, 15, KC[e.t] || HOT, .45); A.play('gong'); toast(ph === 2 ? `${e.n}, 단단히 화났다!` : `${e.n}의 기세가 바뀐다`); e.ai = AI(e); e.wait = 0; e.stop = false; e.dash = null; e.spin = 0; if (e.mode) e.mode = 'swim'; dropCake(e.x, e.z); } }
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  G.stat.kill++; if (G.pl[0] && !e.boss) bark(alive()[0] || G.pl[0], G.combo > 40 ? 'streak' : 'kill', .09, 7); G.score += Math.round(e.pt * (e.elite ? 3 : 1) * (1 + Math.min(300, G.combo) / 50) * heatX() * (G.st ? 1 : 1 + G.rd * .2)); blast(e.x, e.z, e.boss ? 5.5 : e.elite ? 3 : 1.7, KC[e.t] || HOT, e.boss || e.elite); burst(e.x, 1, e.z, e.boss ? 50 : 9, GOLD, e.boss ? 13 : 6); if (e.boss) { G.cine = { t: 1.5, x: e.x, z: e.z, z0: .72 }; for (let i = 0; i < 6; i++) G.late.push({ t: .12 + i * .13, f: () => blast(e.x + rnd(-2.4, 2.4), e.z + rnd(-2, 2), rnd(1.8, 3), i % 2 ? GOLD : HOT, i % 2 === 0) }); } A.play(e.boss ? 'slam' : 'kill');
  coins(e.x, e.z, e.boss ? 40 : e.elite ? 12 : 4); if (e.elite || Math.random() < .035) dropCake(e.x, e.z); remove(e);
  if (e.boss) { G.slow = .25; G.slowT = 1.3; shake(1.25); freeze(.18); clearBullets(); for (const o of [...G.en]) if (o !== e) { o.hp = 0; burst(o.x, 1, o.z, 14, HOT); remove(o); } G.queue.length = 0; } else { shake(.22); if (e.elite) freeze(.06); }
}
function remove(e) { W.scene.remove(e.m.root); e.segs?.forEach(s => W.scene.remove(s.m.root)); const i = G.en.indexOf(e); if (i >= 0) G.en.splice(i, 1); e.gone = true; e.m.mat.dispose(); }
function coins(x, z, n) { for (let i = 0; i < n && G.items.length < 160; i++) { const a = rnd(0, 6.28), v = rnd(2, 6); G.items.push({ k: 'coin', x, y: 1, z, vx: Math.cos(a) * v, vy: rnd(4, 8), vz: Math.sin(a) * v, t: 0 }); } }
function dropCake(x, z) { G.items.push({ k: 'cake', x: clamp(x, -9, 9), y: 1, z: clamp(z, -9, 9), vx: 0, vy: 6, vz: 1, t: 0 }); }
function clearBullets() { for (const b of G.bul) { if (Math.random() < .5) coins(b.x, b.z, 1); fx.emit(b.x, .8, b.z, 0, 1, 0, .4, .5, 1.3, .9, .4, S.STAR); } G.bul.length = 0; G.warns.length = 0; }

/* ================= 필살기 ================= */
const ULT = { yul: ['형님의 꿀밤이다!'], ha: ['딸꾹! 뚝딱!'], sock: ['빨래 끝!'], moto: ['초특급 배달!'], nag: ['당장 정리해!'], remo: ['전원 끄기!'], danbi: ['최종 실험!'], juwon: ['공룡 대폭발!'], umb: ['폭우 주의보!'], puff: ['이불 킥!'], momg: ['엄마가 셋 센다!'], dadg: ['아빠 진짜 화났다!'], mangtae: ['효도하거라!'], halmi: ['한 상 받아라!'], king: ['짐의 분노다!'], nori: ['대청소다!'] }; let rain = [];
const club = goldClub(); club.visible = false; W.scene.add(club); let ultA = null;
function ultimate(p) {
  if (G.ult <= 0 || ultA || p.down) return; G.ult--; const e = G.en.filter(e => e.boss)[0] || nearEnemy(p.x, p.z) || { x: p.x, z: p.z - 3 }; ultA = { t: 0, x: e.x, z: e.z, hit: false }; G.pl.forEach(q => q.inv = Math.max(q.inv, 2.6)); A.play('ult'); { const c = $('cut'); $('cutI').src = portrait(W, HEROES[p.i].k); $('cutT').textContent = any(ULT[HEROES[p.i].k] || ['금 나와라 뚝딱!']); c.className = ''; void c.offsetWidth; c.className = 'on'; } const u = $('ultTxt'); u.classList.remove('on'); void u.offsetWidth; u.classList.add('on');
}
function updUlt(dt) {
  for (let i = rain.length - 1; i >= 0; i--) { const o = rain[i]; o.t -= dt; if (o.t < .45) { o.m.visible = true; o.m.position.set(o.x, 1 + o.t * 34, o.z); o.m.rotation.set(o.t * 14, o.s, o.t * 9); o.m.scale.setScalar(1.75); } if (o.t <= 0) { W.scene.remove(o.m); rain.splice(i, 1); blast(o.x, o.z, 2.7, i % 2 ? GOLD : HOT, true); A.play(i % 2 ? 'clang' : 'boom'); shake(.5); for (const e of [...G.en]) if (e.born <= 0 && hyp(e.x - o.x, e.z - o.z) < 2.6 + e.r) hurt(e, 22 * (1 + G.stage * .4), '#ffd257'); } }
  if (!ultA) return; const u = ultA; u.t += dt; club.visible = true; G.slow = u.t < .75 ? .12 : 1; if (u.t < .75) G.slowT = .1; const k = u.t;
  if (k < .75) { const f = k / .75; club.position.set(u.x + 5.5, 9 - Math.sin(f * 3.14) * 1.5 + f * 3, u.z + 3); club.rotation.set(.2, k * 5, -.4 - f * .35); club.scale.setScalar(Math.min(1, f * 2.2)); for (let i = 0; i < 3; i++) fx.emit(u.x + 5 + rnd(-3, 3), rnd(6, 14), u.z + rnd(-1, 5), 0, 1, 0, .4, .35, 1.4, 1, .3, S.STAR); }
  else if (k < .9) { const f = (k - .75) / .15; club.position.set(u.x + 5.5 - 1 * f, 12 - 11.2 * f * f, u.z + 3 - 2.4 * f); club.rotation.set(.1, 3.7, -.75 + 1.95 * f * f); }
  else {
    if (!u.hit) {
      u.hit = true; A.play('slam'); shake(1.25); freeze(.14); const fl = $('flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); clearBullets(); const d = 150 * (1 + up('gold') * .6) * (1 + up('spice') * .12);
      for (const e of [...G.en]) if (e.born <= 0) hurt(e, d + (e.boss ? e.max * .07 : 0), '#ffd257'); blast(u.x, u.z, 7, GOLD, true); W.flash(u.x, u.z, GOLD, 130); buzz(120); fx.sparks(u.x, .6, u.z, 70, 24, GOLD, .55); burst(u.x, .5, u.z, 40, GOLD, 17); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = rnd(2.5, 7); G.late.push({ t: .05 + i * .035, f: () => { const X = u.x + Math.cos(a) * q, Z = u.z + Math.sin(a) * q; fx.emit(X, 4, Z, 0, 0, 0, .55, rnd(.5, 1), 1.5, 1, .3, S.PILLAR); fx.sparks(X, .3, Z, 5, 9, GOLD, .3); } }); } for (let i = 0; i < 3; i++) fx.emit(u.x, .3 + i * .4, u.z, 0, 0, 0, .55 + i * .12, 1, 1.5, 1.1, .4, S.RING, 0, 0, 13 + i * 6); coins(u.x, u.z, 26); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rnd(-.2, .2), q = rnd(2.5, 9), e = G.en[i % Math.max(1, G.en.length)], m = tool(toolKeys[Math.random() * toolKeys.length | 0]); m.visible = false; W.scene.add(m); rain.push({ m, x: i % 2 && e ? e.x + rnd(-1, 1) : Math.cos(a) * q, z: i % 2 && e ? e.z + rnd(-1, 1) : Math.sin(a) * q, t: .45 + i * .09, s: rnd(0, 6) }); }
    } const f = clamp((k - 1.35) / .35, 0, 1); club.scale.setScalar(1 - f); if (k > 1.7) { club.visible = false; ultA = null; }
  }
}

const TL = makeTools({ G, W, fx, S, say, heal, stink: (x, z) => HR.stink(x, z), picked: (p, k) => { banner(portrait(W, 'tool:' + k, 160), TN[k][0], TN[k][1] + (G.dk === 'easy' || G.dk === 'kid' || ONE() ? '. 저절로 던져요!' : document.body.classList.contains('touch') ? '. 던지기 단추!' : `. ${p.i && G.pl.length > 1 && p === G.pl[1] ? 'M' : 'F'} 키로 던지기!`), 'good'); bark(p, 'tool', .3, 6); }, up, hurt, blast, coins, pop, shake, buzz, play: A.play, nearEnemy, burst, toast: s => toast(ONE() ? '물건이 떨어진다! 다가가면 줍고, 저절로 던져요' : s), touch: () => document.body.classList.contains('touch'), seen: { get: () => store.get('tool', false), set: () => store.set('tool', true) } });
const FU = makeFuse({ G, W, fx, S, up, hurt, blast, coins, shake, play: A.play, nearEnemy, buzz, pow, mini: () => { const m = dokkaebi(Math.random() * 2 | 0); m.root.visible = false; W.scene.add(m.root); return m; } });
const HR = makeHero({ G, W, fx, S, up, hurt, blast, shake, play: A.play, nearEnemy, pow, buzz, pop, heal, coins, toast: s => toast(s), item: (x, z) => dropCake(x, z), name: s => { $('skT').textContent = s; const n = $('skT'); n.className = ''; void n.offsetWidth; n.className = 'on'; } });
const HZ = makeHaz({ G, W, fx, S, banner, mv: p => HEROES[p.i].mv, up, hurt, hurtPlayer, blast, shake, play: A.play, pop, shoot, near, line, ember: e => ST.ember(e), lampOut: () => lose('lamp') });
const DS = makeDis({ G, W, fx, S, hurt, hurtPlayer, blast, shake, play: A.play, shoot, near, banner, say });
/* 기세: 안 맞고 오래 버틸수록 적이 빨라지고 점수도 많이 받는다. 맞으면 확 식는다. 휴대폰은 조금 높은 데서 시작한다 */
const HM = { kid: 0, easy: .55, normal: 1, hot: 1.25 }, HF = { kid: 0, easy: .12, normal: .34, hot: .4 };
function heatUp(dt) {
  if (G.tut || G.state !== 'play') return; G.heat = Math.min(1, (G.heat || 0) + dt / 32); const f = touch() ? HF[G.dk] + (ONE() ? .14 : 0) : 0, h = G.hv = HM[G.dk] * (f + (1 - f) * G.heat);
  if (G.D !== G.Dh) G.D0 = G.D; else if ((G.hT = (G.hT || 0) - dt) > 0) return; G.hT = .5; const d = G.D0; G.Dh = G.D = { ...d, spd: d.spd * (1 + .3 * h), rate: d.rate * (1 - .42 * h), px: (d.px || 0) + (G.dk === 'kid' ? 0 : .07 * h) };
}
const heatX = () => 1 + Math.round((G.hv || 0) * 10) / 10;
/* ================= 한 걸음 ================= */
function step(dt) {
  heatUp(dt);
  G.t += dt; G.clock += dt; if (G.dk === 'kid' && G.clock % (10 + (G.ez ? G.D.x : 0)) < dt) for (const p of G.pl) heal(p, 1); if (G.comboT > 0 && (G.comboT -= dt) <= 0) G.combo = 0;
  for (const p of G.pl) p.shk = p.slip = false; HR.step(dt); if ((G.st || G.ez) && G.stop <= 0) { HZ.step(dt); DS.step(dt); } if ((G.idT = (G.idT ?? 9) - dt) <= 0) { G.idT = rnd(9, 15); const p = alive()[0]; if (p) bark(p, 'idle', 1, 5); }
  for (const p of G.pl) updPlayer(p, dt);
  if (G.stop <= 0) for (const e of [...G.en]) if (!e.gone) updEnemy(e, dt);
  TL.step(dt); updBullets(dt); if (G.clr) { G.clr = 0; G.bul.length = 0; } updShots(dt); FU.step(dt); updMisc(dt); if (G.state === 'play') flow(dt);
}
function updPlayer(p, dt) {
  const I = p.I; p.inv -= dt; p.dCd -= dt; p.swing = Math.max(0, p.swing - dt * 4);
  if (p.down) { const f = G.pl.find(q => q !== p && !q.down && hyp(q.x - p.x, q.z - p.z) < 1.9); p.rev = f ? p.rev + dt / 1.8 : Math.max(0, p.rev - dt); if (p.rev >= 1) { p.down = false; p.hp = 2; p.inv = 2; A.play('heal'); pop(p.x, 2.4, p.z, '살았다!', '#8dffb0', 26); burst(p.x, 1, p.z, 30, JADE, 7); } I.dash = I.ult = false; return; }
  if (I.ult) { I.ult = false; ultimate(p); }
  let l = hyp(I.x, I.z), ix = I.x, iz = I.z; if (l > 1) { ix /= l; iz /= l; l = 1; }
  if (I.dash) { I.dash = false; if (p.dCd <= 0) { const a = l > .15 ? Math.atan2(iz, ix) : p.face; p.da = a; p.dT = .19; p.dCd = 1.15 * (1 - up('dash') * .25 + .0); p.inv = Math.max(p.inv, .34); A.play('dash'); p.sqv += 5; fx.smoke(p.x, .3, p.z, 5, 3, .5, [.55, .5, .55], .6); fx.sparks(p.x, .5, p.z, 6, 7, p.i ? [1.3, .5, .4] : [.4, 1, 1.3], .26, a + Math.PI, 1.2, .4); if (G.tut) G.tut.dash++; for (let i = 0; i < 8; i++) fx.emit(p.x, .3, p.z, -Math.cos(a) * rnd(1, 4) + rnd(-1, 1), rnd(0, 2), -Math.sin(a) * rnd(1, 4) + rnd(-1, 1), .4, .5, .8, .8, .9, S.SOFT); } }
  if (p.lock && !I.eat) p.lock = false;
  if (p.cgh > 0) p.cgh -= dt; // 연타하면 사레가 들려 잠깐 못 삼킨다 (아이용, 연습은 빼고)
  if (I.eat && !p.lock && !(p.cgh > 0) && p.breath > .05) { if (!p.inh) { const re = G.clock - (p.rel ?? -9), soft = G.dk === 'kid' || G.tut; p.inh = true; p.inT = 0; p.pfk = re > .38 || soft; if (!soft) { p.breath -= .09; if (!ONE()) p.spam = re < .3 ? (p.spam || 0) + 1 : Math.max(0, (p.spam || 0) - 2); if (p.spam >= (G.dk === 'easy' ? 6 : 4)) { p.spam = 0; p.cgh = 1.1; p.inh = false; p.rel = G.clock; p.belly = p.belly >> 1; p.full = false; p.sqv += 8; for (const b of G.bul) if (b.suck === p) b.suck = null; A.play('cough'); shake(.25); pop(p.x, 2.9, p.z, '켁켁! 사레!', '#ff9d8a', 34, 1.1); saidT = -9; bark(p, 'cough', 1, 0); fx.smoke(p.x, 1.4, p.z, 5, 3, .4, [.9, .8, .75], .6); return; } } A.play('inhale'); } p.inT += dt; p.breath -= dt / (1.35 * (1 + up('lung') * .35)); if (p.breath <= 0) { p.breath = 0; p.lock = true; spit(p); } }
  else { if (p.inh) spit(p); if (G.clock - (p.rel ?? -9) > .22) p.breath = Math.min(1, p.breath + dt / 1.05); }
  if (p.dT > 0 && up('wind')) p.wT = 2; else if (p.wT > 0) { p.wT -= dt; if (Math.random() < .5) fx.emit(p.x, .35, p.z, -p.vx * .2, .6, -p.vz * .2, .35, .45, .6, 1.1, 1.4, S.SOFT); }
  const sp = 7.3 * (1 + up('boots') * .15 + up('wind') * .12 + (p.wT > 0 ? .15 + up('wind') * .1 : 0)) * (p.inh ? .78 : 1) * (1 + tr('spd') * .04) * (p.mud ? .6 : 1) * (p.moto > 0 || p.sw > 0 ? 1.8 : 1) * (p.nap > 0 ? .45 : 1) * p.spm * (p.shk && !(p.buff > 0) ? .72 : 1) * (p.buff > 0 ? 1.15 : 1);
  if (p.dT > 0) { p.dT -= dt; p.vx = Math.cos(p.da) * 21; p.vz = Math.sin(p.da) * 21; fx.emit(p.x, .8, p.z, 0, 0, 0, .3, 1, p.i ? 1 : .2, .6, p.i ? .4 : 1, S.SOFT); if (up('trail')) G.fires.push({ x: p.x, z: p.z, t: 1.6, tick: 0 }); }
  else { const k = Math.min(1, dt * ((G.ice && !(p.buff > 0) && HEROES[p.i].mv !== 'fly') || p.slip ? 3 : 14)); p.vx += (ix * sp - p.vx) * k; p.vz += (iz * sp - p.vz) * k; }
  p.x += p.vx * dt; p.z += p.vz * dt; const q = hyp(p.x, p.z), R = ARENA - .5; if (q > R) { p.x *= R / q; p.z *= R / q; } if (G.tut) G.tut.move += hyp(p.vx, p.vz) * dt;
  const te = nearEnemy(p.x, p.z, 14), ta = l > .15 && !p.inh && p.swing <= 0 ? Math.atan2(iz, ix) : te ? Math.atan2(te.z - p.z, te.x - p.x) : p.face; let df = ((ta - p.face + Math.PI * 3) % TAU) - Math.PI; p.face += df * Math.min(1, dt * 13); p.spd = hyp(p.vx, p.vz);
  p.sparkT -= dt; if (p.sparkT <= 0 && te && !p.inh) { p.sparkT = .55 * .84 ** up('spark'); const a = Math.atan2(te.z - p.z, te.x - p.x); G.shots.push({ x: p.x, z: p.z, y: 1, vx: Math.cos(a) * 16, vz: Math.sin(a) * 16, sp: 16, d: (4 + up('spark') * 2.5) * pwr(p), e: te, t: 1.2, age: 0, r: .22 }); }
  if (up('pot') && !p.pot && (p.potT -= dt) <= 0) p.pot = true;
  for (let i = p.spitQ.length - 1; i >= 0; i--) if ((p.spitQ[i].dl -= dt) <= 0) fireShot(p, p.spitQ.splice(i, 1)[0]);
  const no = up('orbit'); for (let i = 0; i < no; i++) { const a = G.clock * 2.6 + i / no * TAU, x = p.x + Math.cos(a) * 2.3, z = p.z + Math.sin(a) * 2.3; W.add.add(x, .9, z, .55, .55, 0, S.FIRE, .3, 1, 1.4); if (Math.random() < .4) fx.emit(x, .9, z, 0, 1, 0, .35, .4, .2, .7, 1.2); for (const e of G.en) if (e.orb <= 0 && hyp(e.x - x, e.z - z) < e.r + .5) { e.orb = .35; hurt(e, 9 + no * 2, '#8fe8ff'); } }
}
function updEnemy(e, dt) {
  if (e.born > 0) { e.born -= dt; if (e.born <= 0) { fx.emit(e.x, .5, e.z, 0, 0, 0, .35, .5, 1.2, .8, .6, S.RING, 0, 0, 4); if (e.boss) { shake(.8); A.play('gong'); W.shock(e.x, e.z, 1.5); W.flash(e.x, e.z, KC[e.t] || HOT, 80); fx.smoke(e.x, .4, e.z, 14, 7, 1.4, [.4, .32, .38], 1.3); fx.sparks(e.x, .8, e.z, 40, 15, KC[e.t] || HOT, .45); } else { fx.smoke(e.x, .3, e.z, 4, 2.5, .6, [.4, .32, .4], .7); fx.sparks(e.x, .6, e.z, 6, 7, KC[e.t] || HOT, .26); } } return; }
  e.inv -= dt; e.orb -= dt; if (e.frz > 0) { e.frz -= dt; e.slow = Math.max(e.slow, .1); return; } if (e.slow > 0) { e.slow -= dt; dt *= .6; } e.pend = Math.max(0, e.pend - dt * 40); const p = near(e.x, e.z), dx = p.x - e.x, dz = p.z - e.z, d = hyp(dx, dz) || 1;
  if (!G.tut) { e.wait -= dt; let g = 0; while (e.wait <= 0 && g++ < 20 && !e.gone) { const r = e.ai.next(); if (r.done) { e.ai = AI(e); break; } e.wait += r.value || .02; } } else tutAI(e, dt);
  let tx = 0, tz = 0, k = 4; const ta = Math.atan2(dz, dx);
  if (e.t === 'imugi') {
    if (e.mode === 'swim') { e.pa += dt * e.sv * .55; const R = 8.6 + 2.2 * Math.sin(e.pa * 2.3), gx = Math.cos(e.pa) * R, gz = Math.sin(e.pa) * R * .85 - .8; tx = (gx - e.x) * 2.4; tz = (gz - e.z) * 2.4; } else { tx = (e.tx - e.x) * 3; tz = (e.tz - e.z) * 3; } const v = hyp(tx, tz); if (v > 10) { tx *= 10 / v; tz *= 10 / v; }
    e.hist.unshift([e.x, e.z]); if (e.hist.length > 400) e.hist.pop(); let acc = 0, j = 1; for (let i = 0; i < e.segs.length; i++) { const want = (i + 1) * 1.02; while (j < e.hist.length - 1 && acc < want) { acc += hyp(e.hist[j][0] - e.hist[j - 1][0], e.hist[j][1] - e.hist[j - 1][1]); j++; } const h = e.hist[Math.min(j, e.hist.length - 1)], s = e.segs[i]; s.x = h[0]; s.z = h[1]; }
  } else if (e.dash) { const v = e.dash; v.t -= dt; e.x += Math.cos(v.a) * v.v * dt; e.z += Math.sin(v.a) * v.v * dt; if (v.t <= 0) e.dash = null; k = 20; }
  else if (e.boss) { if (!e.stop && e.tx !== undefined) { tx = (e.tx - e.x) * 1.6; tz = (e.tz - e.z) * 1.6; const v = hyp(tx, tz), m = e.ts || 4; if (v > m) { tx *= m / v; tz *= m / v; } } }
  else if (!e.stop) {
    const s = EN[e.t].spd, want = e.t === 'stone' ? 4 : e.t === 'kite' ? 6 : 6.8, f = clamp((d - want) * .6, -1, 1), o = Math.sin(G.clock * .5 + e.seed) > 0 ? 1 : -1; tx = (dx / d * f - dz / d * o * .55) * s; tz = (dz / d * f + dx / d * o * .55) * s; if (e.t === 'mushroom' || e.t === 'toad') { const h = Math.max(0, Math.sin(G.clock * 5 + e.seed)); tx *= h * 2; tz *= h * 2; e.hop = h; }
    for (const q of G.en) if (q !== e) { const a = e.x - q.x, b = e.z - q.z, c = hyp(a, b), m = e.r + q.r + .5; if (c < m && c > .01) { tx += a / c * (m - c) * 5; tz += b / c * (m - c) * 5; } }
  }
  e.vx += (tx - e.vx) * Math.min(1, dt * k); e.vz += (tz - e.vz) * Math.min(1, dt * k); e.x += e.vx * dt; e.z += e.vz * dt; const q = hyp(e.x, e.z), R = ARENA - e.r * .5; if (q > R) { e.x *= R / q; e.z *= R / q; }
  const fa = e.stop && e.face !== undefined ? e.face : e.t === 'imugi' && e.mode === 'swim' ? Math.atan2(e.vz, e.vx) : ta; e.rot = e.rot === undefined ? ta : e.rot + ((((fa - e.rot) + Math.PI * 3) % TAU) - Math.PI) * Math.min(1, dt * 7);
  for (const p of G.pl) { if (p.down) continue; if (hyp(p.x - e.x, p.z - e.z) < e.r + .32) hurtPlayer(p, e.x, e.z); if (e.segs) for (const s of e.segs) if (hyp(p.x - s.x, p.z - s.z) < s.r + .2) { hurtPlayer(p, s.x, s.z); break; } }
}
function updBullets(dt) {
  const B = G.bul, R = range(), iron = up('iron') || G.dk === 'kid'; // 아이용은 보라 탄도 먹을 수 있다
  for (const p of G.pl) { p.res = 0; } for (const b of B) if (b.suck) b.suck.res += b.p ? 3 : b.pf ? 2 : 1;
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i], hold = G.stop > 0 && !b.suck; if (!hold) b.age += dt;
    if (b.suck) { const p = b.suck; if (p.down || !p.inh) b.suck = null; else { const dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz) || .01, v = 13 + b.age; b.x += dx / d * Math.min(d, v * dt); b.z += dz / d * Math.min(d, v * dt); if (d > .9) { const w = 7.5 * Math.min(1, d / 2.4) * dt; b.x += -dz / d * w; b.z += dx / d * w; } b.s = clamp(d / 1.6, .35, 1); if (d < .75) { b.dead = true; eat(p, b, b.pf); } } }
    else {
      if (hold) ; else { if (b.w) { const s = Math.sin(b.w * dt), o = Math.cos(b.w * dt), x = b.vx; b.vx = x * o - b.vz * s; b.vz = x * s + b.vz * o; } if (b.ac) { b.vx *= 1 + b.ac * dt; b.vz *= 1 + b.ac * dt; }
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt; if (b.life <= 0) { b.dead = true; if (b.big) { for (let k = 0; k < b.big; k++) shoot(b.x, b.z, k / b.big * TAU, 4.3); burst(b.x, .8, b.z, 14, [.7, .9, 1.4]); A.play('boom'); } } if (b.x * b.x + b.z * b.z > (ARENA + 2.2) ** 2) b.dead = true; }
      if (!b.dead) for (const p of G.pl) {
        if (p.down) continue; const c = cap(p), d = hyp(p.x - b.x, p.z - b.z), can = !b.p || iron; if (p.big > 0 && d < 1.7) { b.dead = true; b.big = 0; G.score += 5; fx.emit(b.x, 1, b.z, 0, 2, 0, .25, .5, 1.4, 1, .4, S.STAR); break; }
        if (p.inh && can && d < R + b.r && p.belly + p.res < c) { b.suck = p; b.pf = !b.p && p.pfk && p.inT < .17 + up('keen') * .1 && d < 2.3 + up('keen') * .5; p.res += b.p ? 3 : b.pf ? 2 : 1; b.age = 0; break; }
        if (!hold && d < b.r * .62 + .3) { if (p.dT > 0 && up('gulpdash') && can && p.belly < c) { b.dead = true; eat(p, b, false); break; } if (p.inv <= 0) { b.dead = true; hurtPlayer(p, b.x - b.vx, b.z - b.vz); if (G.tut) G.tut.hit = 1; break; } }
      }
    }
    if (b.dead) { B[i] = B[B.length - 1]; B.pop(); }
  }
}
function updShots(dt) {
  const A_ = G.shots;
  for (let i = A_.length - 1; i >= 0; i--) {
    const s = A_[i]; s.t -= dt; s.age += dt; if (!s.e || s.e.gone || s.e.hp <= 0) s.e = nearEnemy(s.x, s.z);
    if (s.e) { const dx = s.e.x - s.x, dz = s.e.z - s.z, d = hyp(dx, dz) || 1, k = Math.min(1, dt * (5 + s.age * 16)); s.vx += (dx / d * s.sp - s.vx) * k; s.vz += (dz / d * s.sp - s.vz) * k; } s.x += s.vx * dt; s.z += s.vz * dt; let dead = s.t <= 0;
    if (s.main && Math.random() < .8) { fx.emit(s.x + rnd(-.15, .15), s.y, s.z + rnd(-.15, .15), 0, .6, 0, .34, s.mega ? 1.5 : .5, s.tw ? .5 : 1.3, .42, s.tw ? 1.2 : .1); if (s.mega || Math.random() < .3) fx.sparks(s.x, s.y, s.z, 1, 5, s.tw ? [.6, .5, 1.4] : HOT, .22); if (s.mega && Math.random() < .5) fx.smoke(s.x, s.y, s.z, 1, .6, .7, [.25, .18, .2], .8); }
    for (const e of G.en) if (e.born <= 0 && e.hp > 0 && hyp(e.x - s.x, e.z - s.z) < e.r + s.r) {
      dead = true; e.pend = Math.max(0, e.pend - s.d); hurt(e, s.d, s.mega ? '#ffb03c' : s.main ? '#ffe2a0' : '#cfd6ff');
      if (s.main) { bumpCombo(); G.score += 10 + Math.min(300, G.combo); if (G.tut) G.tut.shot++; if (up('frost')) e.slow = 1.2 * up('frost'); const R = s.mega ? 3.4 : up('blast') ? 1.3 + up('blast') * .5 : 0; if (R) { fx.emit(s.x, .8, s.z, 0, 0, 0, .3, .6, 1.5, .7, .2, S.RING, 0, 0, R * 1.05); for (const o of [...G.en]) if (o !== e && hyp(o.x - s.x, o.z - s.z) < R + o.r) hurt(o, s.d * (s.mega ? .7 : .22 + up('blast') * .12), '#ffb878'); } if (s.mega) { blast(s.x, s.z, 3.6, HOT, true); buzz(40); shake(.7); freeze(.04); A.play('boom'); } if (up('split') && !s.sub) for (let k = 0; k < 2; k++) { const a = rnd(0, 6.28); A_.push({ x: s.x, z: s.z, y: 1, vx: Math.cos(a) * 11, vz: Math.sin(a) * 11, sp: 14, d: Math.max(2, s.d * .16 * up('split')), e: nearEnemy(s.x, s.z, 9, e) || e, t: 1, age: -.12, r: .3, main: true, sub: true }); } } if (s.main && !s.mega) { const c = s.tw ? [.7, .4, 1.5] : HOT; fx.emit(s.x, 1, s.z, 0, 0, 0, .2, .55, ...c, S.BLAST, 0, 0, .5); fx.sparks(s.x, 1, s.z, 4, 8, c, .24, Math.atan2(s.vz, s.vx), 2.2, .9); if (up('blast')) W.flash(s.x, s.z, c, 16); } break;
    }
    if (dead) { A_[i] = A_[A_.length - 1]; A_.pop(); }
  }
}
function updMisc(dt) {
  if (G.stop <= 0) for (let i = G.warns.length - 1; i >= 0; i--) { const w = G.warns[i]; if (!w) continue; w.t -= dt; if (w.t <= 0) { G.warns.splice(i, 1); if (w.f) { for (const p of G.pl) if (!p.down && hyp(p.x - w.x, p.z - w.z) < w.r) hurtPlayer(p, w.x, w.z); w.f(); } } }
  for (let i = G.fires.length - 1; i >= 0; i--) { const f = G.fires[i]; if (!f) continue; f.t -= dt; f.tick -= dt; if (Math.random() < .35) fx.emit(f.x + rnd(-.3, .3), .2, f.z + rnd(-.3, .3), 0, 2, 0, .4, .55, 1.3, .45, .1); if (f.tick <= 0) { f.tick = .3; for (const e of G.en) if (hyp(e.x - f.x, e.z - f.z) < e.r + .7) hurt(e, f.d || 5 * up('trail'), '#ffb878'); } if (f.t <= 0) G.fires.splice(i, 1); }
  for (let i = G.late.length - 1; i >= 0; i--) if (G.late[i] && (G.late[i].t -= dt) <= 0) G.late.splice(i, 1)[0].f(); if (G.cine && (G.cine.t -= dt) <= 0) G.cine = null;
  for (let i = G.bolts.length - 1; i >= 0; i--) if ((G.bolts[i].t -= dt) <= 0) G.bolts.splice(i, 1);
  for (let i = G.items.length - 1; i >= 0; i--) {
    const o = G.items[i]; o.t += dt; const p = near(o.x, o.z), dx = p.x - o.x, dz = p.z - o.z, d = hyp(dx, dz) || 1, pull = o.k === 'coin' ? o.t > .45 : d < 2.6 || G.clearT > 0;
    if (pull && !p.down) { const v = (o.k === 'coin' ? 9 : 6) + o.t * 9; o.x += dx / d * Math.min(d, v * dt); o.z += dz / d * Math.min(d, v * dt); o.y += (1 - o.y) * dt * 8; } else { o.vy -= 20 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < .4) { o.y = .4; o.vy *= -.45; o.vx *= .6; o.vz *= .6; } }
    if (d < .8 && o.t > .3 && !p.down) { if (o.k === 'coin') { G.score += 10; A.play('coin'); } else heal(p, 1), G.score += 100; G.items.splice(i, 1); }
  }
}

/* ================= 진행 ================= */
const PAN_ = () => G.rd * 4 + G.wave + 1; // 몇 판째인지
function setRound() { const z = G.ez = round(G.rd); G.D = tune(G.dk, G.rd); G.stage = Math.min(4, G.rd); G.loop = Math.max(0, G.rd - 4) * .3; G.pool = z.pool; HZ.clear(); W.season(z.m); HZ.set(z); [...z.pool, z.b, 'meteor', 'hail'].forEach(k => enemy(k)); }
function buildWave() {
  const w = G.wave, q = G.queue = []; G.boss = null; G.clearT = 0; DS.set({ ...G.ez, t: w === 3 ? 'boss' : 'kill' });
  if (w === 3) { q.push({ dl: .6, L: [[bossOf(G.rd, G.dk)]] }); return; } q.push(...pack(G.rd, w, G.dk, G.pl.length > 1));
}
function flow(dt) {
  if (G.tut) return tutorial(dt); if (G.st) return ST.flow(G.stop > 0 ? 0 : dt);
  if (G.queue.length) {
    const q = G.queue[0]; q.dl -= dt * (1 + .5 * (G.hv || 0)); if (q.dl <= 0 || (G.en.length <= 1 && q.dl > 1 && !G.en.some(e => e.elite))) {
      G.queue.shift(); for (const [t, el] of q.L) { if (t.boss || typeof t === 'object') { const e = spawn({ ...t, boss: true }, 0, -6); G.boss = e; G.cine = { t: 2, x: 0, z: -6, z0: .66 }; announce(t.n, SEASONS[G.ez.m].name + '의 우두머리'); A.setSong(G.ez.m, true); continue; } let x, z, k = 0; do { const a = rnd(0, 6.28), r = rnd(5, 11); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (k++ < 20 && G.pl.some(p => hyp(p.x - x, p.z - z) < 5)); spawn(t, x, z, el); }
    } return;
  }
  if (!G.en.length && alive().length) { G.clearT += dt; if (G.clearT > (G.wave === 3 ? 2.2 : 1.1)) waveDone(); }
}
function waveDone() {
  TL.clear(); G.bul.length = 0; for (const o of G.items) G.score += o.k === 'coin' ? 10 : 100; G.items.length = 0; G.clearT = 0; for (const p of G.pl) if (p.down) { p.down = false; p.hp = 2; }
  G.score += 300 * PAN_(); const n = PAN_(); if (n % 16 === 0) { window.visit?.hit(`도전${n}판`); if (n === 16) { window.visit?.hit('끝까지깸'); store.set('won', true); } }
  if (G.wave === 3) { for (const p of G.pl) heal(p, 2); G.ult = Math.min(3 + up('gold'), G.ult + 1); }
  // 고르기는 계절마다 두 번(둘째 물결 뒤, 우두머리 뒤)만. 나머지 물결은 흔한 부적을 저절로 받고 바로 이어진다
  if (G.dk !== 'kid' && (G.wave === 1 || G.wave === 3)) return openCards(G.wave === 3); if (G.D.x < (G.dk === 'kid' ? 4 : G.dk === 'easy' ? 3 : 1)) for (const p of G.pl) heal(p, 1); const L = UP.filter(u => !u.r && up(u.id) < u.max), u = L[Math.random() * L.length | 0]; if (u) { grant(u); G.gift = `저절로 받은 부적: ${u.n}`; A.play('perfect'); } nextWave();
}
function nextWave() {
  if (G.wave === 3) { G.wave = 0; G.rd++; wipe(() => { setRound(); place(); begin(); }); } else { G.wave++; begin(); }
}
function begin() { G.state = 'play'; buildWave(); save(); A.setSong(G.ez.m, false); const n = PAN_(), z = SEASONS[G.ez.m]; if (G.wave === 0) { announce(`${n}판 · ${z.name}`, G.rd && G.D.hit > tune(G.dk, G.rd - 1).hit ? '탄이 더 매워졌어요! 맞으면 더 아파요' : G.rd === 4 ? '여기부터 끝없이 어려워져요!' : z.sub); } else if (G.wave < 3) announce(`${n}판`, G.gift || (G.wave === 2 ? '금빛 우두머리 졸개가 섞여 있습니다' : '')); G.gift = ''; hud(true); }
const place = () => { G.pl.forEach((p, i) => { p.x = G.pl.length > 1 ? (i ? 1.5 : -1.5) : 0; p.z = 3; p.vx = p.vz = 0; p.belly = 0; p.full = false; p.inv = 1.5; }); };
function save() { store.set('save', { v: 1, dk: G.dk, duo: G.pl.length > 1, hero: G.pl[0].i, heroes: G.pl.map(p => p.i), rd: G.rd, wave: G.wave, ct: G.ct, rv: G.rv, up: G.up, hp: G.pl.map(p => p.hp), score: G.score, ult: G.ult, rr: G.rr, stat: G.stat, clock: G.clock }); }
function wipeAll() { TL.reset(); FU.reset(); HR.reset(); HZ.clear(); DS.reset(); G.hits = 0; G.heat = 0; G.hv = 0; G.says.length = 0; saidT = 0; $('tn').className = ''; for (const e of [...G.en]) remove(e); for (const k of ['bul', 'shots', 'items', 'warns', 'fires', 'bolts', 'pops', 'queue', 'late']) G[k].length = 0; G.cine = null; ultA = null; club.visible = false; rain.forEach(o => W.scene.remove(o.m)); rain = []; G.boss = null; G.slow = 1; G.slowT = 0; G.frz = 0; }
function start(dk, duo, sv) {
  window.visit?.hit('시작');
  wipeAll(); G.st = null; G.tr = null; G.dk = dk; G.up = { ...sv?.up }; G.auU = 0; G.rd = sv ? sv.rd ?? (sv.stage || 0) + (sv.loop || 0) * 4 : 0; G.D = tune(dk, G.rd); G.stage = Math.min(4, G.rd); G.loop = 0; G.wave = sv?.wave || 0; G.ct = sv?.ct || 0; G.rv = sv?.rv ?? 5; G.score = sv?.score || 0; G.ult = sv?.ult ?? 3; G.rr = sv?.rr ?? 2; G.stat = sv?.stat || { eat: 0, perfect: 0, kill: 0, max: 0 }; G.clock = sv?.clock || 0; G.combo = 0; G.tut = null;
  G.pl = Array.from({ length: duo ? 2 : 1 }, (_, i) => newPlayer(i, duo ? 2 : 1, sv?.heroes ? sv.heroes[i] ?? i : i ? (ST.T.hero === ST.T.h2 ? +(ST.T.hero === 0) : ST.T.h2) : sv?.hero ?? ST.T.hero)); if (sv?.hp) G.pl.forEach((p, i) => p.hp = Math.max(2, sv.hp[i] || 2)); models.forEach(m => m.root.visible = G.pl.some(p => p.m === m)); touchUI();
  wipe(() => { show(null); setArena(WIDE); setRound(); place(); document.body.classList.add('playing'); if (!sv && !store.get('seen', false)) startTut(); else begin(); });
}

// 이야기 모드의 한 판
function enter(st, T) {
  window.visit?.hit('시작'); wipeAll(); G.ez = null; G.st = st; G.tr = T.tr; G.up = T.up; G.dk = dk; G.D = DIFF[dk]; G.auU = 0; G.stage = st.tier; G.wave = 0; G.loop = 0; G.score = 0; G.ult = 2 + up('gold'); G.rr = 1 + tr('rr'); G.stat = { eat: 0, perfect: 0, kill: 0, max: 0 }; G.clock = 0; G.combo = 0; G.tut = null;
  G.pl = Array.from({ length: duo ? 2 : 1 }, (_, i) => newPlayer(i, duo ? 2 : 1, i ? (T.hero === T.h2 ? +(T.hero === 0) : T.h2) : T.hero)); models.forEach(m => m.root.visible = G.pl.some(p => p.m === m)); touchUI();
  wipe(() => { show(null); setArena(Math.max(12.5, st.ar || WIDE)); W.season(st.m); [...st.pool, st.t === 'boss' ? st.b : 'jar', 'meteor', 'hail'].forEach(k => enemy(k)); place(); document.body.classList.add('playing'); if (!store.get('seen', false)) startTut(); else ST.begin(); hud(true); });
}

/* ================= 연습 ================= */
function startTut() { G.state = 'play'; G.tut = { s: 0, move: 0, eat: 0, shot: 0, dash: 0, t: 0, hit: 0 }; A.setSong(0, false); $('skip').hidden = false; tip(); hud(true); }
const touch = () => document.body.classList.contains('touch');
function tip() {
  const t = G.tut, k = touch(), o = ONE(), L = [['움직여 보세요', k ? (o ? '화면 아무 데나 끌면 걷습니다' : '화면 왼쪽을 끌면 걷습니다') : 'WASD 또는 방향키'], [o ? '주황 탄에 다가가면 저절로 삼켜요' : '주황 탄이 오면 꾹 눌러 삼키세요', o ? '무서워하지 말고 앞으로 가 보세요' : k ? '꿀꺽 단추를 누르고 있기' : '스페이스 또는 마우스 왼쪽 누르고 있기'], [o ? '삼킨 탄은 저절로 되쏩니다' : '손을 떼면 삼킨 만큼 뱉습니다', o ? '계속 삼키면 더 세게 날아가요' : '저절로 적을 찾아갑니다. 탄을 삼키고 떼 보세요'], ['보라 가시탄은 못 먹어요. 굴러서 피하세요', o && k ? '화면을 톡 치면 구릅니다' : k ? '구르기 단추' : 'Shift 또는 마우스 오른쪽']][t.s];
  if (L) { $('tipT').textContent = L[0]; $('tipD').textContent = L[1]; $('tip').hidden = false; }
}
function tutAI(e, dt) { const t = G.tut; e.stop = true; e.hp = Math.max(e.hp, 20); t.t -= dt; if (t.t <= 0) { t.t = 1.5; const p = near(e.x, e.z), a = Math.atan2(p.z - e.z, p.x - e.x); if (e.t === 'toad') for (const o of [-.22, 0, .22]) shoot(e.x, e.z, a + o, 3.6, { p: true, r: .42 }); else for (const o of [-.16, 0, .16]) shoot(e.x, e.z, a + o, 4.2); A.play('shoot'); e.sq = 1; } }
function tutorial() {
  const t = G.tut, next = () => { t.s++; A.play('card'); tip(); };
  if (t.s === 0 && t.move > 5) { spawn('lantern', 0, -4); t.t = 1; next(); } else if (t.s === 1 && t.eat >= 3) { t.shot = 0; next(); } else if (t.s === 2 && t.shot >= 3) { for (const e of [...G.en]) { burst(e.x, 1, e.z, 20, HOT); remove(e); } G.bul.length = 0; spawn('toad', 0, -5); t.dash = 0; t.t = 1.2; next(); } else if (t.s === 3 && t.dash >= 2) endTut();
}
function endTut() { store.set('seen', true); wipeAll(); G.tut = null; $('tip').hidden = true; $('skip').hidden = true; G.pl.forEach(p => { p.hp = maxHp(p); p.belly = 0; }); if (G.st) ST.begin(); else { setRound(); begin(); } }

/* ================= 화면 UI ================= */
const PAN = ['title', 'cards', 'pause', 'over', 'opts', 'map', 'msheet', 'scene', 'talk', 'clear', 'dex'];
function show(id) { if (id) { clearTimeout(anT); $('ann').className = ''; } PAN.forEach(k => $(k).hidden = k !== id); const f = id && $(id).querySelector('.go'); f?.focus({ preventScroll: true }); }
function wipe(f) { G.state = 'wipe'; const w = $('wipe'); w.className = 'in'; setTimeout(() => { f(); w.className = 'out'; }, G.fast ? 0 : 480); }
let toT; function toast(s) { $('toast').textContent = s; $('toast').className = 'on'; clearTimeout(toT); toT = setTimeout(() => $('toast').className = '', 1900); }
let anT; function announce(a, b) { $('anA').textContent = a; $('anB').textContent = b || ''; const n = $('ann'); n.className = ''; void n.offsetWidth; n.className = 'on'; clearTimeout(anT); anT = setTimeout(() => n.className = '', 2300); }
let offer = [];
const after = () => G.st ? ST.picked() : nextWave(), fused = u => !u.mix || u.mix.every(m => up(m));
function roll(boss) {
  const L = UP.filter(u => up(u.id) < u.max && !u.mix), F = UP.filter(u => u.mix && up(u.id) < 1 && fused(u)), out = F.length ? [F[Math.random() * F.length | 0]] : [], k = 1 + tr('luck') * .25, need = new Set(UP.filter(u => u.mix && !up(u.id) && u.mix.some(m => up(m))).flatMap(u => u.mix));
  while (out.length < 3 && L.length) { const w = L.map(u => (boss ? [2, 5, 6][u.r] : [6, 3.2, .7][u.r]) * (u.r ? k : 1) * (u.id === 'boots' || u.id === 'wind' ? 1.8 : 1) * (need.has(u.id) && !up(u.id) ? 1.6 : 1)), t = w.reduce((a, b) => a + b); let r = Math.random() * t, i = 0; while ((r -= w[i]) > 0) i++; out.push(L.splice(i, 1)[0]); } return G.st && G.dk === 'kid' ? out.slice(0, 1) : out;
}
function openCards(boss) { G.state = 'cards'; G.cb = boss; offer = roll(boss); if (!offer.length) return after(); A.play(offer[0].r === 3 ? 'fuse' : 'card'); drawCards(); show('cards'); }
const mixHint = u => { if (u.mix) return `<em class="mx ok">${u.mix.map(m => UP.find(q => q.id === m).n).join(' + ')}</em>`; if (up(u.id)) return ''; const f = UP.find(q => q.mix?.includes(u.id) && !up(q.id)); if (!f) return ''; const o = f.mix.find(m => m !== u.id); return `<em class="mx${up(o) ? ' ok' : ''}">${up(o) ? `고르면 합체! ${f.n}` : `+ ${UP.find(q => q.id === o).n} = ${f.n}`}</em>`; };
// 합체까지 얼마나 모았는지 보여 준다
const mixBar = () => { const L = UP.filter(u => u.mix && !up(u.id)).map(u => [u, u.mix.map(m => UP.find(q => q.id === m)), u.mix.filter(m => up(m)).length]).filter(q => q[2]).sort((a, b) => b[2] - a[2]).slice(0, 2); return '<b>짝꿍 부적 두 장을 모으면 합체!</b> ' + (L.length ? L.map(([u, q]) => `<span>${q.map(x => `<i class="${up(x.id) ? 'h' : ''}">${x.e} ${x.n}${up(x.id) ? ' ✓' : ''}</i>`).join(' + ')} = <i class="r">${u.e} ${u.n}</i></span>`).join('') : '카드 아래쪽에 짝꿍이 쓰여 있어요.'); };
function drawCards() {
  $('list').className = 'k' + offer.length; $('list').innerHTML = offer.map((u, i) => `<button class="card r${u.r}" data-i="${i}" style="--i:${i}"><span class="rar">${RN[u.r]}</span><b class="seal">${u.e}</b><strong>${u.n}</strong><span class="ds">${u.d}</span>${mixHint(u)}<span class="lv">${Array.from({ length: u.max }, (_, k) => `<i class="${k < up(u.id) ? 'on' : k === up(u.id) ? 'nx' : ''}"></i>`).join('')}</span></button>`).join('');
  $('rr').textContent = `다시 뽑기 (${G.rr}번 남음)`; $('rr').disabled = G.rr < 1; $('rr').hidden = offer.length < 2; $('cTip').innerHTML = mixBar(); $('ctitle').textContent = offer[0]?.r === 3 ? '합체 부적이 나타났다!' : G.cb ? '우두머리의 부적' : offer.length < 2 ? '부적을 얻었어요!' : '부적을 고르세요';
}
function grant(u) { G.up[u.id] = up(u.id) + 1; if (u.id === 'heart') G.pl.forEach(p => p.hp = Math.min(maxHp(p), p.hp + 2)); if (u.id === 'gold') G.ult++; if (u.id === 'pot') G.pl.forEach(p => p.pot = true); }
const cardFx = u => { for (const p of G.pl) { const c = [[.45, 1.4, .5], [.35, .8, 1.6], GOLD, [1.6, .5, 1.3]][u.r], n = u.r === 3 ? 44 : 16; for (let i = 0; i < n; i++) { const a = i / 16 * TAU; fx.emit(p.x + Math.cos(a) * .9, .2 + i * .05, p.z + Math.sin(a) * .9, -Math.sin(a) * 3, rnd(2, 5), Math.cos(a) * 3, .8, .32, ...c, S.STAR, 0, 1); } fx.emit(p.x, 4, p.z, 0, 0, 0, .7, 1.1, ...c, S.PILLAR); W.flash(p.x, p.z, c, 45); if (u.r > 1) { W.shock(p.x, p.z, 1.5); fx.sparks(p.x, 1, p.z, 50, 17, c, .42); } } };
function pick(i) {
  const u = offer[i]; if (!u || G.state !== 'cards') return; grant(u); A.play(u.r === 3 ? 'fuse' : 'perfect'); const end = () => { $('fuse').className = ''; show(null); cardFx(u); after(); }; if (G.fast) return end(); G.state = 'picked';
  if (u.mix) { const [a, b] = u.mix.map(m => UP.find(q => q.id === m)); $('fuse').innerHTML = `<div class="ray"></div><b class="a">${a.e}</b><b class="b">${b.e}</b><b class="z">${u.e}</b><strong>합체! ${u.n}</strong><span>${u.d}</span>`; show(null); $('fuse').className = 'on'; buzz([40, 60, 160]); setTimeout(end, 2700); }
  else { const C = $('list').children; [...C].forEach((c, k) => c.classList.add(k === i ? 'sel' : 'bye')); buzz(30); setTimeout(end, 620); }
}
function result() {
  const b = store.get('best', {}), bp = store.get('bestP', {}), k = G.dk + (G.pl.length > 1 ? '2' : ''), n = PAN_(), nw = !G.ct && G.score > (b[k] || 0); if (nw) { b[k] = G.score; store.set('best', b); } if (!G.ct && n > (bp[k] || 0)) { bp[k] = n; store.set('bestP', bp); } const m = Math.floor(G.clock / 60), s = String(Math.floor(G.clock % 60)).padStart(2, '0');
  { const q = store.get('save'); if (q) { q.ct = 1; store.set('save', q); } } $('oT').textContent = `${n}판까지 갔어요!`; $('oS').textContent = `${SEASONS[G.ez.m].name}${G.wave === 3 ? ' 우두머리' : ''}에서 쓰러졌어요${bp[k] ? ` · 내 최고 ${bp[k]}판` : ''}${G.ct ? '\n이어서 한 판은 순위에 올라가지 않아요' : ''}`; $('oP').textContent = G.score.toLocaleString(); $('oN').hidden = !nw;
  $('oL').innerHTML = [['삼킨 탄', G.stat.eat], ['완벽하게 삼키기', G.stat.perfect], ['물리친 적', G.stat.kill], ['최대 연속', G.stat.max], ['걸린 시간', `${m}:${s}`]].map(([a, b]) => `<li><span>${a}</span><b>${typeof b === 'number' ? b.toLocaleString() : b}</b></li>`).join(''); $('again').textContent = '처음부터 다시 도전'; $('ctn').textContent = `${n}판부터 이어서 연습 (순위 제외)`; window.visit?.ask(); window.rank?.clear(); if (!G.ct) window.rank?.over({ g: 'kkulkkeok', b: k, bn: DIFF[G.dk].n + (G.pl.length > 1 ? ' 둘이서' : ''), s: G.score, t: Math.round(G.clock), at: $('oL') }); show('over'); document.body.classList.remove('playing');
}
function lose(why) { if (G.st?.done || G.state !== 'play') return; G.state = 'over'; G.slow = .3; G.slowT = 1; A.play('lose'); setTimeout(() => { if (G.state === 'over') G.st ? ST.fail(why) : result(); }, G.fast ? 0 : 1100); }
function again() { start(G.dk, G.pl.length > 1); }
function goOn() { const q = store.get('save'); if (q) start(q.dk, q.duo, { ...q, ct: 1, ult: Math.max(1, q.ult), hp: q.hp.map(h => Math.max(h, 3)) }); else title(); }
function title() { wipe(() => { wipeAll(); G.ez = null; G.st = null; G.tr = null; G.state = 'title'; models.forEach(m => m.root.visible = false); G.pl = []; G.tut = null; setArena(BASE); W.season(0); document.body.classList.remove('playing'); $('tip').hidden = $('skip').hidden = true; A.setSong(17, false); menu(); show('title'); }); }
let dk = store.get('dk', 'normal'), duo = false;
function menu() { $('taleN').textContent = ST.T.n ? (ST.T.n >= 50 ? '모두 깼어요!' : `${ST.at()}판부터 이어서`) : '처음부터';
  $('diffs').innerHTML = Object.entries(DIFF).map(([k, d]) => `<button data-d="${k}" aria-pressed="${k === dk}">${d.n}</button>`).join(''); $('hand').hidden = duo; for (const b of $('hand').children) b.setAttribute('aria-pressed', (dk === 'kid' ? 1 : hand) === +b.dataset.o); { const h = duo ? [ST.T.hero, ST.T.h2] : [ST.T.hero]; $('heroB').innerHTML = h.map(i => `<img src="${ST.face(HEROES[i].k)}" alt="">`).join('') + `<span>${h.map(i => HEROES[i].n).join(', ')}<small>${duo ? '누르면 1P, 2P를 고를 수 있어요' : '능력: ' + HEROES[h[0]].a}</small></span><em>도깨비 고르기<small>${ST.count()} / ${HEROES.length}명</small></em>`; }; $('p1').setAttribute('aria-pressed', !duo); $('p2').setAttribute('aria-pressed', duo); const b = store.get('best', {})[dk + (duo ? '2' : '')]; $('best').textContent = b ? `최고 점수 ${b.toLocaleString()}` : { kid: '6살도 할 수 있어요. 탄이 아주 느리고, 쓰러지지 않아요', easy: '체력 8칸, 탄이 느립니다. 처음이거나 아이와 할 때 좋아요', normal: '체력 5칸, 기본 난이도', hot: '체력 4칸, 탄이 빠르고 적이 단단합니다' }[dk]; $('keys2').hidden = !duo; const s = store.get('save'); $('cont').hidden = !s || s.duo && window.__mob; if (s) $('cont').textContent = `이어하기 (${(s.rd ?? (s.stage || 0) + (s.loop || 0) * 4) * 4 + s.wave + 1}판${s.duo ? ', 2인' : ''}${s.ct ? ', 순위 제외' : ''})`;
}
const H = {}; const set = (id, v) => { if (H[id] !== v) { H[id] = v; $(id).innerHTML = v; } };
function hud() {
  set('hp1', hearts(G.pl[0], maxHp(G.pl[0]))); set('hp2', G.pl[1] ? hearts(G.pl[1], maxHp(G.pl[1])) : ''); set('score', G.score.toLocaleString()); set('ults', Array.from({ length: Math.max(3, G.ult) }, (_, i) => `<i class="${i < G.ult ? 'on' : ''}"></i>`).join('')); { const g = G.st && !G.tut ? ST.goal() : ''; $('goal').hidden = !g; if (g) { set('gT', g[0]); $('gB').style.transform = `scaleX(${clamp(g[1], 0, 1)})`; } $('sk').hidden = !!G.tut; { set('skN', G.pl.map(p => { const h = HEROES[p.i], q = Math.round((p.sk || 0) * 20) / 20; return `<b class="${q >= 1 ? 'on' : ''}"><u style="transform:scaleX(${q})"></u><span>${h.a}</span></b>`; }).join('')); } } set('where', G.tut ? '연습' : G.st ? ST.where() : (G.ez ? `<b>${PAN_()}판</b> ${SEASONS[G.ez.m].name} ` : '') + [0, 1, 2].map(i => `<i class="${i < G.wave ? 'dn' : i === G.wave ? 'on' : ''}"></i>`).join('') + `<i class="b ${G.wave === 3 ? 'on' : ''}"></i>`);
  { const q = G.pl.filter(p => p.tool); set('toolH', q.map(p => `<b>${p.i && G.pl.length > 1 ? 'M' : 'F'}</b> ${TN[p.tool.k][0]} 던지기 <small>${TN[p.tool.k][1]}</small>`).join('<br>')); $('tT').hidden = !G.pl[0]?.tool; if (G.pl[0]?.tool) set('tTn', TN[G.pl[0].tool.k][0]); } set('combo', (G.combo >= 10 ? `<b>${G.combo}</b> 연속 ` : '') + (heatX() >= 1.3 && !G.tut ? `<span class="ht" style="--h:${Math.min(1, G.hv)}">기세 ×${heatX().toFixed(1)}</span>` : '')); set('ultN', String(G.ult)); const b = G.boss && !G.boss.gone ? G.boss : null; $('boss').hidden = !b; if (b) { set('bN', b.n); $('bB').style.transform = `scaleX(${Math.max(0, b.hp / b.max)})`; }
}
const hearts = (p, M) => p ? Array.from({ length: M }, (_, i) => `<i class="${i < p.hp ? 'on' : ''}"></i>`).join('') : '';

/* ================= 입력 ================= */
/* 손가락을 26px 만 밀어도 최고 속도. 멀리 끌면 원점이 따라와서 방향을 바로 바꿀 수 있다 */
const JF = 26, JM = 44, key = {}, KB = { mouseEat: false }; let joy = null, tEat = false; let hand = store.get('hand') ?? 2; const ONE = () => G.pl.length > 1 ? false : G.state === 'title' ? !duo && (hand === 1 || dk === 'kid') : hand === 1 || G.dk === 'kid';
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && G.state === 'play') e.preventDefault(); if (e.repeat) return; key[e.code] = true;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'play') pause(); else if (G.state === 'pause') resume(); }
  if (e.code === 'KeyI') { if (G.state === 'play') book(); else if (G.state === 'pause' && !$('dex').hidden) resume(); return; }
  if (!$('dex').hidden) return; if (G.state === 'cards' && /^(Digit|Numpad)[123]$/.test(e.code)) pick(+e.code.slice(-1) - 1); if (G.state === 'cards' && e.code === 'KeyR') $('rr').click();
  if (G.state !== 'play') return; const a = G.pl[0].I, b = G.pl[1]?.I;
  if (e.code === 'ShiftLeft' || e.code === 'KeyK' || (!b && e.code === 'ShiftRight')) a.dash = true; if (e.code === 'KeyE' || (!b && e.code === 'KeyL')) a.ult = true; if (e.code === 'KeyF' || e.code === 'KeyQ') a.thr = true; if (b) { if (e.code === 'Slash' || e.code === 'Numpad2') b.dash = true; if (e.code === 'Comma' || e.code === 'Numpad3') b.ult = true; if (e.code === 'KeyM' || e.code === 'Numpad0') b.thr = true; }
});
addEventListener('keyup', e => key[e.code] = false); addEventListener('blur', () => { for (const k in key) key[k] = false; KB.mouseEat = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play') pause(); A.pause(true); } else A.pause(false); });
const cv = $('gl'); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse') { if (!touch()) { document.body.classList.add('touch'); touchUI(); if (G.tut) tip(); } if (!joy) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; $('joy').style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`; $('nub').style.transform = ''; joy.t = performance.now(); joy.m = 0; cv.setPointerCapture?.(e.pointerId); } return; }
  if (G.state !== 'play') return; if (e.button === 0) KB.mouseEat = true; if (e.button === 2) G.pl[0].I.dash = true; if (e.button === 1) { e.preventDefault(); G.pl[0].I.ult = true; }
});
addEventListener('pointermove', e => { if (joy?.id === e.pointerId) { let x = e.clientX - joy.x, y = e.clientY - joy.y, l = hyp(x, y); joy.m = Math.max(joy.m, l / 48); if (l > JM) { const o = (l - JM) / l; joy.x += x * o; joy.y += y * o; x -= x * o; y -= y * o; l = JM; $('joy').style.left = joy.x + 'px'; $('joy').style.top = joy.y + 'px'; } const f = l < 5 ? 0 : Math.min(1, .35 + .65 * (l - 5) / (JF - 5)) / l; joy.dx = x * f; joy.dy = y * f; $('nub').style.transform = `translate(${x * .77}px,${y * .77}px)`; } });
const upP = e => { if (e.pointerType === 'mouse') { if (e.button === 0) KB.mouseEat = false; return; } if (joy?.id === e.pointerId) { if (ONE() && G.state === 'play' && joy.m < .3 && performance.now() - joy.t < 260 && G.pl[0]) G.pl[0].I.dash = true; joy = null; $('joy').style.opacity = 0; } }; addEventListener('pointerup', upP); addEventListener('pointercancel', upP);
const hold = (id, d, u) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('dn'); d(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { b.classList.remove('dn'); u?.(); }); b.addEventListener('contextmenu', e => e.preventDefault()); };
hold('tE', () => tEat = true, () => tEat = false); hold('tD', () => { if (G.pl[0]) G.pl[0].I.dash = true; }); hold('tT', () => { if (G.pl[0]) G.pl[0].I.thr = true; }); hold('tU', () => { if (G.pl[0]) G.pl[0].I.ult = true; });
function touchUI() { $('pads').hidden = !touch() || ONE(); } if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch'); touchUI();
const pad = [{}, {}];
// 한 손 모드: 움직이기만 하면 먹기, 뱉기, 던지기, 필살기는 알아서 한다. 톡 치면 구르기.
function auto(p) {
  if (!p || p.down) return; const I = p.I, c = cap(p), room = c - p.belly - p.res, R = range(), iron = up('iron') || G.dk === 'kid'; let n = 0, bad = 0, cl = 0; for (const b of G.bul) { if (b.suck || b.dead) continue; const d = hyp(b.x - p.x, b.z - p.z); if (b.p && !iron) { if (d < 1.9) bad++; continue; } if (d < R) { n++; if (d < 2) cl++; } }
  if (p.inh) I.eat = p.breath > .1 && room > 0 && (n > 0 || p.res > 0); else I.eat = I.eat || (p.breath > .35 && room > 0 && (n >= 2 || cl > 0));
  if (p.tool && G.en.length && (p.aT = (p.aT || 0) + 1 / 60) > .5) { p.aT = 0; I.thr = true; }
  if (G.dk === 'kid' && bad && p.dCd <= 0) I.dash = true;
  if (G.ult > 0 && !G.tut && G.clock - (G.auU || 0) > 9 && G.bul.length > 12 && (p.hp <= 2 || G.en.some(e => e.boss && e.hp < e.max * .6))) { G.auU = G.clock; I.ult = true; }
}
function input() {
  if (!G.pl.length || G.bot) return; const d2 = G.pl.length > 1, a = G.pl[0].I, k = c => key[c] ? 1 : 0; a.x = k('KeyD') - k('KeyA'); a.z = k('KeyS') - k('KeyW'); if (!d2) { a.x += k('ArrowRight') - k('ArrowLeft'); a.z += k('ArrowDown') - k('ArrowUp'); } a.eat = !!(key.Space || key.KeyJ || KB.mouseEat || tEat); if (joy) { a.x = joy.dx; a.z = joy.dy; } if (ONE()) auto(G.pl[0]);
  if (d2) { const b = G.pl[1].I; b.x = k('ArrowRight') - k('ArrowLeft'); b.z = k('ArrowDown') - k('ArrowUp'); b.eat = !!(key.Period || key.Numpad1 || key.Enter || key.NumpadEnter); }
  let gp = []; try { gp = [...navigator.getGamepads()].filter(Boolean); } catch { } gp.slice(0, 2).forEach((g, i) => { const q = d2 ? G.pl[i ? 0 : 1] : i ? null : G.pl[0]; if (!q) return; const I = q.I, o = pad[i], B = n => !!g.buttons[n]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0; if (hyp(x, y) > .22) { I.x = x; I.z = y; } if (B(0) || B(7)) I.eat = true; if ((B(1) || B(5)) && !o.d) I.dash = true; if (B(3) && !o.u) I.ult = true; if (B(2) && !o.x) I.thr = true; o.x = B(2); o.d = B(1) || B(5); o.u = B(3); });
}
function book() { pause(); ST.guide('now', 'play'); }
function pause() { G.state = 'pause'; $('quit').textContent = G.st ? '지도로' : '처음 화면으로'; show('pause'); } function resume() { G.state = 'play'; show(null); }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; A.start(); A.play('ui'); const id = b.id;
  if (b.dataset.d) { dk = b.dataset.d; store.set('dk', dk); menu(); } else if (b.dataset.o) { hand = +b.dataset.o; store.set('hand', hand); menu(); } else if (id === 'heroB') ST.heroes('title'); else if (b.dataset.i) pick(+b.dataset.i);
  else if (id === 'p1' || id === 'p2') { duo = id === 'p2'; menu(); } else if (id === 'go') start(dk, duo); else if (id === 'ctn') goOn(); else if (id === 'cont') { const s = store.get('save'); if (s) start(s.dk, s.duo, s); }
  else if (id === 'rr' && G.rr > 0) { G.rr--; offer = roll(G.cb); drawCards(); } else if (id === 'bk') { if (G.state === 'play') book(); } else if (id === 'cBk') { if (G.state === 'cards') ST.guide('now', 'cards'); } else if (id === 'dNow') ST.guide('now', 'pause'); else if (id === 'pz') { if (G.state === 'play') pause(); } else if (id === 'res') resume(); else if (id === 'quit' && G.st) wipe(() => { wipeAll(); ST.openMap(G.st.c, G.st.s); }); else if (id === 'tale') ST.start(); else if (id === 'quit' || id === 'home') title(); else if (id === 'again') again(); else if (id === 'skip') endTut();
  else if (id === 'fsB') { const d = document; try { (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen({ navigationUI: 'hide' }))?.catch?.(() => { }); } catch { } } else if (id === 'hBtn') ST.guide('how', 'title'); else if (id === 'dBtn') ST.guide('tool', 'pause'); else if (id === 'oBtn' || id === 'oBtn2') { H.back = G.state === 'pause' ? 'pause' : 'title'; show('opts'); } else if (b.classList.contains('bk')) show(id === 'oBk' ? H.back : 'title'); else if (id === 'retut') { store.set('seen', false); b.textContent = '다음 시작 때 연습이 나옵니다'; }
});
for (const [id, k] of [['vm', 'm'], ['vs', 's']]) { $(id).value = opt[k] * 100; $(id).addEventListener('input', e => { opt[k] = e.target.value / 100; A.volume(opt.m, opt.s); store.set('opt', opt); }); }
$('shk').checked = opt.shake; $('shk').addEventListener('change', e => { opt.shake = W.shakeOn = e.target.checked; store.set('opt', opt); }); $('vwS').value = opt.vw; $('vwS').addEventListener('change', e => { opt.vw = e.target.value; store.set('opt', opt); }); $('ql').value = opt.q; $('ql').addEventListener('change', e => { opt.q = e.target.value; store.set('opt', opt); W.setQuality(opt.q === 'auto' ? autoLv() : LV[opt.q]); perf.n = perf.s = 0; perf.skip = 12; }); A.volume(opt.m, opt.s); W.shakeOn = opt.shake; const LV = { 0: 0, 1: 2, 2: 4 }, autoLv = () => W.soft ? 4 : Math.max(touch() && !store.get('hq', 0) ? 2 : 1, store.get('lv', 1) - 1); W.setQuality(opt.q === 'auto' ? autoLv() : LV[opt.q]); $('fps').hidden = !opt.fps; $('fpsC').checked = !!opt.fps; $('fpsC').addEventListener('change', e => { opt.fps = e.target.checked; $('fps').hidden = !opt.fps; store.set('opt', opt); }); $('soft').hidden = !W.soft;

const ST = makeStory({ resume, duo: () => duo, menu: () => menu(), touch, retut: () => store.set('seen', false), arena: setArena, BASE, dis: DS, say, bark, G, W, $, store, fx, S, play: A.play, song: A.setSong, show, wipe, announce, toast, spawn, remove, blast, shake, near, clearBullets, openCards, enter, title, lose, hazard: HZ, up, buzz, pop, hud: () => hud(true) });

/* ================= 그리기 ================= */
const D = W.decal, B = W.bul, N = W.add;
const titleMob = [enemy('lantern'), enemy('mushroom'), enemy('kite')]; titleMob.forEach(m => W.scene.add(m.root)); const cam = { x: 0, z: 0, tx: 0 };
function animP(p, m, dt, t) {
  p.sqv += (-p.sq * 190 - p.sqv * 13) * Math.min(dt, .033); p.sq = clamp(p.sq + p.sqv * Math.min(dt, .033), -.4, .5); p.walk += dt * (4 + (p.spd || 0) * 2); const mv = clamp((p.spd || 0) / 5, 0, 1), w = Math.sin(p.walk * 1.5) * mv, f = p.belly / cap(p); p.fb = (p.fb || 0) + (f - (p.fb || 0)) * Math.min(1, dt * 14); p.open += ((p.inh ? 1 : 0) - p.open) * Math.min(1, dt * 18);
  m.root.position.set(p.x, p.down ? .15 : Math.abs(w) * .16, p.z); m.root.rotation.set(0, Math.PI / 2 - p.face, 0); m.sq.rotation.set(p.down ? -1.45 : p.dT > 0 ? .5 : -p.open * .16 + p.swing * .35, p.dT > 0 ? p.dT * 33 : 0, w * .06); m.sq.scale.set(1 - p.sq * .5 + p.fb * .1, 1 + p.sq, 1 - p.sq * .5 + p.fb * .1);
  const b = .85 + p.fb * 1.15 + (p.full ? Math.sin(t * 16) * .06 : 0); m.belly.scale.set(b * 1.08, b, b); m.belly.position.z = .22 + p.fb * .14; m.mouth.scale.set(1 + p.open * 1.1, .5 + p.open * 1.9 + p.swing, 1 + p.open * .6); m.teeth.position.y = -.05 + p.open * .13; m.teeth.scale.setScalar(1 + p.open * .7); m.head.rotation.x = -p.open * .25 + Math.sin(t * 2.2) * .03; m.fl.position.set(-.2, Math.max(0, w) * .22, w * .22); m.fr.position.set(.2, Math.max(0, -w) * .22, -w * .22);
  m.al.rotation.set(-w * .8 - p.open * 1.1, 0, -.35); m.ar.rotation.set(w * .8 - p.swing * 2.4 - p.open * .5, 0, .35); if (p.tool) { m.al.rotation.set(-2.9, 0, -.25); m.ar.rotation.set(-2.9, 0, .25); } p.sc = (p.sc || 1) + ((p.big > 0 ? (p.big < 1.2 && Math.sin(t * 24) > 0 ? 1.5 : 2.1) : 1) - (p.sc || 1)) * Math.min(1, dt * 9); m.root.scale.setScalar(p.sc * HEROES[p.i || 0].sz); { const v = HEROES[p.i || 0].mv; if (v && !p.down) { m.root.position.y += v === 'fly' ? .78 + Math.sin(t * 3.2) * .1 : v === 'float' ? .34 + Math.sin(t * 2.4) * .12 : Math.abs(Math.sin(p.walk * .9)) * .55 * mv; if (v !== 'hop') { m.fl.position.set(-.2, .08, v === 'fly' ? .22 : -.05); m.fr.position.set(.2, .08, v === 'fly' ? .1 : -.14); m.sq.rotation.x += .16 * mv; } } } if (p.tool) m.club.visible = false; else m.club.visible = true; const blink = !(p.big > 0) && p.inv > 0 && p.dT <= 0 && G.state === 'play' && G.t > 1 && !p.down && !ultA; m.root.visible = !(blink && Math.sin(t * 38) > .35); m.mat.emissive.setRGB(p.full ? .28 + .12 * Math.sin(t * 14) : 0, p.full ? .12 : 0, 0);
}
function animE(e, dt, t) {
  const m = e.m, r = m.root; if (e.born > 0) { const f = 1 - e.born / e.bornL; D.add(e.x, .07, e.z, e.r * 1.7, e.r * 1.7, t * 2, S.WARN, 1, .45, .3, .8, f); if (Math.random() < .5) fx.emit(e.x + rnd(-1, 1) * e.r, 0, e.z + rnd(-1, 1) * e.r, 0, rnd(2, 5), 0, .5, .35, 1.2, .5, .3); return; }
  r.visible = true; e.pop = Math.min(1, (e.pop || 0) + dt * 5); const s0 = (e.sc || (e.boss ? 1.15 : 1)) * (e.elite ? 1.4 : 1), pe = e.pop < 1 ? 1 + Math.sin(e.pop * 3.14) * .3 : 1; r.scale.setScalar(s0 * pe * Math.max(.05, e.pop)); e.sq = Math.max(0, e.sq - dt * 3.2); const q = Math.sin(e.sq * 5) * .16 * Math.min(1, e.sq); let y = e.hop ? e.hop * .5 : 0; if (e.jump > 0) { e.jump = Math.max(0, e.jump - dt * 2); y += Math.sin(e.jump * 3.14) * 2.6; }
  r.position.set(e.x, y, e.z); e.sr = e.spin ? (e.sr || 0) + dt * 22 * e.spin : 0; r.rotation.y = Math.PI / 2 - e.rot + e.sr; m.sq.scale.set(1 + q, 1 - q, 1 + q); m.sq.position.y = m.y + (m.y > .1 ? Math.sin(t * 2.6 + e.seed) * .14 : 0); m.sq.rotation.z = Math.sin(t * 2 + e.seed) * .06; if (e.t === 'kite') m.sq.rotation.z = Math.sin(t * 3 + e.seed) * .3; if (e.dash && e.t === 'stone') m.sq.rotation.x = .5; else m.sq.rotation.x = 0;
  e.flash = Math.max(0, e.flash - dt * 7); const f = e.flash * .85, g = e.elite ? .12 : 0; m.mat.emissive.setRGB(f + g, f * .9 + g * .6, f * .8 + (e.slow > 0 ? .35 : 0)); if (e.wings) e.wings.forEach((w, i) => w.root.rotation.z = (i ? -1 : 1) * Math.sin(t * 34) * .5); if (e.fists) e.fists.forEach((w, i) => { w.root.position.y = 1.1 + Math.sin(t * 2.4 + i * 3) * .25 + (e.sq > .2 ? .9 : 0); });
  if (e.segs) e.segs.forEach((s, i) => { s.m.root.visible = true; const a = i ? e.segs[i - 1] : e; s.m.root.position.set(s.x, Math.sin(t * 3 - i * .7) * .22, s.z); s.m.root.rotation.y = Math.atan2(a.x - s.x, a.z - s.z); s.m.root.scale.setScalar(s0 * (1 - i * .055)); s.m.mat.emissive.copy(m.mat.emissive); D.add(s.x, .04, s.z, 1.1, 1.1, 0, S.SOFT, 0, 0, 0, .5); });
  D.add(e.x, .04, e.z, e.r * 1.6, e.r * 1.6, 0, S.SOFT, 0, 0, 0, .55); if (e.elite) D.add(e.x, .06, e.z, e.r * 1.7, e.r * 1.7, t, S.RING, 1.2, .8, .2, .7);
}
function drawWorld(dt, t) {
  TL.draw(dt, t); if (G.st || G.ez) { HZ.draw(dt, t); DS.draw(dt, t); } FU.draw(dt, t);
  for (const p of G.pl) {
    animP(p, p.m, dt, t); D.add(p.x, .04, p.z, 1, 1, 0, S.SOFT, 0, 0, 0, .55); if (p.down) { D.add(p.x, .08, p.z, 1.9, 1.9, 0, S.ARC, .3, 1.2, .6, 1, p.rev); continue; }
    const c = p.i ? [1, .5, .4] : [.25, .95, 1.05], f = p.belly / cap(p), R = range(); if (p.inh) { D.add(p.x, .075, p.z, R, R, 0, S.VORTEX, ...c, .8 * p.open); D.add(p.x, .08, p.z, R, R, 0, S.DASHRING, ...c, .95); N.add(p.x + Math.cos(p.face) * .45, 1.15, p.z + Math.sin(p.face) * .45, .9, .9, 0, S.VORTEX, ...c, .7 * p.open); for (let k = 0; k < 3; k++) { const a = rnd(0, 6.28), q = R * rnd(.7, 1); fx.emit(p.x + Math.cos(a) * q, rnd(.3, 1.5), p.z + Math.sin(a) * q, -Math.cos(a) * q * 3.2, .3, -Math.sin(a) * q * 3.2 , .28, k ? .3 : .26, ...c, k ? S.SPARK : S.SOFT); } }
    D.add(p.x, .09, p.z, 1.02, 1.02, 0, S.ARC, f >= 1 ? 1.6 : 1.3, f >= 1 ? 1 : .55, .15, 1, f); if (p.breath < .99) D.add(p.x, .09, p.z, 1.26, 1.26, 0, S.ARC, p.lock ? 1 : .3, p.lock ? .3 : 1, .8, .85, p.breath); if (p.pot) D.add(p.x, .1, p.z, 1.45, 1.45, t, S.RING, .3, 1.1, .85, .7); if (p.full) { N.add(p.x, .9, p.z, 1.7, 1.7, 0, S.FLAME, 1.2, .45, .08, .4); if (Math.random() < .5) fx.emit(p.x + rnd(-.6, .6), rnd(.4, 1.8), p.z + rnd(-.3, .3), 0, 3, 0, .45, .4, 1.4, .6, .15); }
  }
  HR.draw(dt, t); for (const e of G.en) animE(e, G.stop > 0 ? 0 : dt, G.stop > 0 ? G.stopT ||= t : (G.stopT = 0, t));
  for (const w of G.warns) { const f = 1 - w.t / w.l; if (w.f) D.add(w.x, .07, w.z, w.r, w.r, 0, S.WARN, 1.3, .3, .25, .95, f); else D.add(w.x + Math.cos(w.a) * w.len / 2, .07, w.z + Math.sin(w.a) * w.len / 2, w.len / 2, w.w / 2, w.a, S.LINE, 1.3, .3, .25, .9, f); }
  for (const b of G.bul) { const q = Math.min(1, b.age * 7 + (b.suck ? 1 : .3)) * (b.s ?? 1), r = b.r * 1.75 * q; D.add(b.x, .05, b.z, b.r * 1.1, b.r * 1.1, 0, S.SOFT, 0, 0, 0, .6); if (!b.suck && W.q < 4) { const l = hyp(b.vx, b.vz) || 1, ux = b.vx / l, uz = b.vz / l; N.add(b.x - ux * b.r * 1.5, .82, b.z - uz * b.r * 1.5, b.r * 2.4, b.r * .8, Math.atan2(-uz * .8, ux), S.SPARK, ...(b.big ? [.4, .8, 1.3] : b.p ? [.75, .15, .95] : [1, .42, .08]), .5 * q); } if (b.big) B.add(b.x, 1, b.z, r, r, t * 4, S.ORB, .55, .85, 1.3); else B.add(b.x, .85, b.z, r, r, 0, b.p ? S.POISON : S.ORB, ...(b.p ? PSN : EAT)); }
  for (const s of G.shots) if (s.ic) { const k = { toast: S.TOAST, corn: S.CORN, dust: S.SMOKE }[s.ic]; B.add(s.x, s.y + Math.abs(Math.sin(s.age * 12)) * .3, s.z, .46, .46, s.age * 9, k, ...(s.ic === 'dust' ? [.8, .55, 1.1] : [1, 1, 1])); } else { const r = s.mega ? 2 : s.main ? s.sub ? .5 : .85 : .42; { const l = Math.atan2(-s.vz * .8, s.vx); N.add(s.x - s.vx * .035 * (s.mega ? 2 : 1), s.y, s.z - s.vz * .035 * (s.mega ? 2 : 1), r * (s.main ? 1.7 : 2.4), r * .55, l, S.SPARK, s.tw ? .6 : s.main ? 1.4 : .5, s.main ? .5 : .9, s.tw ? 1.5 : s.main ? .1 : 1.3, .8); } N.add(s.x, s.y, s.z, r * (s.main ? 1.15 : 1), r * (s.main ? 1.15 : 1), 0, s.main ? S.FLAME : S.FIRE, s.tw ? .6 : s.main ? 1.5 : .5, s.main ? .55 : .9, s.tw ? 1.5 : s.main ? .12 : 1.3); }
  for (const o of G.items) { D.add(o.x, .05, o.z, .35, .35, 0, S.SOFT, 0, 0, 0, .5); if (o.k === 'coin') B.add(o.x, o.y, o.z, .24 * Math.max(.25, Math.abs(Math.sin(o.t * 7))), .24, 0, S.COIN, 1.25, .85, .22); else { B.add(o.x, o.y + .3 + Math.sin(o.t * 4) * .1, o.z, .52, .52, 0, S.CAKE, 1, 1, 1); D.add(o.x, .06, o.z, .8, .8, 0, S.RING, .4, 1.2, .6, .8); } }
  for (const b of G.bolts) { let x = b.x0, z = b.z0; const L = hyp(b.x1 - x, b.z1 - z), n = Math.ceil(L / .45); for (let i = 0; i <= n; i++) { const f = i / n; N.add(x + (b.x1 - x) * f + rnd(-.18, .18), 1 + rnd(-.18, .18), z + (b.z1 - z) * f + rnd(-.18, .18), .32, .32, 0, S.STAR, .6, 1.1, 1.6, b.t * 5); } }
  const p = G.pl[0]; W.pl.intensity = p ? 2 + p.belly * .8 : 0; if (p) W.pl.position.set(p.x, 2.2, p.z + .6);
}
const tp = { x: 0, z: 0, face: Math.PI / 2, belly: 0, sq: 0, sqv: 0, walk: 0, swing: 0, open: 0, spd: 0, inv: 0, dT: 0 }, tp2 = { ...tp }; let tb = [];
function drawTitle(dt, t) {
  const wide = W.w / W.h > 1.05, x = wide ? 2.7 : 0, z = wide ? 4.2 : 3.6; const c = t % 5.2; Object.assign(tp, { x, z, face: Math.PI / 2 + (wide ? .28 : 0), inh: c > 1 && c < 3 }); tp.swing = Math.max(0, tp.swing - dt * 3); tp.full = tp.belly >= 10; if (c > 3 && tp.belly) { tp.belly = 0; tp.swing = 1; tp.sqv = -5; for (let i = 0; i < 16; i++) fx.emit(x + rnd(-.2, .2), 1.2, z + .5, rnd(-5, 5), rnd(3, 9), rnd(-1, 3), 1, .24, 1.4, rnd(.4, .9), .15, S.SOFT, 5); }
  if (c < 2.3 && Math.random() < dt * 6) tb.push({ a: rnd(-.6, 3.7), d: 4.2 }); for (const b of tb) { b.d -= dt * (tp.inh ? 6 : .6); B.add(x + Math.cos(b.a) * b.d, 1.1 + Math.sin(b.a) * b.d * .75, z + .5, .3, .3, 0, S.ORB, ...EAT); if (b.d < .35) { b.x = 1; tp.belly = Math.min(10, tp.belly + 1); tp.sqv += 1.6; } } tb = tb.filter(b => !b.x);
  const h1 = ST.T.hero, h2 = ST.T.h2 === h1 ? +(h1 === 0) : ST.T.h2; tp.i = h1; tp2.i = h2; models.forEach((m, i) => m.root.visible = i === h1 || i === h2); model(h1).root.visible = model(h2).root.visible = true; animP(tp, model(h1), dt, t); Object.assign(tp2, { x: wide ? 5.1 : 1.9, z: wide ? 1.4 : .4, face: Math.PI / 2 + .5 }); animP(tp2, model(h2), dt, t + 1); D.add(x, .04, z, 1.2, 1.2, 0, S.SOFT, 0, 0, 0, .55); D.add(tp2.x, .04, tp2.z, 1.1, 1.1, 0, S.SOFT, 0, 0, 0, .5);
  const P = wide ? [[-.4, .6], [.9, -1.6], [6.6, -2.5]] : [[-2.1, 1.2], [-1.3, -2], [2.6, -3]]; titleMob.forEach((m, i) => { m.root.visible = true; m.root.position.set(P[i][0], i === 1 ? 0 : Math.sin(t * 1.7 + i) * .15 + (i === 2 ? .9 : 0), P[i][1]); m.root.rotation.y = .2 - i * .15; m.sq.scale.y = 1 + Math.sin(t * 3 + i) * .03; }); W.pl.intensity = 3.5; W.pl.position.set(x, 2, z + 1.5);
  const a = Math.sin(t * .12) * .5; W.pos.set(a, wide ? 2.5 : 3.4, wide ? 12.5 : 14.5); W.look.set(a * .3, wide ? 2.3 : .35, 0);
}
function drawText(dt) {
  const w = W.w, h = W.h; if (T.width !== w || T.height !== h) { T.width = w; T.height = h; } tx.clearRect(0, 0, w, h); if (G.state === 'title') return; tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.lineJoin = 'round'; const k = clamp(h / 850, .72, 1.3);
  for (const e of G.en) if (!e.boss && e.born <= 0 && e.hp < e.max) { const [x, y] = W.project(e.x, e.elite ? 3 : 2.1, e.z), l = (e.elite ? 62 : 38) * k; tx.fillStyle = '#1a0a22cc'; tx.fillRect(x - l / 2 - 2, y - 2, l + 4, 8); tx.fillStyle = e.elite ? '#ffc93c' : '#ff7048'; tx.fillRect(x - l / 2, y, l * Math.max(0, e.hp / e.max), 4); }
  for (const e of G.en) { const [x, y] = W.project(e.x, 1, e.z), m = 26; if (x < 0 || x > w || y < 0 || y > h) { const X = clamp(x, m, w - m), Y = clamp(y, m + 50, h - m); tx.save(); tx.translate(X, Y); tx.rotate(Math.atan2(y - Y, x - X)); tx.fillStyle = '#ff7048'; tx.strokeStyle = '#1a0a22'; tx.lineWidth = 4; tx.beginPath(); tx.moveTo(13, 0); tx.lineTo(-8, -10); tx.lineTo(-8, 10); tx.closePath(); tx.stroke(); tx.fill(); tx.restore(); } }
  for (const o of G.tools) if (o.y < 1) { const [x, y] = W.project(o.x, 2.2, o.z); tx.font = `${17 * k | 0}px Jua, sans-serif`; tx.lineWidth = 4; tx.strokeStyle = '#1a0a22'; tx.strokeText(TN[o.k][0], x, y); tx.fillStyle = '#ffe28a'; tx.fillText(TN[o.k][0], x, y); }
  for (let i = G.says.length - 1; i >= 0; i--) { const q = G.says[i], o = q.o; q.a += dt; if (q.a > q.l || o.gone || (o.belly !== undefined && !G.pl.includes(o))) { G.says.splice(i, 1); continue; } let [x, y] = W.project(o.x, o.boss ? 5 : o.belly !== undefined ? 3.2 * (o.sc > 1.3 ? 1.7 : 1) : 2.8, o.z); const f = Math.min(1, q.a * 7) * Math.min(1, (q.l - q.a) * 5), me = o.belly !== undefined, fs = (me ? 18 : 15.5) * k; tx.font = `${fs | 0}px Jua, sans-serif`; const bw = tx.measureText(q.t).width + 22 * k, bh = fs * 1.75; x = clamp(x, bw / 2 + 6, w - bw / 2 - 6); y = Math.max(y, 70 * k); tx.globalAlpha = f; tx.save(); tx.translate(x, y); tx.scale(.7 + f * .3, .7 + f * .3); tx.fillStyle = me ? '#fff4dc' : '#ffdcd2'; tx.strokeStyle = '#24102f'; tx.lineWidth = 3; tx.beginPath(); tx.roundRect(-bw / 2, -bh, bw, bh, bh * .42); tx.stroke(); tx.fill(); tx.beginPath(); tx.moveTo(-7, -2); tx.lineTo(0, 9 * k); tx.lineTo(7, -2); tx.fill(); tx.fillStyle = '#24102f'; tx.fillText(q.t, 0, -bh / 2 + 1); tx.restore(); tx.globalAlpha = 1; }
  if (G.pl.length > 1) for (const p of G.pl) { const [x, y] = W.project(p.x, 2.55, p.z); tx.font = `${17 * k | 0}px Jua, sans-serif`; tx.lineWidth = 4; tx.strokeStyle = '#1a0a22'; tx.strokeText(NAME[p.i], x, y); tx.fillStyle = p.i ? '#ffb3a1' : '#9defff'; tx.fillText(NAME[p.i], x, y); }
  for (let i = G.pops.length - 1; i >= 0; i--) { const p = G.pops[i]; p.t -= dt; if (p.t <= 0) { G.pops.splice(i, 1); continue; } const f = 1 - p.t / p.l, [x, y] = W.project(p.x, p.y + f * 1.1, p.z), s = p.k * k * (f < .15 ? .6 + f * 4 : 1.2 - f * .3); tx.globalAlpha = Math.min(1, p.t / p.l * 2.5); tx.font = `${s | 0}px Jua, sans-serif`; tx.lineWidth = 5; tx.strokeStyle = '#1a0a22'; tx.strokeText(p.s, x, y); tx.fillStyle = p.c; tx.fillText(p.s, x, y); } tx.globalAlpha = 1;
}
const perf = { n: 0, s: 0 }; let lastT = 0, vt = 0;
function frame(now) {
  requestAnimationFrame(frame); if (G.manual) return; const raw = Math.min(.25, (now - lastT) / 1000 || .016); lastT = now;
  tickFrame(Math.min(raw, 1 / 12)); if (document.hidden) return;
  if (perf.skip > 0) { perf.skip--; return; } if (raw > .2) return; perf.s += raw; if (++perf.n < 30) return;
  const a = perf.s / perf.n; perf.n = perf.s = 0; if (opt.fps) $('fps').textContent = `${Math.round(1 / a)} fps · 화질 ${5 - W.q}/5`;
  // 느리면 바로 화질을 낮춘다. 30fps 근처면 맨 아래 단계까지는 내리지 않는다
  if (opt.q === 'auto' && touch()) window.fun?.hq(W, a, store, G.state !== 'play', q => { W.setQuality(q); perf.skip = 20; });
  if (opt.q === 'auto' && (G.state === 'play' || G.state === 'title') && a > 1 / 50) { const n = Math.min(a > 1 / 27 ? 4 : 3, W.q + (a > 1 / 30 ? 2 : 1)); if (n > W.q) { if (W.q === 1 && touch()) { store.set('nh', 1); store.set('hq', 0); } W.setQuality(n); store.set('lv', n); perf.skip = 12; } }
}
// 적·보스는 시작 전에, 다음 계절은 처음 화면에서 쉬는 틈에 미리 만든다
W.warm([...toolKeys.map(tool), ...Object.keys(EN), 'bee', 'wing', 'imugi', 'seg', 'scare', 'frost', 'fist', 'moon', 'jar'].map(t => t.isObject3D ? t : enemy(t).root).concat(club));
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1200 }) : f => setTimeout(f, 200); (function next(i) { if (i < 4) idle(() => { if (G.state === 'title' || ['cards', 'pause', 'map', 'clear', 'talk'].includes(G.state)) { W.prepare(i); perf.skip = 12; perf.n = perf.s = 0; setTimeout(next, 250, i + 1); } else setTimeout(next, 500, i); }); })(1);
function sim(dt) { input(); updUlt(dt); if (G.slowT > 0) { G.slowT -= dt; if (G.slowT <= 0) G.slow = 1; } if (G.frz > 0) { G.frz -= dt; return 0; } const s = dt * G.slow, n = Math.ceil(s / .034); for (let i = 0; i < n; i++) step(s / n); return s; }
function tickFrame(dt) {
  if (G.state === 'map' || G.state === 'scene') return; vt += dt; const run = G.state === 'play' || G.state === 'over', sd = run ? sim(dt) : 0;
  if (G.state === 'title') drawTitle(dt, vt); else { titleMob.forEach(m => m.root.visible = false); const L = alive(), n = L.length || 1, fxx = L.reduce((a, p) => a + p.x, 0) / n, fz = L.reduce((a, p) => a + p.z, 0) / n, k = Math.min(1, dt * 5); const wf = Math.min(1, Math.max(0, (ARENA - 12.5) / 4)), hw = 8.1 * (cam.d || 1) * W.w / W.h; /* 좁은 화면일수록 더 바짝 따라가서 가장자리에서도 내 도깨비가 화면 밖으로 안 나간다 */ cam.x += (fxx * Math.max(.55 + wf * .33, 1 - .5 * hw / ARENA) - cam.x) * k; cam.z += (fz * (.5 + wf * .36) - cam.z) * k; const as = W.w / W.h, d = Math.max(clamp(1.3 / as, 1, 1.54), Math.min(2.1, 1.02 / as)) * (VW[opt.vw] || 1) * (G.pl.length > 1 ? 1.12 : 1) * (G.boss ? 1.05 : 1); const cz = G.cine; if (cz) { const q = Math.min(1, dt * 4); cam.x += (cz.x * .8 - cam.x) * q; cam.z += (cz.z * .75 - cam.z) * q; } const d1 = cz ? d * cz.z0 : d; cam.d = (cam.d || d1) + (d1 - (cam.d || d1)) * Math.min(1, dt * (cz ? 4 : 2.4)); W.pos.set(cam.x, 16.5 * cam.d, cam.z + 12.6 * cam.d); W.look.set(cam.x, 0, cam.z - .6); drawWorld(run ? Math.max(sd, dt * .15) : 0, vt); hud(); }
  W.render(G.state === 'pause' ? 0 : dt * (G.slow < 1 ? .5 : 1)); drawText(dt);
}
if (window.rank) { window.rank.setup({ g: 'kkulkkeok', tabs: Object.entries(DIFF).map(([k, d]) => [k, d.n]), old: b => store.get('best', {})[b] || 0 }); $('rkB').hidden = false; $('rkB').onclick = () => window.rank.open({ b: dk + (duo ? '2' : '') }); }
$('fsB').hidden = !document.documentElement.requestFullscreen; addEventListener('resize', () => W.resize()); window.__kk = { G, W, TL, ST, FU, HR, HZ, HEROES, DS, say, start, step, sim, pick, tickFrame, up, cap: () => cap(G.pl[0]), range, startAt(st, wv, u = {}) { start(dk, duo, { stage: st, wave: wv, up: u }); } };
menu(); show('title'); $('load').remove(); requestAnimationFrame(frame); document.fonts?.load('20px Jua', '만복');
