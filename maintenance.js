/* 秘靈 · 비령 — 점검 중 화면(V.01-72)
 *
 * 관리자 도구 맨 위의 [점검 시작] 을 누르면 story_routes 의 'MAINTENANCE' 줄이 열리고(option 1 · open_at),
 * 관리자가 아닌 사람은 로그인 화면이든 게임 안이든 「점검 중입니다」 화면만 본다. [점검 끝내기] 를 누르면 저절로 새로고침되어 돌아온다.
 *  · 게임 안에 있던 사람은 기록을 서버에 올린 뒤 멈춘다(Auth.freeze).
 *  · 켜졌는지는 들어올 때 · 1분마다 · 화면을 다시 볼 때 묻는다(가림막이 뜬 뒤에는 20초마다). 서버가 답하지 않으면 있던 대로 둔다.
 *  · 로그아웃한 관리자는 주소 끝에 ?admin 을 붙여 로그인 화면을 연다.
 *  · 화면만 막는다 — 서버 함수를 막는 것은 아니다.
 */
(() => {
  'use strict';
  const FLAG = 'MAINTENANCE', CACHE = 'biryeong-maintenance', LOCAL = 'biryeong-story-routes-v1';
  const Auth = window.BiryeongAuth, Sync = window.BiryeongSync, root = document.documentElement;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* 무시 */ } };
  const localRoutes = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || '{}') || {}; } catch (_) { return {}; } };
  const adminDoor = /[?&]admin\b/.test(location.search);
  let on = null, stopped = false, asked = 0, box = null;
  const covered = () => root.classList.contains('is-maint');

  async function read() {
    if (Sync?.enabled) return (await Sync.openRoutes()).some((r) => r.flag === FLAG && Number(r.option) === 1);
    return Number(localRoutes()[FLAG]?.option) === 1;
  }
  function draw() {
    const admin = !!Auth?.isAdmin?.(), session = Auth?.session?.();
    const cover = !!on && !admin && !(adminDoor && !session);
    put(CACHE, on ? '1' : null);
    if (cover) {
      root.classList.add('is-maint');
      document.querySelectorAll('dialog[open]').forEach((d) => d.close());
      if (!stopped) { stopped = true; Auth?.freeze?.(); }
      if (adminDoor && session && !document.getElementById('maintExit')) { const b = h('button', '', '다른 계정으로 로그인'); b.id = 'maintExit'; b.type = 'button'; b.addEventListener('click', () => Auth.logout()); document.body.append(b); }
    } else if (stopped) { location.reload(); return; } // 멈췄던 화면은 새로 읽어 이어 간다
    else { root.classList.remove('is-maint'); document.getElementById('maintExit')?.remove(); }
    window.BiryeongBgm?.sync?.();
    // 관리자에게는 켜 둔 것을 잊지 않게 작은 표를 띄운다
    const chip = document.getElementById('maintChip');
    if (on && admin && !chip) { const a = h('a', '', '점검 중 — 다른 사람에게는 점검 화면이 보인다'); a.id = 'maintChip'; a.href = '#/admin'; document.body.append(a); }
    else if (chip && !(on && admin)) chip.remove();
    drawAdmin();
  }
  async function check() {
    asked = Date.now();
    try { on = await read(); } catch (_) { if (on === null) on = covered(); }
    draw(); return on;
  }
  async function set(next) {
    const iso = next ? new Date(Date.now() - 86400000).toISOString() : null; // 이 기기의 시계가 빨라도 곧바로 열리게 하루 전으로 적는다
    if (Sync?.enabled) {
      const r = await Sync.adminRoute(`token:${Auth.token()}`, FLAG, next ? 1 : null, iso);
      if (r?.error) throw new Error(r.error);
      if (await read() !== next) throw new Error('서버가 받아들이지 않았다. 관리자 계정으로 다시 로그인해 주세요.');
    } else { const all = localRoutes(); all[FLAG] = { option: next ? 1 : null, openAt: iso }; put(LOCAL, JSON.stringify(all)); }
    on = next; draw();
  }
  function drawAdmin() {
    if (!box?.isConnected) return;
    const b = h('button', `${on ? 'solid-btn' : 'ghost-btn'} codex-use`, on ? '점검 끝내기' : '점검 시작'); b.type = 'button'; b.dataset.maintToggle = on ? 'off' : 'on'; b.disabled = on === null;
    const err = h('p', 'story-route-state'); err.setAttribute('role', 'alert'); err.hidden = true;
    b.addEventListener('click', async () => {
      if (!window.confirm(on ? '점검을 끝내고 모두에게 다시 열까요?' : '점검을 시작할까요? 관리자가 아닌 모든 사람에게 「점검 중입니다」 화면이 뜹니다.')) return;
      b.disabled = true;
      try { await set(!on); } catch (e) { b.disabled = false; err.textContent = `바꾸지 못했다 — ${e.message}`; err.hidden = false; }
    });
    const acts = h('div', 'story-admin-acts'); acts.append(b);
    box.replaceChildren(h('p', 'story-route-state', on ? '지금 점검 중이다. 관리자가 아닌 사람에게는 「점검 중입니다」 화면만 보인다.' : on === null ? '확인하는 중이다.' : '지금 열려 있다. 점검을 시작하면 1분 안에 모두의 화면이 「점검 중입니다」로 바뀐다. 게임 안에 있던 사람의 기록은 올린 뒤 멈춘다.'), acts, err);
  }
  function renderAdmin(body) { box = h('div', 'story-route'); box.dataset.maintAdmin = ''; body.append(h('p', 'panel-label', '점검 중 화면'), box, h('div', 'panel-rule')); drawAdmin(); check(); }

  // 가림막이 떠 있는 동안에는 뒤의 게임이 자판을 듣지 못하게 한다
  ['keydown', 'keyup', 'keypress'].forEach((ev) => window.addEventListener(ev, (e) => { if (covered() && e.target?.id !== 'maintExit') e.stopImmediatePropagation(); }, true));
  setInterval(() => { if (!document.hidden && Date.now() - asked >= (covered() ? 19000 : 59000)) check(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 5000) check(); });
  window.BiryeongMaintenance = { renderAdmin, check, isOn: () => on === true };
  check();
})();
