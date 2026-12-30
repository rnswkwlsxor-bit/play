/* 손가락 조작 그림 설명 + 눌림이 풀리지 않는 문제 막기.
   처음 시작할 때, 그리고 한 손·두 손을 바꿀 때 무엇을 하면 되고 무엇이 저절로 되는지 보여 준다 */
(() => {
  const g = location.pathname.split('/').filter(Boolean).filter(s => !/\.html$/.test(s)).pop(), D = {
    kkulkkeok: {
      1: { a: [['drag', '화면 아무 데나 끌기', '도깨비가 걸어가요'], ['tap', '화면 톡 치기', '데굴 굴러서 보라 가시탄을 피해요']], z: ['주황 탄을 꿀꺽 삼키고 되쏘기', '물건은 다가가면 줍고, 적이 있으면 저절로 던져요', '위험해지면 필살기'], n: '물건과 필살기를 원할 때 직접 쓰고 싶으면 “두 손”을 고르세요' },
      2: { a: [['drag', '왼손: 화면 끌기', '도깨비가 걸어가요'], ['#ff6b35', '꿀꺽', '꾹 누르면 탄을 삼키고, 떼면 되쏴요', 1], ['#2aa894', '구르기', '보라 가시탄을 피해요'], ['#8a4fd8', '던지기', '물건에 다가가 주우면 단추가 생겨요. 누르면 던져요'], ['#d99213', '필살', '화면의 탄을 몽땅 금화로 바꿔요']] }
    },
    bureung: {
      1: { a: [['drag', '화면을 옆으로 끌기', '카트가 그쪽으로 돌아요'], ['tap', '화면 톡 치기', '가지고 있는 아이템을 써요']], z: ['앞으로 달리기', '크게 돌 때 드리프트'], n: '아이용과 쉬움에서는 아이템도 조금 뒤에 저절로 써요' },
      2: { a: [['slide', '왼손: ◀ ▶ 막대', '누른 쪽으로 카트가 돌아요'], ['#ff4d6a', '드리프트', '돌면서 꾹 눌렀다 떼면 부스터!', 1], ['#fff', '아이템', '노란 상자를 먹으면 그림이 나와요. 누르면 써요']], z: ['앞으로 달리기'] }
    },
    tongtong: {
      1: { a: [['drag', '화면을 옆으로 끌기', '배가 그쪽으로 돌아요'], ['tap', '화면 톡 치기', '가지고 있는 아이템을 써요']], z: ['앞으로 달리기', '크게 돌 때 드리프트'], n: '아이용과 쉬움에서는 아이템도 조금 뒤에 저절로 써요' },
      2: { a: [['slide', '왼손: ◀ ▶ 막대', '누른 쪽으로 배가 돌아요'], ['#ff4d6a', '드리프트', '돌면서 꾹 눌렀다 떼면 부스터!', 1], ['#fff', '아이템', '노란 상자를 먹으면 그림이 나와요. 누르면 써요']], z: ['앞으로 달리기'] }
    },
    gyeok: {
      1: { a: [['tap', '톡톡 치기', '다가가서 때려요'], ['swipe', '쓸기', '앞은 돌진, 위는 점프, 아래는 띄우기, 뒤는 막기'], ['hold', '꾹 눌렀다 떼기', '필살기!']], z: ['상대에게 다가가기', '떨어지는 물건은 닿으면 바로 써져요'] },
      2: { a: [['drag', '왼손: 화면 끌기', '걷기, 위는 점프, 아래는 숙이기, 뒤는 막기'], ['#ff4f6d', '주먹', '빠른 공격'], ['#3f8df5', '발', '센 공격'], ['#8a5af0', '필살', '줄이 가득 차면 더 큰 필살기'], ['#ff9a2a', '잡기', '막고만 있는 상대를 메쳐요']], z: ['떨어지는 물건은 닿으면 바로 써져요'] }
    },
    chukgu: {
      1: { a: [['drag', '화면 끌기', '선수가 달려요'], ['tap', '화면 톡 치기', '공이 있으면 슛이나 패스, 없으면 태클']], z: ['가만히 있어도 공을 따라가요', '필살 줄이 차면 톡 칠 때 필살 슛', '물건은 밟으면 바로 써져요'] },
      2: { a: [['drag', '왼손: 화면 끌기', '선수가 달려요'], ['#ff4f6d', '슛', '오래 누를수록 세게! 공이 없으면 뺏기', 1], ['#3f8df5', '패스', '공이 없으면 선수 바꾸기'], ['#8a5af0', '필살', '줄이 가득 차고 공이 있을 때'], ['#16b978', '재주', '동물마다 다른 기술. 조금 뒤에 다시 써요']], z: ['물건은 밟으면 바로 써져요'] }
    },
    daepo: { 1: { a: [['pull', '뒤로 당겼다 놓기', '새총처럼 날아가요. 많이 당길수록 멀리!'], ['#fff', '◀ ▶', '내 자리를 옮겨요'], ['#ffd23f', '무기', '아래 단추로 골라요. 무지개색은 필살기!']], z: ['가끔 첫째 무기가 냉장고나 소파로 바뀌어요. 그 차례에 바로 쏘면 돼요'], n: '아이용은 맞히고 싶은 곳을 톡 치기만 하면 돼요' } },
    daerong: { 1: { a: [['drag', '화면 끌기', '비행기가 따라 움직여요'], ['tap', '톡 치기', '돌진이 가득 찼을 때 앞을 다 부숴요'], ['#ffd23f', '돌진', '오른쪽 아래 단추를 눌러도 돼요']], z: ['앞으로 날기', '친구와 물건은 닿으면 바로 얻어요'] } },
    kkwaek: { 1: { a: [['drag', '화면 끌기', '오리가 걸어가요'], ['tap', '톡 치기', '블랙홀이 가득 찼을 때 도깨비를 다 빨아들여요'], ['#ffb04a', '블랙홀', '오른쪽 아래 단추를 눌러도 돼요']], z: ['물총 쏘기', '열매와 물건은 닿으면 바로 써져요'] } }
  }[g]; if (!D) return;
  const $ = s => document.querySelector(s), SEG = '#hand,#han,#ha', two = !!D[2], KEY = g + '.ctl', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, put = m => { try { localStorage.setItem(KEY, JSON.stringify({ ...get(), [m]: 1 })); } catch { } };
  const touch = () => document.body.classList.contains('touch'), mode = () => two ? +($(SEG)?.querySelector('[aria-pressed=true]')?.dataset.o || 2) : 1, el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const css = el('style'); css.textContent = `body:not(.touch) #ctB{display:none!important}.ct{position:fixed;inset:0;z-index:60;display:flex;overflow:auto;background:#0b1c4ac8;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));font-family:Jua,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#14224a;word-break:keep-all;text-shadow:none;-webkit-user-select:none;user-select:none}
.ct>div{margin:auto;width:min(640px,100%);background:#fffbe9;border:4px solid #14224a;border-radius:24px;box-shadow:0 7px 0 #14224a;padding:14px 18px 16px}.ct h2{font:400 clamp(25px,6vw,34px)/1.15 "Black Han Sans",Jua,sans-serif;margin:0 0 10px;text-align:center;color:#14224a}
.ct ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:8px}.ct li{display:grid;grid-template-columns:72px 1fr;gap:0 12px;align-items:center;background:#fff;border:3px solid #14224a;border-radius:16px;padding:7px 10px;min-height:76px;line-height:1.3;font-size:16px}.ct li b{display:block;font-weight:400;font-size:19px;color:#d81f45}
.ct .ct-g{position:relative;width:72px;height:58px;display:grid;place-items:center}.ct .ct-g i{font-style:normal;font-size:36px;line-height:1;position:relative}.ct .ct-c{width:58px;height:58px;border-radius:50%;border:3px solid #14224a;display:grid;place-items:center;font-size:14px;line-height:1;color:#fff;box-shadow:0 3px 0 #14224a}.ct .ct-c.ct-k{color:#14224a}.ct .ct-h .ct-c{animation:cth 1.6s infinite}
.ct .ct-g u{position:absolute;left:50%;top:26%;width:44px;height:44px;margin:-22px;border-radius:50%;border:4px solid #ff8a1f;opacity:0}.ct .ct-drag i{animation:ctd 1.8s ease-in-out infinite}.ct .ct-slide i{animation:cts 1.8s ease-in-out infinite}.ct .ct-tap i,.ct .ct-hold i{animation:ctt 1.2s infinite}.ct .ct-tap u{animation:ctr 1.2s infinite}.ct .ct-hold i{animation:cth 2s infinite}.ct .ct-hold u{animation:ctr 2s .5s infinite}.ct .ct-swipe i{animation:ctw 1.4s infinite}.ct .ct-pull i{animation:ctp 1.9s infinite}
.ct .ct-z{background:#dff5e4;border:3px solid #1f8a4c;border-radius:16px;padding:8px 14px;margin-top:9px;font-size:16px;line-height:1.45}.ct .ct-z b{font-weight:400;color:#14703c;font-size:18px}.ct .ct-z span{display:block}.ct .ct-z span:before{content:"✓ ";color:#1f8a4c}.ct p{margin:8px 2px 0;font-size:15px;line-height:1.4;text-align:center}
.ct button{display:block;width:100%;margin-top:11px;min-height:56px;border:4px solid #14224a;border-radius:18px;background:#ff3f5c;color:#fff;font:400 26px/1 "Black Han Sans",Jua,sans-serif;box-shadow:0 5px 0 #14224a}.ct button:active{transform:translateY(4px);box-shadow:none}
@keyframes ctd{0%,100%{transform:translate(-13px,3px)}50%{transform:translate(13px,-5px)}}@keyframes cts{0%,100%{transform:translateX(-17px)}50%{transform:translateX(17px)}}@keyframes ctt{0%,60%,100%{transform:none}30%{transform:scale(.78)}}@keyframes cth{0%,100%{transform:none}25%,75%{transform:scale(.8)}}@keyframes ctr{0%,25%{opacity:0;transform:scale(.3)}35%{opacity:1}80%,100%{opacity:0;transform:scale(1.3)}}@keyframes ctw{0%{transform:translateX(-18px);opacity:0}25%,70%{opacity:1}100%{transform:translateX(18px);opacity:0}}@keyframes ctp{0%{transform:translate(12px,-8px)}60%{transform:translate(-14px,9px)}75%,100%{transform:translate(-14px,9px);opacity:0}}
@media(max-height:480px){.ct>div{width:min(780px,100%);padding:8px 14px 12px}.ct h2{font-size:23px;margin-bottom:6px}.ct ul{grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:6px}.ct li{min-height:58px;padding:3px 8px;grid-template-columns:54px 1fr;gap:0 8px;font-size:14.5px}.ct li b{font-size:17px}.ct .ct-g{width:54px;height:48px}.ct .ct-g i{font-size:29px}.ct .ct-c{width:48px;height:48px;font-size:12px}.ct .ct-z{padding:4px 12px;margin-top:6px;font-size:14.5px}.ct .ct-z b{font-size:16px;margin-right:6px}.ct .ct-z span{display:inline-block;margin-right:12px}.ct p{font-size:14px;margin-top:4px}.ct button{min-height:44px;margin-top:7px;font-size:22px}}
@media(prefers-reduced-motion:reduce){.ct *{animation:none!important}}`; document.head.append(css);
  let box = null; const close = () => { box?.remove(); box = null; };
  function open(m, label, cb) {
    close(); const d = D[m] || D[1]; put(m); box = el('div', 'ct'); box.setAttribute('role', 'dialog'); const w = el('div', '', `<h2>${two ? (m === 1 ? '한 손으로 하는 법' : '두 손으로 하는 법') : '손가락으로 하는 법'}</h2><ul>${d.a.map(([k, n, t, h]) => `<li><span class="ct-g ${k[0] === '#' ? h ? 'ct-h' : '' : 'ct-' + k}">${k[0] === '#' ? `<span class="ct-c${/fff$|ffd23f|ffb0/.test(k) ? ' ct-k' : ''}" style="background:${k}">${n}</span>` : '<u></u><i>👆</i>'}</span><span><b>${n}</b>${t}</span></li>`).join('')}</ul>${d.z ? `<div class="ct-z"><b>저절로 되는 것</b>${d.z.map(s => `<span>${s}</span>`).join('')}</div>` : ''}${d.n ? `<p>${d.n}</p>` : ''}`), b = el('button', '', label); b.type = 'button'; w.append(b); box.append(w); document.body.append(box);
    b.addEventListener('click', () => { close(); cb?.(); }); b.focus({ preventScroll: true });
  }
  let pass = false; const bot = navigator.webdriver && !window.__ctlTest;
  addEventListener('click', e => { // 처음 시작할 때 한 번
    const b = e.target.closest?.('#go,#taleB,#tale'); if (!b || b.disabled || pass || bot || !touch() || (two && $(SEG)?.hidden)) return; if (b.id === 'go' && /데려오기|더$/.test(b.textContent)) return; const m = mode(); if (get()[m]) return;
    e.stopImmediatePropagation(); e.preventDefault(); open(m, '알겠어요, 시작!', () => { pass = true; try { b.click(); } finally { pass = false; } });
  }, true);
  addEventListener('click', e => { const b = e.target.closest?.('[data-o]'); if (!b || !b.closest(SEG) || !touch()) return; const o = +b.dataset.o; setTimeout(() => { const m = mode(); if (m !== o) { open(m, '알겠어요'); box.querySelector('h2').textContent = '아이용은 한 손으로 해요'; } else open(m, '알겠어요'); }, 0); }, true);
  { const q = $('#pause .col #quit'); if (q) { const b = el('button', '', '손가락 조작 보기'); b.type = 'button'; b.id = 'ctB'; b.addEventListener('click', () => open(mode(), '알겠어요')); q.before(b); } }
  window.ctl = { open, mode };

  /* 접거나 펴는 중, 전화, 알림 때문에 손을 뗀 신호가 사라지면 단추가 눌린 채 굳는다. 그런 손가락은 여기서 떼어 준다 */
  const on = new Map(), off = keep => { for (const [id, t] of [...on]) if (id !== keep) { on.delete(id); (t.isConnected ? t : window).dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true })); } };
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (e.isPrimary) off(e.pointerId); on.set(e.pointerId, e.target); }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => on.delete(e.pointerId), true);
  let W = innerWidth, H = innerHeight; addEventListener('resize', () => { const w = innerWidth, h = innerHeight; if (Math.abs(w - W) > W * .12 || Math.abs(h - H) > H * .25) off(); W = w; H = h; }); addEventListener('blur', () => off()); document.addEventListener('visibilitychange', () => { if (document.hidden) off(); });
})();
