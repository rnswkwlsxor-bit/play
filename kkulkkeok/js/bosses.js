// 적의 행동. 각 행동은 generator 이고 yield 한 값(초)만큼 쉬었다가 이어진다.
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);

export function makeAI(K) {
  const { G, shoot, near, warn, line, play, shake, spawn, burst } = K;
  const aim = (e, p = near(e.x, e.z)) => Math.atan2(p.z - e.z, p.x - e.x);
  const ring = (e, n, sp, o = {}, off = 0) => { for (let i = 0; i < n; i++) if (!o.gap || ((i + (o.gs || 0)) % n) >= o.gap) shoot(e.x, e.z, off + i / n * TAU, sp, o); play('shoot'); };
  const fan = (e, n, w, sp, o = {}, a = aim(e)) => { for (let i = 0; i < n; i++) shoot(e.x, e.z, a + (n > 1 ? (i / (n - 1) - .5) * w : 0), sp, o); play('shoot'); };
  const rest = (e, s) => s * G.D.rate * (e.boss ? [1, .82, .66][e.phase] : e.elite ? .75 : 1);

  /* ---------- 졸개 ---------- */
  const mob = {
    *lantern(e) { yield rnd(.5, 1.6); for (;;) { const n = e.elite ? 5 : 1 + (G.stage > 0) + (G.stage > 2); e.sq = 1; yield .28; for (let i = 0; i < n; i++) { shoot(e.x, e.z, aim(e), 5.6); play('shoot'); yield .16; } yield rest(e, 1.9); } },
    *mushroom(e) { yield rnd(.6, 1.8); for (;;) { e.sq = 1.5; yield .4; const o = rnd(0, 1); ring(e, e.elite ? 18 : 9 + G.stage, 3.7, {}, o); if (e.elite) { yield .35; ring(e, 18, 3.7, { p: true, gap: 9 }, o + .17); } yield rest(e, 2.9); } },
    *kite(e) { yield rnd(.5, 1.4); for (;;) { e.sq = 1; yield .3; fan(e, e.elite ? 9 : 4 + (G.stage > 1), e.elite ? 1.5 : .85, 5); yield rest(e, 2.4); } },
    *stone(e) {
      yield rnd(.8, 1.6); for (;;) {
        const a = aim(e), T = .85 * (G.D.rate * .5 + .5); e.face = a; e.stop = true; e.sq = 1.6; line(e.x, e.z, a, 9, 1.7, T); yield T; e.dash = { a, v: 14, t: .62 }; play('dash'); yield .64; shake(.35);
        fan(e, e.elite ? 16 : 7, TAU * (e.elite ? .94 : .86), 4.2, {}, a); K.blast(e.x, e.z, 1.7, [1.2, .8, .45]); yield .4; e.stop = false; yield rest(e, 2);
      }
    },
    *toad(e) { yield rnd(.6, 1.6); for (let k = 0; ; k++) { e.sq = 1.4; yield .35; const p = k % 2 === 0; fan(e, p ? (e.elite ? 5 : 3) : 5, p ? .7 : 1.1, p ? 4.3 : 5, { p, r: p ? .42 : .34 }); yield rest(e, 1.9); } },
    *drum(e) { yield rnd(.6, 1.5); for (;;) { e.stop = true; let a = rnd(0, 6); const d = Math.random() < .5 ? 1 : -1, n = e.elite ? 3 : 2; for (let i = 0; i < 16; i++) { for (let j = 0; j < n; j++) shoot(e.x, e.z, a + j / n * TAU, 4.4, { p: i % 8 === 7 }); a += .3 * d; e.sq = .7; play('shoot'); yield .11; } e.stop = false; yield rest(e, 2.4); } },
    *ice(e) { yield rnd(.6, 1.5); for (;;) { const p = near(e.x, e.z), n = e.elite ? 5 : 3; for (let i = 0; i < n; i++) { const x = p.x + rnd(-1, 1) * i * 1.4, z = p.z + rnd(-1, 1) * i * 1.4; warn(x, z, 1.25, .95, () => { K.blast(x, z, 1.5, [.5, 1, 1.6]); for (let k = 0; k < 6; k++) shoot(x, z, k / 6 * TAU + .3, 4); }); yield .18; } e.sq = 1.2; yield rest(e, 2.5); } }
  };

  mob.jar = function* (e) { e.stop = true; yield rnd(1, 2.5); for (;;) { e.sq = 1.6; ring(e, 7 + G.stage * 2, 3.3, {}, rnd(0, 1)); if (G.en.length < 7 + G.stage) { const a = rnd(0, TAU), L = G.pool || ['lantern']; spawn(L[Math.random() * L.length | 0], Math.max(-10, Math.min(10, e.x + Math.cos(a) * 2)), Math.max(-10, Math.min(10, e.z + Math.sin(a) * 2))); } yield rest(e, 5.4); } };

  mob.mandu = function* (e) { yield rnd(.5, 1.5); for (;;) { for (let k = 0; k < 2; k++) { e.jump = 1; e.sq = 1.4; yield .5; ring(e, e.elite ? 12 : 6 + G.stage, 4.2, {}, rnd(0, 1)); yield .25; } yield rest(e, 2.3); } };
  mob.ottugi = function* (e) { yield rnd(.6, 1.6); for (;;) { const a0 = rnd(0, 6), d = Math.random() < .5 ? 1 : -1; for (let i = 0; i < 9 + G.stage * 2; i++) { e.sq = .8; for (const s of e.elite ? [0, 2.1, 4.2] : [0, 3.14]) shoot(e.x, e.z, a0 + s + Math.sin(i * .5) * 1.2 * d, 4.6); if (i % 2 === 0) play('shoot'); yield .15; } yield rest(e, 2.2); } };
  mob.bubble = function* (e) { yield rnd(.6, 1.6); for (;;) { e.sq = 1.3; yield .3; const a = aim(e); for (let i = 0; i < (e.elite ? 3 : 1 + (G.stage > 2)); i++) shoot(e.x, e.z, a + (i ? (i % 2 ? .7 : -.7) : 0), 3.4, { r: .75, big: 6 + G.stage, life: 1.5 }); play('bubble'); yield rest(e, 2.6); } };
  mob.ghost = function* (e) { yield rnd(.5, 1.4); for (;;) { const p = near(e.x, e.z), a = rnd(0, TAU); burst(e.x, 1, e.z, 12, [.6, 1.2, 1], 5); e.x = Math.max(-9, Math.min(9, p.x + Math.cos(a) * 5.5)); e.z = Math.max(-9, Math.min(9, p.z + Math.sin(a) * 5.5)); burst(e.x, 1, e.z, 12, [.6, 1.2, 1], 5); play('boo'); e.pop = .1; yield .65; fan(e, e.elite ? 9 : 4 + (G.stage > 2), .9, 4.8, { p: G.stage > 2 && Math.random() < .3 }); yield rest(e, 2.1); } };
  mob.spark = function* (e) { yield rnd(.4, 1.2); for (;;) { const a = aim(e); e.face = a; e.stop = true; e.sq = 1.3; line(e.x, e.z, a, 6.5, 1.1, .6); yield .6; e.dash = { a, v: 13, t: .45 }; play('dash'); for (let i = 0; i < 4; i++) { yield .11; shoot(e.x, e.z, a + 1.57, 2.6); shoot(e.x, e.z, a - 1.57, 2.6); } e.stop = false; yield rest(e, 1.8); } };

  /* ---------- 보스 ---------- */
  const goto = (e, x, z, s = 5) => { e.tx = x; e.tz = z; e.ts = s; };
  const bee = [
    function* (e) { goto(e, rnd(-3, 3), rnd(-5, -2)); yield .5; for (let k = 0; k < 3 + e.phase; k++) { ring(e, 18 + e.phase * 3, 4.3, { gap: 3, gs: Math.random() * 18 | 0 }, k * .12); e.sq = 1; yield .55; } },
    function* (e) { for (let k = 0; k < 4 + e.phase; k++) { goto(e, near(e.x, e.z).x * .6 + rnd(-4, 4), rnd(-7, -3), 9); yield .38; fan(e, 5 + e.phase, .9, 6); e.sq = .8; yield .3; } },
    function* (e) { goto(e, 0, -2); yield .7; let a = rnd(0, 6); for (let i = 0; i < 34 + e.phase * 8; i++) { const n = 2 + (e.phase > 1); for (let j = 0; j < n; j++) shoot(e.x, e.z, a + j / n * TAU, 4.4, { p: i % 6 === 5, w: .12 }); a += .265; if (i % 3 === 0) play('shoot'); yield .09; } },
    function* (e) { if (G.en.length > 4) return; for (const s of [-1, 1]) spawn(e.phase ? 'kite' : 'lantern', s * 7, rnd(-4, 3)); yield .8; }
  ];
  const imugi = [
    function* (e) { e.mode = 'swim'; e.sv = 1.5 + e.phase * .2; for (let i = 0; i < 22 + e.phase * 6; i++) { const a = Math.atan2(-e.z, -e.x); shoot(e.x, e.z, a + rnd(-.3, .3), 4.4, { p: i % 7 === 6 }); if (e.phase) shoot(e.segs[7].x, e.segs[7].z, a + rnd(-.8, .8), 3.8); if (i % 2) play('shoot'); yield .17; } },
    function* (e) { e.mode = 'swim'; e.sv = .8; for (let k = 0; k < 7 + e.phase * 3; k++) { const p = near(e.x, e.z), j = k % 3 ? 1 : 0, x = p.x + j * rnd(-4, 4), z = p.z + j * rnd(-4, 4); warn(x, z, 1.5, .95, () => { K.blast(x, z, 1.8, [.4, 1, 1.5]); play('boom'); for (let i = 0; i < 6 + e.phase * 2; i++) shoot(x, z, i / (6 + e.phase * 2) * TAU, 3.7); }); yield .3; } yield .5; },
    function* (e) { e.mode = 'hold'; goto(e, 0, -7.5, 9); yield .9; const p = near(e.x, e.z), a0 = Math.atan2(p.z - e.z, p.x - e.x), d = Math.random() < .5 ? 1 : -1; line(e.x, e.z, a0 - d * .9, 22, 1.6, .7); yield .7; for (let i = 0; i < 36; i++) { const a = a0 + d * (-.9 + i / 36 * 1.8); shoot(e.x, e.z, a, 8.5); shoot(e.x, e.z, a + rnd(-.1, .1), 6.6); if (e.phase && i % 6 === 0) shoot(e.x, e.z, a0 + rnd(-1.3, 1.3), 3.8, { p: true, r: .42 }); if (i % 2) play('shoot'); yield .055; } e.mode = 'swim'; }
  ];
  const scare = [
    function* (e) { for (let k = 0; k < 2 + e.phase; k++) { const a = aim(e); e.stop = true; e.face = a; line(e.x, e.z, a, 13, 2.6, .75); play('warn'); yield .75; e.spin = 1; e.dash = { a, v: 19, t: .6 }; play('dash'); for (let i = 0; i < 6; i++) { yield .1; for (const s of [-1, 1]) shoot(e.x, e.z, a + s * 1.57, 3.4, { ac: .6 }); } shake(.4); e.spin = 0; yield .3; } e.stop = false; },
    function* (e) { goto(e, 0, 0, 8); yield .9; e.spin = .6; let a = rnd(0, 6); const n = 4 + (e.phase > 1), d = Math.random() < .5 ? 1 : -1; for (let i = 0; i < 40; i++) { for (let j = 0; j < n; j++) shoot(e.x, e.z, a + j / n * TAU, 5, { p: j === 0 && i % 2 === 0 }); a += d * (.055 + e.phase * .012); if (i % 3 === 0) play('shoot'); yield .1; } e.spin = 0; },
    function* (e) { goto(e, rnd(-5, 5), -8); for (let k = 0; k < 4 + e.phase; k++) { const h = k % 2, g = rnd(-7, 7); for (let i = -7; i <= 7; i++) { const u = i * 1.7; if (Math.abs(u - g) < 2.2) continue; const L = Math.sqrt(Math.max(0, 13.4 ** 2 - u * u)); h ? shoot(-L, u, 0, 4.9, { crow: 1 }) : shoot(u, -L, Math.PI / 2, 4.9, { crow: 1 }); } play('warn'); yield 1.05 - e.phase * .1; } },
    function* (e) { for (let k = 0; k < 3 + e.phase; k++) { fan(e, 7, 1.3, 5.6); yield .3; fan(e, 6, 1.1, 5.6, { p: k % 2 === 1 }); yield .45; } }
  ];
  const frost = [
    function* (e) { for (let k = 0; k < 3 + e.phase; k++) { e.jump = 1; yield .5; shake(.6); play('boom'); K.blast(e.x, e.z, 3.2, [.5, 1, 1.6], true); ring(e, 30, 4.7, { gap: 5, gs: Math.random() * 30 | 0 }, k * .1); if (e.phase > 1) ring(e, 12, 3, { p: true }, k); yield .45; } },
    function* (e) { for (let k = 0; k < 3; k++) { const p = near(e.x, e.z), a = rnd(0, 3.14), n = 5 + e.phase; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 2.3, x = p.x + Math.cos(a) * u, z = p.z + Math.sin(a) * u; if (Math.hypot(x, z) > 13) continue; warn(x, z, 1.15, .85, () => { K.blast(x, z, 1.4, [.5, 1, 1.6]); for (let j = 0; j < 4; j++) shoot(x, z, a + .78 + j * 1.57, 4.2); }); } play('warn'); yield .62; } yield .5; },
    function* (e) { for (let k = 0; k < 2 + e.phase; k++) { e.sq = 1; yield .35; const a = aim(e), n = 1 + (e.phase > 0) * 2; for (let i = 0; i < n; i++) shoot(e.x, e.z, a + (i - (n - 1) / 2) * .6, 7.5, { r: .85, big: 10 + e.phase * 2, life: 1.05 }); play('dash'); yield .75; } yield .6; },
    function* (e) { goto(e, 0, -1, 5); yield .9; let a = rnd(0, 6), b = -a; for (let i = 0; i < 46 + e.phase * 10; i++) { const n = 2 + (e.phase > 0); for (let j = 0; j < n; j++) shoot(e.x, e.z, a + j / n * TAU, 4.7); if (i % 2 === 0) for (let j = 0; j < 2; j++) shoot(e.x, e.z, b + j * Math.PI, 3.6, { p: i % 4 === 0 }); a += .235; b -= .3; if (i % 3 === 0) play('shoot'); yield .1; } }
  ];
  const crescent = (e, a, n, sp, o = {}) => { for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 2, d = 1.8 * (1 - u * u); shoot(e.x + Math.cos(a) * d - Math.sin(a) * u * 2.6, e.z + Math.sin(a) * d + Math.cos(a) * u * 2.6, a, sp, o); } play('shoot'); };
  const moon = [
    function* (e) { for (let k = 0; k < 3 + e.phase; k++) { crescent(e, aim(e), 11 + e.phase * 2, 5.6); e.sq = 1; if (e.phase) crescent(e, aim(e) + Math.PI, 9, 4.4, { p: true }); yield .6; } },
    function* (e) { goto(e, 0, -1, 6); yield .8; let a = rnd(0, 6); for (let i = 0; i < 44 + e.phase * 10; i++) { const n = 3 + (e.phase > 1); for (let j = 0; j < n; j++) shoot(e.x, e.z, a + j / n * TAU, 4.6, { w: .22, p: i % 9 === 8 }); a += .19; if (i % 3 === 0) play('shoot'); yield .1; } },
    function* (e) { for (let k = 0; k < 4 + e.phase * 2; k++) { const p = near(e.x, e.z), x = p.x + rnd(-1.5, 1.5), z = p.z + rnd(-1.5, 1.5); warn(x, z, 1.9, 1, () => { K.blast(x, z, 2.4, [.8, .4, 1.6], true); play('boom'); for (let i = 0; i < 10; i++) shoot(x, z, i / 10 * TAU, 4); }); play('warn'); yield .5; } yield .6; },
    function* (e) { for (let k = 0; k < 2 + e.phase; k++) { e.jump = 1; const p = near(e.x, e.z), a = rnd(0, TAU); burst(e.x, 1.4, e.z, 30, [.8, .4, 1.6], 9); e.x = Math.max(-8, Math.min(8, p.x + Math.cos(a) * 6)); e.z = Math.max(-8, Math.min(6, p.z + Math.sin(a) * 6)); burst(e.x, 1.4, e.z, 30, [.8, .4, 1.6], 9); play('dash'); yield .5; ring(e, 22, 4.8, { gap: 4, gs: Math.random() * 22 | 0 }); shake(.4); yield .55; } },
    function* (e) { if (G.en.length > 4) return; for (const s of [-1, 1]) spawn(['toad', 'ice', 'drum'][Math.random() * 3 | 0], s * 7, rnd(-4, 3)); yield 1; }
  ];
  const drop = (e, n, r, t, c, k = 8, gap = .3) => (function* () { for (let i = 0; i < n; i++) { const p = near(e.x, e.z), j = i % 3 ? 1 : 0, x = p.x + j * rnd(-4, 4), z = p.z + j * rnd(-4, 4); warn(x, z, r, t, () => { K.blast(x, z, r * 1.25, c, true); play('boom'); shake(.3); for (let q = 0; q < k; q++) shoot(x, z, q / k * TAU + i, 3.9); }); if (i % 2 === 0) play('warn'); yield gap; } yield t * .6; })();
  const ricer = [
    function* (e) { K.bark?.(e, ['칙칙… 폭폭!', '뜸 들이는 중이다!']); e.stop = true; for (let k = 0; k < 3 + e.phase; k++) { e.sq = 1.6; play('steam'); for (let i = 0; i < 6; i++) { ring(e, 7 + e.phase * 2, 4 + i * .25, {}, k * .3 + i * .13); yield .1; } yield .5; } e.stop = false; },
    function* (e) { K.bark?.(e, ['밥풀 맛 좀 봐라!', '한 톨도 남기지 마라!']); for (let k = 0; k < 4 + e.phase; k++) { fan(e, 7 + e.phase * 2, 1.2, 5.4); e.sq = 1; yield .28; fan(e, 6 + e.phase * 2, 1, 4.5); yield .4; } },
    function* (e) { yield* drop(e, 7 + e.phase * 3, 1.5, 1, [1.4, 1.2, .9]); },
    function* (e) { if (G.en.length > 4) return; K.bark?.(e, ['만두야, 나와라!']); for (const s of [-1, 1]) spawn('mandu', s * 7, rnd(-4, 3)); yield 1; }
  ];
  const bear = [
    function* (e) { K.bark?.(e, ['안아 줘!', '왜 도망가?']); for (let k = 0; k < 2 + e.phase; k++) { const a = aim(e); e.stop = true; e.face = a; line(e.x, e.z, a, 12, 3, .8); play('wind'); yield .8; e.dash = { a, v: 16, t: .65 }; yield .68; shake(.6); play('boom'); K.blast(e.x, e.z, 3, [1.4, .9, .5], true); ring(e, 18 + e.phase * 4, 4.4, { gap: 3, gs: Math.random() * 18 | 0 }); yield .45; } e.stop = false; },
    function* (e) { goto(e, 0, -1, 6); yield .8; let a = rnd(0, 6); for (let i = 0; i < 40 + e.phase * 10; i++) { const n = 3 + (e.phase > 1); for (let j = 0; j < n; j++) shoot(e.x, e.z, a + j / n * TAU, 4.6, { p: i % 10 === 9 }); a += Math.sin(i * .16) * .28; e.sq = .5; if (i % 3 === 0) play('toy'); yield .1; } },
    function* (e) { K.bark?.(e, ['태엽이… 끼릭끼릭!']); for (let k = 0; k < 3 + e.phase; k++) { e.jump = 1; yield .5; shake(.5); play('boom'); for (let i = 0; i < 3; i++) { ring(e, 14 + e.phase * 2, 5.6 - i * 1.1, {}, i * .15 + k); } yield .7; } },
    function* (e) { if (G.en.length > 4) return; for (const s of [-1, 1]) spawn('ottugi', s * 7, rnd(-4, 3)); yield 1; }
  ];
  const duck = [
    function* (e) { K.bark?.(e, ['꽥! 귀 뒤도 씻어라!', '꽥꽥! 물 튄다!']); for (let k = 0; k < 4 + e.phase; k++) { const a = aim(e); for (const o of e.phase > 1 ? [-.6, 0, .6] : [-.35, .35]) shoot(e.x, e.z, a + o, 4.6, { r: .85, big: 8 + e.phase * 2, life: 1.3 }); play('bubble'); e.sq = 1.3; yield .65; } },
    function* (e) { goto(e, Math.random() < .5 ? -7 : 7, -4, 9); yield .8; const d = e.x < 0 ? 1 : -1; e.tx = 7 * d; e.ts = 6; for (let i = 0; i < 22 + e.phase * 5; i++) { for (const o of [-.35, 0, .35]) shoot(e.x, e.z, 1.57 + o * (1 + e.phase * .3), 4.8, { w: i % 2 ? .3 : -.3 }); if (i % 3 === 0) play('quack'); yield .12; } },
    function* (e) { for (let k = 0; k < 3 + e.phase; k++) { const h = Math.random() < .5, g = rnd(-6, 6); for (let i = -7; i <= 7; i++) { const u = i * 1.7; if (Math.abs(u - g) < 2.4) continue; const L = Math.sqrt(Math.max(0, 179 - u * u)); h ? shoot(-L, u, 0, 4.6, {}) : shoot(u, -L, 1.57, 4.6, {}); } play('splash'); yield 1.2 - e.phase * .1; } },
    function* (e) { if (G.en.length > 4) return; for (const s of [-1, 1]) spawn('bubble', s * 7, rnd(-4, 3)); yield 1; }
  ];
  const mangtae = [
    function* (e) { K.bark?.(e, ['말 안 듣는 애가 여기 있나?', '망태에 쏙 들어가 볼래?']); for (let k = 0; k < 2 + e.phase; k++) { const p = near(e.x, e.z), a = rnd(0, TAU); burst(e.x, 1.4, e.z, 26, [.6, 1.1, .8], 8); e.x = Math.max(-8, Math.min(8, p.x + Math.cos(a) * 6)); e.z = Math.max(-8, Math.min(6, p.z + Math.sin(a) * 6)); burst(e.x, 1.4, e.z, 26, [.6, 1.1, .8], 8); play('boo'); yield .5; fan(e, 9 + e.phase * 2, 1.6, 5.4); yield .25; fan(e, 8 + e.phase * 2, 1.4, 4.2, { p: k % 2 === 1 }); yield .4; } },
    function* (e) { goto(e, 0, -1, 6); yield .8; e.spin = .5; const d = Math.random() < .5 ? 1 : -1; let a = rnd(0, 6); for (let i = 0; i < 36 + e.phase * 8; i++) { for (let j = 0; j < 5; j++) shoot(e.x, e.z, a + j / 5 * TAU, 3 + (i % 6) * .55); a += d * .13; if (i % 3 === 0) play('shoot'); yield .12; } e.spin = 0; },
    function* (e) { yield* drop(e, 8 + e.phase * 3, 1.4, .95, [.5, 1.2, .8], 6 + e.phase); },
    function* (e) { if (G.en.length > 4) return; K.bark?.(e, ['얘들아, 나와서 놀아라!']); for (const s of [-1, 1]) spawn('ghost', s * 7, rnd(-4, 3)); yield 1; }
  ];
  const king = [
    function* (e) { K.bark?.(e, ['금 나와라 뚝딱!', '은 나와라 뚝딱!']); for (let k = 0; k < 3 + e.phase; k++) { const a = aim(e), n = 4 + e.phase; e.sq = 1.5; for (let i = 1; i <= n; i++) { const x = e.x + Math.cos(a) * i * 2.7, z = e.z + Math.sin(a) * i * 2.7; if (Math.hypot(x, z) > 13) break; warn(x, z, 1.7, .6 + i * .11, () => { K.blast(x, z, 2.3, [1.6, 1, .3], true); play('boom'); shake(.35); for (let q = 0; q < 6; q++) shoot(x, z, q / 6 * TAU, 4.2); }); } play('warn'); yield .85; } },
    function* (e) { K.bark?.(e, ['내 춤을 봐라!']); for (let k = 0; k < 3 + e.phase; k++) { e.jump = 1; yield .5; shake(.8); play('slam'); K.blast(e.x, e.z, 3.4, [1.6, .6, .2], true); ring(e, 26, 5, { gap: 5, gs: Math.random() * 26 | 0 }, k * .1); if (e.phase) ring(e, 14, 3.2, {}, k); yield .55; } },
    function* (e) { goto(e, 0, -2, 6); yield .8; let a = rnd(0, 6), b = -a; for (let i = 0; i < 44 + e.phase * 10; i++) { const n = 3 + (e.phase > 1); for (let j = 0; j < n; j++) shoot(e.x, e.z, a + j / n * TAU, 5); if (i % 3 === 0) for (let j = 0; j < 3; j++) shoot(e.x, e.z, b + j / 3 * TAU, 3.4, { p: i % 6 === 0 }); a += .21; b -= .25; if (i % 3 === 0) play('shoot'); yield .1; } },
    function* (e) { K.bark?.(e, ['떡 주머니 발사!']); for (let k = 0; k < 3 + e.phase; k++) { const a = aim(e); for (const o of [-.5, 0, .5]) shoot(e.x, e.z, a + o, 6.2, { r: .85, big: 9 + e.phase, life: 1.15 }); play('dash'); yield .8; } }
  ];
  const B = { bee, imugi, scare, frost, moon, ricer, bear, duck, mangtae, king };
  function* boss(e) { yield 1.4; let last = -1; for (;;) { const L = B[e.t]; let i; do i = Math.random() * L.length | 0; while (i === last); last = i; yield* L[i](e); goto(e, rnd(-5, 5), rnd(-7, 0), 4); yield rest(e, 1.15); } }
  return e => e.boss ? boss(e) : mob[e.t](e);
}
