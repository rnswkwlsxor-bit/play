// 모든 소리는 실시간 합성. 가야금풍 뜯는 소리, 북, 피리로 계절별 곡을 연주한다.
let C, master, mus, sfx, comp, plucks = new Map(), step = 0, next = 0, song = 0, boss = false, timer, noiseBuf, vol = { m: .6, s: .8 };
const SC = [[0, 2, 5, 7, 9], [0, 3, 5, 7, 10], [0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 1, 5, 7, 8]], ROOT = [62, 57, 59, 55, 52], BPM = [104, 96, 118, 100, 112];
const _ = null, TUNE = [
  [4, _, 5, 6, _, 5, 4, _, 7, _, 6, 5, 4, _, 2, _, 4, _, 5, 6, _, 8, 7, _, 6, 5, _, 4, 5, _, _, _],
  [2, _, _, 4, 5, _, 4, _, 7, _, _, 5, 4, _, 2, _, 0, _, 2, _, 4, _, 5, 4, 2, _, _, 1, 2, _, _, _],
  [5, 5, _, 7, 5, _, 4, 2, 4, _, 5, _, 7, 8, 7, _, 9, _, 8, 7, 5, _, 7, _, 5, 4, 2, 4, 5, _, _, _],
  [7, _, _, _, 5, _, 4, _, 5, _, _, 7, 9, _, _, _, 8, _, 7, _, 5, _, 4, 5, 2, _, _, _, 4, _, _, _],
  [0, _, _, 1, 2, _, 4, _, 3, _, 2, _, 1, _, _, _, 0, _, 2, _, 4, _, 5, 4, 3, _, 1, _, 0, _, _, _]
];
const hz = m => 440 * 2 ** ((m - 69) / 12), note = (s, d) => ROOT[s] + SC[s][((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
export function start() {
  if (C) { C.state === 'suspended' && C.resume(); return; }
  try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(C.destination);
  master = C.createGain(); master.connect(comp); mus = C.createGain(); sfx = C.createGain(); mus.connect(master); sfx.connect(master); volume(vol.m, vol.s);
  noiseBuf = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  next = C.currentTime + .1; timer = setInterval(tick, 40);
}
export function volume(m, s) { vol = { m, s }; if (!C) return; mus.gain.value = m * .5; sfx.gain.value = s * .75; }
export function pause(p) { if (C) p ? C.suspend() : C.resume(); }
export function setSong(i, b) { song = i; if (b !== boss) step = 0; boss = b; }
function pluckBuf(f) {
  const k = Math.round(f); if (plucks.has(k)) return plucks.get(k); const sr = C.sampleRate, n = sr * 1.1 | 0, b = C.createBuffer(1, n, sr), d = b.getChannelData(0), P = sr / f | 0, r = new Float32Array(P);
  let l = 0; for (let i = 0; i < P; i++) { const w = Math.random() * 2 - 1; r[i] = l = l * .45 + w * .55; } for (let i = 0; i < n; i++) { const a = i % P, c = r[a]; d[i] = c * Math.min(1, (n - i) / 3000); r[a] = (c + r[(a + 1) % P]) * .4975; } plucks.set(k, b); return b;
}
function pluck(m, t, v) { const s = C.createBufferSource(), g = C.createGain(); s.buffer = pluckBuf(hz(m)); g.gain.value = v; s.connect(g).connect(mus); s.start(t); }
function flute(m, t, dur, v) { const o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain(), f = hz(m); o.type = 'triangle'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .07); l.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .012, t + dur * .7); l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setTargetAtTime(0, t + dur * .75, .09); o.connect(g).connect(mus); o.start(t); l.start(t); o.stop(t + dur + .4); l.stop(t + dur + .4); }
function tone(f0, f1, d, v, type = 'sine', t = C.currentTime, out = sfx) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function noise(d, f, q, v, t = C.currentTime, out = sfx, type = 'bandpass', f1) { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .5, d + .05); }
function tick() {
  if (C.state !== 'running') return; if (next < C.currentTime - .3) next = C.currentTime + .05;
  while (next < C.currentTime + .14) {
    const s = song, k = step % 32, bar = Math.floor(step / 32), sp = 60 / (BPM[s] * (boss ? 1.22 : 1)) / 4, t = next, T = TUNE[s], n = T[(k + (bar % 4 === 3 ? 16 : 0)) % 32];
    if (n !== _) { pluck(note(s, n), t, .42); if (boss || bar % 2) { let l = 1; while (l < 4 && T[(k + l) % 32] === _) l++; flute(note(s, n) + 12, t, sp * l, boss ? .085 : .06); } }
    if (k % 8 === 0) pluck(note(s, [0, 3, 2, 4][(k >> 3) % 4] - 5), t, .55); if (k % 4 === 2) pluck(note(s, [0, 2, 1, 3][k >> 3] + 2), t, .16);
    const D = boss ? 'x..xx.x.x.x.xx.x' : 'x.....x...x.x...', h = boss ? '.xx..x.x.x.x..x.' : '....x..x....x..x'; if (D[k % 16] === 'x') { tone(boss ? 135 : 112, 46, .24, boss ? .55 : .36, 'sine', t, mus); noise(.04, 420, 1, .16, t, mus); } if (h[k % 16] === 'x') noise(.06, 1900, 3, .16, t, mus);
    if (boss && k % 16 === 0) { tone(note(s, -5) * 0 + hz(note(s, -5)), hz(note(s, -5)) * .995, sp * 14, .1, 'sawtooth', t, mus); } if (boss && k === 0 && bar % 2 === 0) { noise(1.2, 5200, .8, .12, t, mus); tone(410, 395, 1.3, .07, 'square', t, mus); }
    next += sp; step++;
  }
}
const last = {};
const F = {
  eat(p) { tone(260 + p * 45, 620 + p * 60, .09, .3); }, perfect() { tone(880, 1320, .16, .22, 'triangle'); tone(1320, 1980, .22, .16, 'triangle', C.currentTime + .06); }, inhale() { noise(.35, 500, 1.2, .3, undefined, sfx, 'bandpass', 1700); },
  spit(p) { noise(.22, 1600, .8, .35, undefined, sfx, 'bandpass', 300); tone(320, 90, .2, .3 + p * .01, 'triangle'); }, mega() { tone(200, 45, .5, .6, 'sawtooth'); noise(.5, 900, .6, .5, undefined, sfx, 'lowpass', 120); },
  hit() { tone(300, 120, .07, .16, 'square'); }, boom() { noise(.35, 700, .5, .4, undefined, sfx, 'lowpass', 90); tone(120, 40, .3, .35); }, kill() { tone(520, 1040, .09, .16, 'square'); noise(.18, 1200, .7, .25); }, hurt() { tone(220, 70, .3, .5, 'sawtooth'); noise(.2, 300, .8, .4); }, dash() { noise(.18, 2600, .9, .22, undefined, sfx, 'bandpass', 700); },
  shoot() { tone(700, 420, .06, .05, 'triangle'); }, coin() { tone(1250, 1260, .05, .07, 'square'); tone(1680, 1690, .11, .06, 'square', C.currentTime + .05); }, heal() { [0, 4, 7, 12].forEach((n, i) => tone(hz(72 + n), hz(72 + n), .22, .16, 'triangle', C.currentTime + i * .06)); },
  ult() { tone(90, 700, .75, .4, 'sawtooth'); noise(.8, 300, .8, .3, undefined, sfx, 'bandpass', 3500); }, slam() { tone(150, 28, 1, .9); noise(1, 1800, .4, .8, undefined, sfx, 'lowpass', 60);[0, 5, 9, 12, 17].forEach((n, i) => tone(hz(74 + n), hz(74 + n), .5, .13, 'triangle', C.currentTime + .1 + i * .06)); },
  clang() { tone(1900, 1500, .28, .16, 'triangle'); tone(2750, 2600, .2, .09, 'square'); noise(.06, 3500, 1, .3); }, clank() { tone(420, 180, .12, .28, 'square'); noise(.12, 900, .8, .3); }, whistle() { tone(1500, 420, .7, .1, 'triangle'); }, pick() { tone(400, 800, .1, .2, 'square'); tone(800, 1200, .12, .15, 'square', C.currentTime + .08); }, throw() { noise(.25, 700, .8, .35, undefined, sfx, 'bandpass', 2600); tone(260, 700, .2, .2); }, grow() { tone(90, 420, .7, .5, 'sawtooth');[0, 4, 7, 12].forEach((n, i) => tone(hz(60 + n), hz(60 + n), .2, .16, 'square', C.currentTime + i * .09)); }, shrink() { tone(500, 140, .4, .25, 'triangle'); }, stomp() { tone(95, 32, .22, .7); noise(.12, 250, .7, .35); }, wind() { noise(.7, 600, .6, .28, undefined, sfx, 'bandpass', 1400); }, vac() { tone(210, 330, .55, .12, 'sawtooth'); noise(.55, 1200, .8, .22); }, toast() { tone(500, 1100, .09, .2, 'triangle'); }, buzz() { tone(120, 122, .22, .14, 'sawtooth'); }, ding() { tone(2093, 2093, .9, .3); tone(4186, 4186, .5, .08); },
  fuse() { tone(70, 900, .9, .4, 'sawtooth'); noise(1, 300, .7, .45, undefined, sfx, 'bandpass', 5200); [0, 7, 12, 16, 19, 24].forEach((n, i) => tone(hz(62 + n), hz(62 + n), .7, .15, 'square', C.currentTime + .3 + i * .07)); tone(120, 30, .9, .8, 'sine', C.currentTime + .75); }, roar() { tone(160, 60, .7, .4, 'sawtooth'); noise(.7, 500, .6, .5, undefined, sfx, 'lowpass', 120); }, bolt() { noise(.25, 5200, .8, .45, undefined, sfx, 'bandpass', 700); tone(90, 34, .4, .5); }, ice() { [0, 4, 9, 14].forEach((n, i) => tone(hz(88 + n), hz(88 + n), .3, .09, 'triangle', C.currentTime + i * .03)); }, boing() { tone(180, 620, .16, .3); tone(620, 260, .16, .2, 'sine', C.currentTime + .1); }, gate() { tone(300, 1500, .22, .2, 'triangle'); }, ember() { [0, 5, 12].forEach((n, i) => tone(hz(76 + n), hz(76 + n), .2, .16, 'triangle', C.currentTime + i * .05)); }, star() { [0, 7, 12].forEach((n, i) => tone(hz(79 + n), hz(79 + n), .4, .18, 'triangle', C.currentTime + i * .05)); }, tick() { tone(740, 720, .03, .06, 'square'); },
  fart() { const t = C.currentTime; for (let i = 0; i < 9; i++) { tone(125 - i * 5 + Math.random() * 26, 62, .11, .42, 'sawtooth', t + i * .1); noise(.09, 240, 1.5, .3, t + i * .1); } }, hic() { tone(330, 960, .1, .34, 'triangle'); tone(960, 420, .07, .2, 'triangle', C.currentTime + .1); }, slap() { noise(.1, 1300, .8, .6); tone(240, 90, .14, .4); }, vroom() { const t = C.currentTime; for (let i = 0; i < 4; i++) tone(70 + i * 12, 170 + i * 30, .42, .26, 'sawtooth', t + i * .4); tone(880, 880, .12, .16, 'square', t); tone(880, 880, .2, .16, 'square', t + .18); }, nag(k) { const t = C.currentTime; for (let i = 0; i < 5; i++) { const f = 420 + k * 70 + (i % 2) * 150 + i * 24; tone(f, f * .82, .085, .22, 'square', t + i * .085); } }, stop() { tone(1200, 60, .7, .35, 'sawtooth'); tone(1568, 1568, .1, .2, 'square'); },
  ui() { tone(620, 820, .06, .12, 'triangle'); }, card() { [0, 5, 9].forEach((n, i) => tone(hz(69 + n), hz(69 + n), .3, .16, 'triangle', C.currentTime + i * .07)); }, gong() { tone(196, 190, 1.8, .35); tone(293, 288, 1.5, .18); noise(.5, 2400, 1, .1); }, warn() { tone(520, 500, .12, .1, 'square'); }, win() { [0, 2, 5, 7, 9, 12, 14, 17].forEach((n, i) => tone(hz(69 + n), hz(69 + n), .45, .18, 'triangle', C.currentTime + i * .11)); }, lose() { [9, 7, 5, 2, 0].forEach((n, i) => tone(hz(60 + n), hz(59 + n), .5, .2, 'triangle', C.currentTime + i * .16)); }
};
const GAP = { clang: .06, stomp: .2, clank: .08, hit: .045, shoot: .05, coin: .05, eat: .03, kill: .05, boom: .08 };
export function play(n, a = 0) { if (!C || C.state !== 'running' || !vol.s) return; const t = C.currentTime; if (t - (last[n] || -1) < (GAP[n] || 0)) return; last[n] = t; F[n]?.(a); }
