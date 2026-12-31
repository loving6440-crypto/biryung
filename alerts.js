/* 秘靈 · 비령 — 어느 화면에서나 보이는 알림(V.01-73)
 * 도깨비들의 터(일행 대화)의 새 말 · 낮새들의 터 내 글에 달린 새 댓글을, 수업 · 전투 · 개척 등 무엇을 하고 있든 화면 아래에 띄워 둔다.
 * 누르면 그 대화가 열리고, 읽거나 ✕ 를 누를 때까지 남는다. 새로 늘었을 때는 띠링 소리와 짧은 알림도 함께 뜬다. */
(() => {
  'use strict';
  const App = window.BiryeongApp; if (!App) return;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const dock = h('div', 'alert-dock'); dock.id = 'alertDock'; dock.setAttribute('popover', 'manual'); dock.setAttribute('role', 'status'); dock.setAttribute('aria-label', '새 알림'); document.body.append(dock);
  const items = new Map(); // key → { label, text, open, seen }
  const short = (t, n = 40) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n)}…` : s; };
  function draw() {
    dock.replaceChildren(...[...items].map(([key, it]) => {
      const row = h('div', 'alert-chip'); row.dataset.alert = key;
      const go = h('button', 'alert-chip-go'); go.type = 'button'; go.append(h('b', '', it.label), h('span', '', it.text));
      go.addEventListener('click', () => { clear(key); it.open?.(); });
      const x = h('button', 'alert-chip-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', `${it.label} 알림 닫기`); x.addEventListener('click', () => { it.dismiss?.(); clear(key); });
      row.append(go, x); return row;
    }));
    // 나중에 열린 창(dialog) 위로 다시 올린다
    try { if (dock.matches(':popover-open')) dock.hidePopover(); if (items.size) dock.showPopover(); } catch (_) { dock.hidden = !items.size; }
  }
  function put(key, it) { const was = items.get(key); if (was && was.label === it.label && was.text === it.text) return; items.set(key, it); draw(); }
  function clear(key) { if (items.delete(key)) draw(); }

  /* ── 낮새들의 터: 내 글에 달린 새 댓글 (접속 확인이 함께 준다. 서버 SQL 이 아직 없으면 조용히 쉰다) ── */
  let lastReply = 0;
  function replies(r) {
    if (!r) return;
    const list = r.list || [], n = Number(r.count) || 0;
    if (!n || !list.length) { clear('reply'); return; }
    const top = list[0], id = Number(top.id);
    const seen = () => window.BiryeongAuth?.call('bry_reply_seen', { p_id: id }).catch(() => {});
    if (id > lastReply) { lastReply = id; App.ding?.('dm'); App.toast('낮새들의 터', `${top.name}님이 내 글에 댓글을 남겼다 — “${short(top.body, 60)}”`); put('reply', { label: `낮새들의 터 · 새 댓글 ${n}`, text: `${top.name}: ${short(top.body)}`, open: () => { seen(); window.BiryeongCommunity?.openPost?.(top.post); }, dismiss: seen }); }
  }
  window.BiryeongAlerts = { put, clear, short, replies };
})();
