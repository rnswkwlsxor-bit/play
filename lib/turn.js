/* 휴대폰 가로·세로 방향. 폰을 세로로 들고 있거나 자동 회전이 잠겨 있어도 게임을 옆으로 눕혀 가로 화면으로 보여 준다.
   가로 모드에서는 이 주소를 안쪽 창으로 한 번 더 열고, 바깥 창이 90도 돌려 준다. 게임 코드는 바뀌지 않는다. */
// 휴대폰·태블릿은 혼자서만 한다. 둘이서는 컴퓨터에서만 보인다
window.__mob = matchMedia('(pointer:coarse)').matches; if (window.__mob) { document.documentElement.classList.add('mob'); document.head.append(Object.assign(document.createElement('style'), { textContent: '.mob [data-m=duo],.mob [data-m=coop],.mob .seg:has([data-m=d]),.mob .seg:has(>#p2){display:none!important}.mob .rt #mode+#han:not([hidden]){grid-column:1/3}.mob #di{grid-column:1/-1!important}' })); }
(() => {
  const ask = document.currentScript.dataset.ask, ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
  let P = null; try { if (parent !== window && parent.__turn) P = parent; } catch { }
  const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700, KEY = 'play.turn' + (ask ? '' : '.' + location.pathname.split('/').slice(-2)[0]), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const row = () => { const w = document.querySelector('#opts .how, #opts .set'); if (!w || !phone) return; const s = el('select'), l = el('label', '', '화면 방향'); s.id = l.htmlFor = 'turnS'; for (const [v, n] of [['land', '가로로 하기' + (ask ? ' (추천)' : '')], ['port', '세로로 하기']]) { const o = el('option', '', n); o.value = v; s.append(o); } s.value = P ? 'land' : 'port'; s.onchange = () => { ls.set(KEY, s.value); (P || window).location.reload(); }; w.prepend(l, s); };

  if (P) { // 안쪽 창: 전체 화면과 바깥으로 나가는 단추를 바깥 창에 맡긴다
    const D = Document.prototype, pd = P.document; Element.prototype.requestFullscreen = function () { return P.__turn.full(); }; if (!pd.documentElement.requestFullscreen) delete Element.prototype.requestFullscreen;
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => pd.fullscreenElement }); document.exitFullscreen = () => pd.exitFullscreen(); pd.addEventListener('fullscreenchange', () => document.dispatchEvent(new Event('fullscreenchange')));
    try { Object.defineProperty(document, 'referrer', { configurable: true, get: () => pd.referrer }); } catch { }
    addEventListener('DOMContentLoaded', () => { row(); document.querySelectorAll('.oth, [onclick*="location.href"]').forEach(b => { b.onclick = () => { P.location.href = '../' + location.search; }; }); }); return;
  }
  const set = ls.get(KEY), TALL = 1.35, up = innerHeight > innerWidth * TALL, // 펼친 폴드폰처럼 거의 네모난 화면은 눕히지 않는다
    bot = navigator.webdriver && !window.__turnTest;
  const go = phone && !bot && set === 'land', quiz = phone && !bot && ask && !set && up;
  if (!go && !quiz) { addEventListener('DOMContentLoaded', row); return; }

  document.write('<plaintext style="display:none">'); // 바깥 창에서는 게임을 읽지 않는다
  addEventListener('DOMContentLoaded', () => {
    const b = document.body; b.replaceChildren(); b.removeAttribute('class'); const css = el('style');
    css.textContent = 'html,body{margin:0;height:100%;overflow:hidden;background:#14224a;overscroll-behavior:none;touch-action:none}iframe{position:fixed;left:0;top:0;border:0;transform-origin:0 0;background:#14224a}.tn{position:fixed;inset:0;overflow:auto;touch-action:pan-y;display:flex;flex-direction:column;align-items:center;gap:14px;padding:max(18px,env(safe-area-inset-top)) 18px max(18px,env(safe-area-inset-bottom));box-sizing:border-box;color:#fff;text-align:center;font:18px/1.5 Jua,system-ui,sans-serif;word-break:keep-all}.tn h1{font:400 30px/1.25 Jua,system-ui,sans-serif;margin:auto 0 0}.tn p{margin:0;color:#dfe8ff}.ph{width:58px;height:100px;border:5px solid #fff;border-radius:14px;box-sizing:border-box;position:relative;animation:tn 2.8s ease-in-out infinite;margin:4px 0}.ph:after{content:"";position:absolute;inset:7px 5px;border-radius:5px;background:#ffd23f}@keyframes tn{0%,20%{transform:rotate(0)}50%,85%{transform:rotate(-90deg)}100%{transform:rotate(0)}}.ex{display:flex;gap:16px;align-items:end;justify-content:center;width:100%}.ex figure{margin:0;font-size:16px}.ex img{display:block;border-radius:10px;border:3px solid #ffffff55;margin-bottom:6px;box-sizing:border-box}.ex .a img{width:78px}.ex .b img{width:min(230px,58vw);border-color:#ffd23f}.ex .b{color:#ffd23f}.tn button{font:inherit;width:min(380px,100%);min-height:54px;border-radius:18px;border:3px solid #0b1638;background:#fff;color:#14224a;font-size:20px}.tn .y{background:#ff4d6a;color:#fff;font-size:26px;min-height:68px}.tn small{font-size:15px;color:#b9c8f0;margin-bottom:auto}@media(prefers-reduced-motion:reduce){.ph{animation:none;transform:rotate(-90deg)}}';
    document.head.append(css);
    const shell = () => { // 돌린 창
      b.replaceChildren(); const f = el('iframe'), u = new URL(location.href); f.allow = 'fullscreen; autoplay; gamepad; screen-wake-lock'; f.title = document.title; let W = 0, H = 0;
      const fit = () => { let typing = false; try { typing = /INPUT/.test(f.contentDocument.activeElement?.tagName); } catch { } const w = innerWidth, h = innerHeight; if (typing && w === W && H) return; W = w; H = h; const t = h > w * TALL; f.style.width = (t ? h : w) + 'px'; f.style.height = (t ? w : h) + 'px'; f.style.transform = t ? `translateX(${w}px) rotate(90deg)` : 'none'; };
      window.__turn = { full: async () => { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); try { await screen.orientation.lock('landscape'); } catch { } fit(); } };
      fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); document.addEventListener('fullscreenchange', () => setTimeout(fit, 120)); f.src = u.href; f.onload = () => f.contentWindow.focus(); b.append(f);
    };
    if (go) return shell();
    const link = el('link'); link.rel = 'stylesheet'; link.href = 'https://fonts.googleapis.com/css2?family=Jua&display=swap'; document.head.append(link);
    const T = el('main', 'tn'), ex = el('div', 'ex'), fig = (c, s, n) => { const g = el('figure', c), i = el('img'); i.src = s; i.alt = ''; g.append(i, el('figcaption', '', n)); return g; }, y = el('button', 'y', '가로로 하기 (추천)'), n = el('button', '', '세로로 하기');
    ex.append(fig('a', 'turn_p.jpg', '세로'), fig('b', 'turn_l.jpg', '가로: 훨씬 넓어요')); y.onclick = () => { ls.set(KEY, 'land'); shell(); }; n.onclick = () => { ls.set(KEY, 'port'); location.reload(); };
    T.append(el('h1', '', '휴대폰을 가로로 눕혀 주세요'), el('div', 'ph'), el('p', '', '가로 모드로 하는 걸 추천드려요. 화면 회전이 잠겨 있어도 돼요.'), ex, y, n, el('small', '', '나중에 설정에서 바꿀 수 있어요')); b.append(T);
  }, { once: true });
})();
