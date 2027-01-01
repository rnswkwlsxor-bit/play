/* 접속 수와 반응 집계. 이름·연락처는 다루지 않는다. 실패해도 게임에는 영향이 없다. */
(() => {
  const me = document.currentScript, page = me.dataset.page, URL_ = 'https://apple-play.goatcounter.com/count';
  const q = new URLSearchParams(location.search), ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  // ?me=1 로 한 번 열면 이 기기는 세지 않는다 (?me=0 으로 되돌림)
  if (q.has('me')) ls.set('play.skip', q.get('me') === '0' ? '' : '1');
  const from = (q.get('from') || '').slice(0, 30), off = !window.__visitTest && (navigator.webdriver || /^(localhost|127\.)/.test(location.hostname)) || ls.get('play.skip') === '1';
  const send = (path, title, event) => {
    if (off) return;
    try {
      const p = new URLSearchParams({ p: path, t: title, r: from || document.referrer, s: screen.width, b: 0, rnd: Math.random().toString(36).slice(2, 7) }); if (event) p.set('e', 'true');
      const u = `${URL_}?${p}`; if (!navigator.sendBeacon?.(u)) new Image().src = u;
    } catch {}
  };
  const name = document.title, tag = me.dataset.name;
  const first = () => send(page, name); if (document.visibilityState === 'visible') first(); else document.addEventListener('visibilitychange', first, { once: true });
  // 첫 화면에서 게임으로 넘어갈 때 출처를 이어 준다
  if (from) addEventListener('DOMContentLoaded', () => document.querySelectorAll('main a').forEach(a => a.href += `?from=${encodeURIComponent(from)}`));
  let row;
  window.visit = {
    hit: what => { if (what === '시작') window.visit.t0 = Date.now(); send(`${tag}-${what}`, `${name}: ${what}`, true); },
    ask() {
      const col = document.querySelector('#over .col'); if (!col) return;
      const ak = tag + '.ask', an = (+ls.get(ak) || 0) + 1; ls.set(ak, an); if (an % 4 !== 1) { row?.remove(); row = null; return; } // 네 판에 한 번만 묻는다
      if (!row) {
        const css = document.createElement('style'); css.textContent = '#react{margin:14px 0 4px;text-align:center;font-size:16px}#react div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:6px}#react button{padding:6px 2px;min-height:44px;font-size:15px}'; document.head.append(css);
        row = document.createElement('div'); row.id = 'react'; col.before(row);
        row.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; window.visit.hit('반응-' + b.textContent); row.textContent = '고맙습니다!'; });
      }
      row.innerHTML = '어땠어요?<div>' + ['재밌어요', '어려워요', '쉬워요', '끊겨요'].map(x => `<button type="button">${x}</button>`).join('') + '</div>';
    }
  };
})();
