/* 끝없는 도전. 한 바퀴(판 넷) = 무리 셋 + 우두머리. 갈수록 빨라지고 단단해지고 아파진다. */
import { DIFF, POOL, BOSS, EN } from './data.js';
const R = [
  { m: 0, b: 'bee', p: POOL[0], g: {}, sky: [], dis: [] },
  { m: 1, b: 'imugi', p: POOL[1], g: { pud: 2 }, sky: [], dis: [] },
  { m: 2, b: 'scare', p: POOL[2], g: { bump: 2 }, sky: [], dis: [] },
  { m: 3, b: 'frost', p: POOL[3], g: { icicle: .6 }, sky: [], dis: [] },
  { m: 5, b: 'ricer', p: ['mandu', 'spark', 'stone', 'ottugi', 'toad'], g: { vent: 3 }, sky: ['hail'], dis: ['quake'] },
  { m: 13, b: 'bear', p: ['ottugi', 'kite', 'drum', 'mandu', 'mushroom'], g: { swing: 2, bump: 2 }, sky: ['bolt'], dis: ['quake'] },
  { m: 7, b: 'duck', p: ['bubble', 'ice', 'toad', 'mandu', 'drum'], g: { pud: 3, whirl: 1 }, sky: ['bolt', 'hail'], dis: ['flood'] },
  { m: 11, b: 'mangtae', p: ['spark', 'stone', 'kite', 'ottugi', 'drum'], g: { car: 1 }, sky: ['bolt'], dis: ['dark', 'quake'] },
  { m: 8, b: 'moon', p: ['ghost', 'lantern', 'toad', 'ice', 'spark'], g: { gate: 1, rock: 'four' }, sky: ['bolt', 'cane'], dis: ['dark'] },
  { m: 14, b: 'bear', p: ['mandu', 'ottugi', 'bubble', 'drum', 'spark'], g: { belt: 2 }, sky: ['hail', 'cane'], dis: ['quake'] },
  { m: 9, b: 'king', p: ['spark', 'stone', 'drum', 'ghost', 'ottugi'], g: { vent: 4, roll: .7 }, sky: ['meteor'], dis: ['lava', 'quake'] },
  { m: 15, b: 'frost', p: ['ice', 'mandu', 'kite', 'ottugi', 'drum'], g: { icicle: 1, bump: 2 }, sky: ['hail', 'meteor'], dis: ['snow'] },
  { m: 12, b: 'mangtae', p: ['ghost', 'spark', 'toad', 'drum', 'stone'], g: { train: 1 }, sky: ['bolt', 'meteor'], dis: ['dark', 'quake'] },
  { m: 10, b: 'king', p: ['bubble', 'kite', 'ghost', 'ice', 'drum'], g: { gate: 2, bolt: .5 }, sky: ['bolt', 'cane', 'meteor'], dis: ['snow'] },
  { m: 6, b: 'bear', p: ['ottugi', 'drum', 'mandu', 'spark', 'ghost'], g: { swing: 1, roll: .7 }, sky: ['meteor', 'hail'], dis: ['quake', 'dark'] },
  { m: 4, b: 'moon', p: ['ice', 'drum', 'ghost', 'stone', 'spark'], g: { gate: 1, vent: 3 }, sky: ['meteor', 'bolt', 'hail'], dis: ['dark', 'lava', 'quake', 'snow', 'flood'] }
];
const SLOW = { kid: 1.7, easy: 1.35, normal: 1.75, hot: 1.9 }, BHP = [1250, 2500, 4600, 7600];
export const round = r => { const o = R[r % R.length]; return { ...o, pool: o.p, t: 'kill', s: 0, c: Math.min(9, Math.max(0, r - 3)) }; };
/* 바퀴 r 에서의 난이도: 다섯째 바퀴부터 계속 오른다. 끝이 없다 */
export function tune(dk, r) {
  const d = DIFF[dk], x = Math.max(0, r - (dk === 'kid' ? 3 : 1)) * SLOW[dk];
  return { ...d, x, spd: d.spd * (1 + Math.min(2, x * .06)), rate: d.rate * Math.max(.25, .925 ** x), hk: r < 4 ? 1 + r * .5 : 2.5 * 1.19 ** (r - 3), bh: (r < 4 ? BHP[r] : BHP[3] * 1.18 ** (r - 3)) / 1, n: d.n, hit: 1 + Math.floor(x / 4), px: Math.min(.6, Math.max(0, x - 1) * (dk === 'kid' ? .02 : .035)) };
}
export const boss = (r, dk) => { const o = R[r % R.length]; return { ...BOSS.find(b => b.t === o.b), hp: tune(dk, r).bh }; };
/* 무리 만들기 */
export function pack(r, w, dk, two) {
  const P = R[r % R.length].p, x = Math.max(0, r - 3), s = Math.min(3, r); let b = (5 + w * 2.8 + s * 4 + Math.min(26, x * 2.2)) * (dk === 'kid' ? 1.2 : dk === 'easy' ? 2 : 2.3) * (two ? 1.35 : 1); const pool = P.slice(0, s ? 2 + w + (s > 1) : w + 1), L = [pool[0]]; if (w) L.length = 0; else b -= EN[pool[0]].cost;
  while (b > .9) { const t = pool[Math.random() * pool.length | 0]; L.push(t); b -= EN[t].cost; } const el = w === 2 ? 1 + (x > 2) + (x > 7) : x > 5 ? 1 : 0; for (let i = 0; i < el; i++) L.push([P[(Math.random() * 2) | 0], true]);
  const per = 3 + (s > 0) + (s > 2) + (two ? 1 : 0) + Math.min(4, x / 2.5 | 0), q = []; for (let i = 0; i < L.length; i += per) q.push({ dl: i ? Math.max(4.5, 9 - x * .45) : .5, L: L.slice(i, i + per).map(t => Array.isArray(t) ? t : [t]) }); return q;
}
