// V.01: 산출물 다시 만들기 · schema.sql 한 벌 · 관리자 코드 잠금 · 접속 주소 · 서버 전체 지우기 · 만물 도감 · 대화 로그 부하
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('V.01: schema.sql 은 본문이 한 벌이고 V.01 패치가 맨 끝에 붙는다(다시 실행하면 V.01 상태로 끝난다)', () => {
  const sql = read('supabase/schema.sql'), patch = read('supabase/v01_patch.sql');
  const head = '-- 秘靈 · 비령 — Supabase 표.';
  assert.equal(sql.split(head).length - 1, 1, '본문이 두 번 들어 있지 않다');
  assert.ok(sql.trimEnd().endsWith(patch.trimEnd()), 'V.01 패치가 맨 끝');
  // D.06.15 의 「복구」(저장본 q.flags 를 표로 넣기)는 schema 에도 패치에도 없다
  for (const s of [sql, patch]) {
    assert.ok(!s.includes("{story,q,flags}"), '저장본에서 표를 되살리지 않는다');
    assert.ok(!s.includes('cloud_saves cs join'), '옛 백업에서 표를 되살리지 않는다');
  }
  // 마지막 정의가 V.01 의 것
  const last = (name) => sql.slice(sql.lastIndexOf(`create or replace function public.${name}(`));
  assert.ok(last('bry_story_choice').includes('story_choice_exclusions') && last('bry_story_choice').includes('story_branch_ok'));
  assert.ok(last('story_admin_ok').includes('admin_code_check'));
  assert.ok(last('story_admin_choices').includes('edit_count') && last('story_admin_choices').includes('display_name as name'));
  assert.ok(last('bry_status').includes("'V.01'"));
  assert.ok(patch.includes("delete from public.story_choices where not biryeong_private.story_branch_ok(branch)"), '비본편 줄 정리');
  // 지난 패치 파일은 old/ 로 옮겨 실수로 다시 돌리지 않게
  for (const f of ['security_patch_D.06.6', 'party_bell_D.06.12', 'story_choice_revision_D.06.15', 'story_admin_repair_D.06.16', 'story_choice_admin_cleanup_D.06.18']) {
    assert.ok(!existsSync(new URL(`../supabase/${f}.sql`, import.meta.url)) && existsSync(new URL(`../supabase/old/${f}.sql`, import.meta.url)), f);
  }
});

test('V.01: 관리자 코드 — 서로 다른 틀린 코드 5번이면 1시간 잠금, 실패는 예외 없이 403/429 로 남긴다', () => {
  const p = read('supabase/v01_patch.sql');
  assert.ok(p.includes("then 100 else 5 end") && p.includes("now() + interval '1 hour'"));
  assert.ok(p.includes("array['ip:' || biryeong_private.ip(), 'all']") && p.includes("array['acct:' || a.id, 'ip:' || ip(), 'all']"));
  assert.ok(p.includes("set_config('response.status', case when r = 'locked' then '429' else '403' end, true)"));
  const fnBody = (name) => { const i = p.indexOf(`function public.${name}(`); return p.slice(i, p.indexOf('end $$;', i)); };
  for (const f of ['story_admin_list', 'story_admin_set', 'story_admin_routes', 'story_admin_route', 'story_admin_names', 'story_admin_choices', 'story_admin_choice_delete']) {
    assert.ok(!fnBody(f).includes("raise exception 'admin code mismatch'"), `${f}: 예외로 실패 기록을 되돌리지 않는다`);
  }
  assert.ok(p.includes("revoke all on function public.story_admin_ok(text) from public, anon, authenticated"));
  const sync = read('sync.js'), auth = read('auth.js');
  assert.ok(sync.includes('관리자 코드를 5번 틀려 1시간 동안 다시 시도할 수 없어요.') && sync.includes('/^rpc\\/story_admin_/.test(path)'));
  assert.ok(auth.includes("c.error === 'admin_locked'"));
});

test('V.01: 접속 주소는 cf-connecting-ip → X-Forwarded-For 첫 항목', () => {
  const p = read('supabase/v01_patch.sql');
  assert.ok(p.includes("j ->> 'cf-connecting-ip'") && p.includes("split_part(coalesce(j ->> 'x-forwarded-for', ''), ',', 1)"));
});

test('V.01: 서버 전체 지우기는 새로 생긴 표까지 비운다', () => {
  const r = read('supabase/reset_all.sql');
  for (const t of ['story_choice_exclusions', 'throttle_windows', 'admin_code_fails', 'admin_code_locks', 'room_bells']) assert.ok(r.includes(`biryeong_private.${t},`), t);
});

test('V.01: 만물 도감은 얻는 곳이 알려진 아이템만 센다', () => {
  const ctx = { window: {} };
  new Function('window', read('codex-data.js'))(ctx.window);
  const items = ctx.window.BIRYEONG_CODEX.items;
  const app = read('app.js');
  const src = app.slice(app.indexOf('function finalItemCounts('), app.indexOf('// 최종 업적: 수집 완료는'));
  const finalItemCounts = new Function(`${src}; return finalItemCounts`)();
  const counted = items.filter(finalItemCounts);
  assert.ok(app.includes('const itemList = (CODEX.items || []).filter(finalItemCounts);'));
  assert.equal(counted.length, items.length - 14, "얻는 곳 없음 13 (괴담 수칙서 포함) + 루트 전용 1 — V.01-68 5~7장이 열려 백목 · 쌍응수 · 천의 목소리 전리품과 그 제작품 6개가 얻는 곳을 얻었다");
  for (const id of ['st-dangsan-twig', 'st-ghost-rules', 'st-pass', 'st-light-locket']) assert.ok(!counted.some((x) => x.id === id), id);
  assert.ok(counted.every((x) => x.from && !x.from.includes('아직 알려진 곳이 없다')));
  assert.ok(read('titles-final.js').includes('이벤트 물건은 세지 않는다'));
});

test('V.01: 산출물은 소스에서 다시 만든 것 — 화면 묶음 · 도감 · 화이트 모드', () => {
  const play = read('play/play.js'), codex = read('codex-data.js'), light = read('theme-light.css');
  assert.ok(play.includes('borrowPsychic') && !play.includes('typeof __borrow'));
  assert.ok(codex.includes('무구보관소에서 무구를 일반 강화(10~12)할 때 쓰는 재료(2·3·4개 필요).'));
  assert.ok(light.includes('.party-call-bell'), '일행 호출 종도 화이트 모드');
  const html = read('index.html');
  assert.ok(!/\?v=D\.06/.test(html) && html.includes('?v=V.01-80'));
});

test('V.01: 매점 판매가는 개척 터 레벨로 — 같은 터 같은 종류는 같은 값, 터가 어려울수록 비싸다', () => {
  const pt = read('systems/play/patches.mjs');
  assert.ok(pt.includes("file: 'game/sell.js'") && pt.includes('const L = Number.isFinite(site.targetStat) ? site.targetStat : 1') && pt.includes('Math.round(8 + L * 2.6)'));
  const csv = read('SELL_PRICES_V01.csv').trim().split('\n').slice(1).map((l) => l.split(','));
  const row = (id) => csv.find((r) => r[0] === id);
  assert.equal(row('brick')[5], row('chwinamul')[5], '벽돌 · 취나물: 같은 진달래 샘터길(9)');
  assert.ok(Number(row('chwinamul')[5]) > Number(row('chwinamul')[4]), '취나물은 올랐다');
  assert.ok(Number(row('stone')[5]) < Number(row('somdari')[5]));
});

test('V.01: 업데이트 노트 창 대신 동아리 창 — 동아리를 골라 일퀘 · 주퀘를 본다', () => {
  const html = read('index.html'), app = read('app.js'), host = read('systems/play/src/usePlayHost.js');
  assert.ok(html.includes('data-menu="clubs"') && !html.includes('data-menu="notes"'));
  assert.ok(app.includes("clubs: () => go('#/clubs')") && app.includes("else if (head === 'clubs') renderClubs();"));
  assert.ok(app.includes('api.clubBoard(c.id)') && app.includes("'club-tabs'"));
  assert.ok(host.includes('clubList: () => CLUBS.map(') && host.includes('clubMine: () => settleClub()?.id ?? null'));
});

test('V.01: 첫 화면 기밀 문서 — 공지사항이 첫 탭 · 처음부터 열림, 주요 이야기는 옆 탭', () => {
  const html = read('index.html');
  const a = html.indexOf('data-lore-tab="notice" aria-selected="true"'), b = html.indexOf('data-lore-tab="story" aria-selected="false"');
  assert.ok(a > 0 && b > a, '공지사항이 앞');
  assert.ok(html.indexOf('id="loreNotice"') < html.indexOf('id="loreStory"') && html.includes('<div class="lore-pane" id="loreStory" role="tabpanel" hidden>'));
});

test('V.01: 영능력 점검 — 혼자 · 일행 전투에서 다르게 돌던 것', async () => {
  const pt = read('systems/play/patches.mjs');
  assert.ok(pt.includes("const buffed = false // V.01 생존본능은 효험과 상관없다"), '생존본능: 효험 의지력 받지 않음');
  assert.ok(pt.includes("Math.max(Math.floor(s.php), Math.min(s.phpMax ?? 100, 100))") && pt.includes('healed.php = Math.max(healed.php, Math.min(healed.phpMax, 100))'), '형상 기억: 100까지, 깎지 않음');
  assert.ok(pt.includes("if (id === 'warding-scripture' && !state.party)") && pt.includes('if (target && target.id !== m.id) target.mp'), '벽사진경: 일행 전용 · 나에게 두 번 채우지 않음');
  assert.ok(pt.includes("x.mp+Math.max(0,Math.floor(r.shareMpAmount||0))"), '진리의 어둠: 바친 만큼');
  assert.ok(pt.includes("stats: cur.starBonus ? withHidden(stats, { aggression: stats.aggression + cur.starBonus }) : stats,\\n"), '칠성낙인: 혼자일 때 영능력에도');
  assert.ok(read('systems/play/vaultEdits.mjs').includes('((solo ? s.es.bryAttackHalf>0 : s.es.bryAttackHalfAct) ? 0.5 : 1)'), '한붙음: 혼자일 때 한 라운드 더 줄던 것');
  const st = read('systems/play/src/steal.js');
  assert.ok(st.includes("'geuseundae#2': { mp:0, shareRemainingMp:true, partyOnly:true }") && st.includes("'jangsanbeom#2': { mp:10, redirectNext:true, partyOnly:true }"));
  const { V01_PSYCHIC_TEXT } = await import('../systems/play/src/psychicText.js');
  for (const id of ['echo-form', 'warding-scripture', 'steal-geuseundae-2', 'steal-jangsanbeom-2']) assert.ok(V01_PSYCHIC_TEXT[id]?.detail);
  const ctx = { window: {} }; new Function('window', read('codex-data.js'))(ctx.window);
  const C = Object.fromEntries(ctx.window.BIRYEONG_CODEX.psychics.map((p) => [p.id, p]));
  assert.ok(C['echo-form'].detail.includes('100까지') && C['warding-scripture'].detail.startsWith('일행 전투에서만'));
});

test('V.01: 기본 영능력 얻는 방법을 실제로 세고, 채우면 준다', async () => {
  const PU = await import('../systems/play/src/psyUnlock.js');
  const defs = [{ id: 'earth-step', label: '지신밟기' }];
  let r = PU.notePsyBattle({ psychics: [] }, { g: 12, mp: 80, sc: 9, mist: 3, rash: 4, smash: 2, a: 5, hit: 1 }, { party: false, size: 1, win: true }, defs);
  assert.deepEqual(r.got, []);
  assert.equal(PU.psyProgressOf(r.player, 'earth-step').text, '12회 / 20회 (한 전투 최고)');
  assert.equal(PU.psyProgressOf(r.player, 'seven-stars').text, '4회 / 20회');
  r = PU.notePsyBattle(r.player, { g: 20, rash: 4 }, { party: false, size: 1, win: true }, defs);
  assert.ok(r.got.includes('earth-step') && r.got.includes('spirit-barrier'), '한 판 방어 20 · 한 대도 안 맞고 이김');
  assert.equal(r.player.psyProg.rash, 8, '누적은 더한다');
  assert.equal(r.player.psyProg.guardBest, 20, '최고는 큰 쪽');
  r = PU.notePsyBattle({ psychics: [] }, { a: 0, alone: 1, hit: 3 }, { party: true, size: 3, win: true, boss: true, partySize: 3 }, defs);
  assert.ok(r.got.includes('karmic-recompense') && r.got.includes('falling-light') && !r.got.includes('dokkaebi-fire'));
  r = PU.notePsyBattle({ psychics: [] }, { a: 2, hit: 1 }, { party: true, size: 2, win: true, boss: true, partySize: 3 }, defs);
  assert.deepEqual(r.got, ['dokkaebi-fire']);
  const pt = read('systems/play/patches.mjs'), host = read('systems/play/src/usePlayHost.js');
  assert.ok(pt.includes("nurse: (p.psyProg?.nurse || 0) + 1") && host.includes('globalThis.__BRY_PSY_STAT = (stat, meta)') && host.includes('psyProgress: (id) =>'));
  assert.ok(pt.includes("globalThis.__BRY_PSY_STAT?.(me.bryStat") && pt.includes("globalThis.__BRY_PSY_STAT?.(state.bryStat"));
});

test('V.01: 모바일 · 컴퓨터 기록 맞추기 — 다른 기기가 올린 기록을 덮어쓰지 않는다', () => {
  const sql = read('supabase/v01_patch.sql'), auth = read('auth.js');
  assert.ok(sql.includes('drop function if exists public.bry_save_put(text, jsonb);') && sql.includes('p_base timestamptz default null'));
  assert.ok(sql.includes("return jsonb_build_object('ok', false, 'conflict', true, 'updated_at', cur.updated_at, 'device', cur.data ->> 'syncDevice')"));
  assert.ok(read('supabase/schema.sql').trimEnd().endsWith(sql.trimEnd()));
  assert.ok(auth.includes('args.p_base = meta.at') && auth.includes("e.code === 'schema_missing' && args.p_base"), '기준 시각을 보내고, 서버가 아직이면 예전처럼');
  assert.ok(!auth.includes('if (!opt.force && meta.at && !touchedSince(id)) return false;'), 'V.01-68 켜 두기만 한 화면도 올린다(서버가 base 로 막는다)');
  assert.ok(auth.includes('setInterval(() => { if (!document.hidden) checkOther(); }, 20000)') && auth.includes("window.addEventListener('focus', () => checkOther())"));
  assert.ok(auth.includes('void local; void ask;'), 'V.01-68 들어올 때 서버 기록이 바뀌었으면 묻지 않고 받는다');
  assert.ok(auth.includes('leaving = true; location.reload();'), '받아 새로고침할 때 닫히는 화면이 옛 기록을 올리지 못한다');
});

test('V.01: 한 주는 일요일 ~ 토요일 — 화면(주간 기록 · 동아리 · 랭킹)과 서버(week0)가 같다', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const src = applyPatches('systems/vault/modules/game/activityCounters.js', read('systems/vault/modules/game/activityCounters.js'));
  const body = src.match(/export const weekStartOf = [\s\S]*?\n\}/)[0].replace('export ', '');
  const weekStartOf = new Function('KST_MS', 'DAY_MS', `${body}; return weekStartOf`)(9 * 3600e3, 864e5);
  const day = (iso) => new Date(weekStartOf(Date.parse(iso)) + 9 * 3600e3).toISOString().slice(0, 10);
  assert.equal(day('2026-11-28T23:59:00+09:00'), '2026-11-22'); // 토요일 → 그 주 일요일
  assert.equal(day('2026-11-29T00:00:00+09:00'), '2026-11-29'); // 일요일 0시에 새 주
  assert.ok(src.includes('weekStart === ws + DAY_MS'), '예전(월요일)으로 적힌 이번 주 기록은 이어진다');
  const patch = read('supabase/v01_patch.sql');
  assert.ok(patch.includes("(date_trunc('week', (now() at time zone 'Asia/Seoul') + interval '1 day') - interval '1 day')"), 'SQL week0 일요일');
  for (const f of ['app.js', 'systems/play/src/ClubQuests.jsx']) assert.ok(!read(f).includes('월요일 0시'), f);
  assert.ok(read('community.js').includes('지금까지의 기록 보기'), '낮새들의 터: 이번 주 + 지난 기록');
});

test('V.01: 안목이 높을수록 분실물을 잘 줍는다(1 → 1%, 40 → 10%)', async () => {
  const { lostFindChance } = await import('../systems/play/src/lostFind.js');
  assert.equal(lostFindChance(1), 0.01);
  assert.ok(Math.abs(lostFindChance(40) - 0.1) < 1e-9);
  assert.ok(Math.abs(lostFindChance(99) - 0.1) < 1e-9, '40을 넘어도 10%');
  assert.ok(lostFindChance(20) > 0.05 && lostFindChance(20) < 0.06);
  assert.ok(read('systems/play/src/usePlayHost.js').includes('lostFindChance(ins)'));
});

test('V.01: 도깨비 증표 퀘스트 15종 — 사찰 · 하루 하나 · 따로 열고 기본은 닫힘', () => {
  const q = read('systems/play/src/npcQuests.js');
  assert.equal((q.match(/^\s+G\('god\d\d'/gm) || []).length, 15);
  assert.ok(q.includes("export const GOD_PLACE = 'gym:center:climb:temple'"));
  assert.ok(read('systems/play/src/usePlayHost.js').includes('Number(globalThis.BiryeongQuest?.routes?.GOBLIN_QUESTS) === 1'), '공개해야 보인다');
  const qs = read('quest.js');
  assert.ok(qs.includes("sync.adminRoute(adminCode(), 'GOBLIN_QUESTS'") && qs.includes("godBox.dataset.godQuestAdmin = ''"), '관리자 단추가 따로');
  assert.ok(qs.includes('godName: () => godName()'));
});

test('V.01: 비밀번호를 잊었을 때 — 임시 비밀번호 요청 · 관리자 확인 · 새 비밀번호', () => {
  const patch = read('supabase/v01_patch.sql');
  for (const f of ['bry_pw_reset_request', 'bry_pw_reset_finish', 'bry_pw_reset_state', 'bry_admin_pw_resets', 'bry_admin_pw_reset_clear']) assert.ok(patch.includes(`function public.${f}(`), f);
  assert.ok(patch.includes("'must_change', temp"), '임시 비밀번호로 들어오면 알린다');
  assert.ok(!/bry_pw_reset_request[\s\S]{0,1600}'temp_pw', tmp/.test(patch), '요청한 사람에게 임시 비밀번호를 돌려주지 않는다');
  assert.ok(read('supabase/reset_all.sql').includes('biryeong_private.pw_resets'));
  assert.ok(read('auth.js').includes('forceNewPassword') && read('server.js').includes('bry_admin_pw_resets'));
});

test('V.01: 동아리 할일을 채우면 붉은 알림 · 단추에 숫자', () => {
  const a = read('app.js');
  assert.ok(a.includes('function checkClubAlerts') && a.includes("'is-alert'") && a.includes('menu-alert'));
  assert.ok(a.includes('try { checkClubAlerts(); }'), '기록이 바뀔 때마다 확인');
});

test('V.01: 첫 화면 스크립트는 문법 오류가 없다', () => {
  for (const f of ['app.js', 'auth.js', 'quest.js', 'server.js', 'community.js', 'party.js', 'beast-event.js']) assert.doesNotThrow(() => new Function(read(f)), f);
});

test('V.01: 기록 지킴 — 빈 기록은 올리지도 받지도 않고, 서버도 진행 기록을 빈 기록으로 덮지 않는다', () => {
  const patch = read('supabase/v01_patch.sql'), sql = read('supabase/schema.sql');
  const last = (name) => sql.slice(sql.lastIndexOf(`create or replace function public.${name}(`));
  assert.ok(last('bry_save_put').includes("'error', 'blank_save'") && last('bry_save_put').includes('insert into save_backups'));
  assert.ok(last('bry_admin_save').includes("case when jsonb_typeof(s.data -> 'profile') = 'object' then (s.data -> 'profile') - 'photo' else null end"), 'cannot delete from scalar');
  assert.ok(patch.includes('function public.bry_admin_save_restore(') && read('supabase/reset_all.sql').includes('biryeong_private.save_backups'));
  const a = read('auth.js');
  assert.ok(a.includes('if (!hasProfile(data)) return false;') && a.includes("args.p_base = meta.at || '1970-01-01T00:00:00Z'"));
  assert.equal((a.match(/!hasProfile\(full\.data\) && localHasProfile\(id\)/g) || []).length, 2, '받을 때도 지킨다');
  assert.ok(read('server.js').includes("call('bry_admin_save_restore'"));
});

test('V.01: 고독은 추가전투에서만 · 고독으로 이긴 판은 클리어 업적에서 뺀다', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const mb = applyPatches('systems/vault/modules/game/mbattle.js', read('systems/vault/modules/game/mbattle.js'));
  assert.ok(mb.includes("if (!mb.extraFight) return { error: 'extra-only' }") && mb.includes('godok: !!mb.godok'));
  const sp = read('systems/play/src/StoryParty.jsx');
  assert.ok(sp.includes('mbRef.current.extraFight = roomFight && !enemy.practice && !enemy.story') && sp.includes('godok: !!v.godok'));
  const h = read('systems/play/src/usePlayHost.js');
  assert.ok(h.includes("if (godok) { addLog('(고독으로 쓰러뜨린 판은 적을 깨는 업적에 들지 않는다.)'); return }"));
  assert.ok(h.indexOf('noteKill(playerRef.current, enemy') < h.indexOf('if (godok) {'), '영능력 빼앗기는 센다');
  assert.ok(read('systems/play/src/itemRetune.js').includes('클리어 업적에는 포함되지 않는다.'));
});

test('V.01: 테트리스는 화이트 모드에서도 다크 모드 색 · 수면 영력 +50 · 사당 조건(안목 10 · 호전 15)', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  assert.ok(applyPatches('systems/vault/modules/ui/components/minigames/Tetris.jsx', read('systems/vault/modules/ui/components/minigames/Tetris.jsx')).includes('bry-dark-zone'));
  assert.ok(read('systems/play/src/play.css').includes('html[data-theme="light"] & .bry-dark-zone'));
  assert.ok(applyPatches('systems/vault/modules/game/progress.js', read('systems/vault/modules/game/progress.js')).includes('export const SLEEP_SPIRIT = 50'));
  const sh = applyPatches('systems/vault/modules/game/shrineExplore.js', read('systems/vault/modules/game/shrineExplore.js'));
  assert.ok(sh.includes('export const SHRINE_SIGN_INSIGHT = 10') && sh.includes('when: { aggression: [null, 14] }') && sh.includes('when: { aggression: [15, null] }'));
  const j = JSON.parse(read('systems/biryeong/josa-overrides.json'));
  const at = (path) => j.edits.find((e) => e.path.join('>') === path);
  assert.ok(at('right>campsite>campGuide')?.remove, '시트에서 빠진 캠핑장 말 걸기');
  assert.ok(at('f1>gym').texts[0].includes('빨래 담당') && at('inner>tabletHall>liftBold').texts.at(-1).includes('문지기 도깨비가'));
});

test('V.01: 본관 지하의 원래 게임 힌트(안내수칙 · 거대한 문) 두 곳을 뺐다', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const t = applyPatches('systems/vault/modules/game/explore.js', read('systems/vault/modules/game/explore.js'));
  assert.ok(!t.includes('더 많은’사람을') && !t.includes('적당한 협업') && t.includes('함부로 마주할 수 있는 게 아니다.'));
});

test('V.01: 볍씨 주머니 N개 → Nd3(N ~ 3N)', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const t = applyPatches('systems/vault/modules/game/exploreActions.js', read('systems/vault/modules/game/exploreActions.js'));
  assert.ok(t.includes('for (let i = 0; i < o; i++) grains += die(3, rng) // V.01 Nd3'));
});

test('V.01: 동아리 탈퇴 · 재가입 24시간(그동안 보상 못 받음) · 관리자 한마디 지우기', async () => {
  const { clubState, leaveDone, CLUB_WAIT_MS } = await import('../systems/play/src/clubMembership.js');
  const now = 1e12;
  assert.equal(clubState({ id: 'craft' }, now).canClaim, true);
  assert.equal(clubState({ id: 'craft', leaveAt: now - 1000 }, now).canClaim, false);
  assert.equal(leaveDone({ id: 'craft', leaveAt: now - CLUB_WAIT_MS - 1 }, now), true);
  assert.equal(clubState({ id: 'craft', activeAt: now + 1000 }, now).canClaim, false);
  assert.equal(clubState({ id: 'craft', activeAt: now - 1 }, now).canClaim, true);
  const h = read('systems/play/src/usePlayHost.js');
  assert.ok(h.includes("const st = clubState(settleClub()); if (!st.canClaim)") && h.includes('activeAt: now + CLUB_WAIT_MS'));
  assert.ok(read('supabase/v01_patch.sql').includes('function public.bry_admin_club_hide_hope('));
});

test('V.01: 효과가 비어 있던 완성품 · 도둑이야 조건 · 봉인각 문지기 자리', async () => {
  const a = read('systems/play/src/ailments.js');
  assert.ok(a.includes('effectText: `${effText(withBonus(r))}'));
  const r = read('systems/play/src/itemRetune.js');
  assert.ok(r.includes("bandage: { effect: { hp: 15 }") && r.includes("'gold-crown': { bonus:"));
  assert.ok(read('titles2.js').includes("{ count: 'lockerSneaks', n: 3 }") && read('systems/play/src/usePlayHost.js').includes("bump('lockerSneaks')"));
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const s = applyPatches('systems/vault/modules/game/shrineExplore.js', read('systems/vault/modules/game/shrineExplore.js'));
  assert.ok(!s.includes("id: 'keeperTalk'") && s.includes("id: 'getUp'"));
});

test('V.01: 소지품 · 보관함 칸 옮기기 · 가방 이름', async () => {
  const { arrange, swapAt, sortIds } = await import('../systems/play/src/slotOrder.js');
  const s = arrange(['a:0', 'b:0', 'c:0'], [null, 'c:0', null, 'a:0'], 5);
  assert.deepEqual(s, ['b:0', 'c:0', null, 'a:0', null]);
  assert.deepEqual(swapAt(s, 0, 2), [null, 'c:0', 'b:0', 'a:0', null]);
  assert.deepEqual(sortIds(['x', 'y', 'z'], ['z', 'x']), ['z', 'x', 'y']);
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const inv = applyPatches('systems/vault/modules/ui/components/InventoryModal.jsx', read('systems/vault/modules/ui/components/InventoryModal.jsx'));
  assert.ok(inv.includes('data-slot-mode') && inv.includes('data-bag-name-form') && inv.includes('data-kind-legend') && inv.includes('data-bag-pick-bar'));
  const bag = applyPatches('systems/vault/modules/game/bag.js', read('systems/vault/modules/game/bag.js'));
  assert.ok(bag.includes('export function nameBag(') && bag.includes('bagNames'));
  assert.ok(applyPatches('systems/vault/modules/ui/components/Locker.jsx', read('systems/vault/modules/ui/components/Locker.jsx')).includes('data-locker-slot-mode'));
});

test('V.01: 가방 속 칸 옮기기 · 자동 정렬 · 누군가의 가방 · 시간 기운 · 특수 글 · 서버 맞추기', async () => {
  const { sortKeys, sortCat } = await import('../systems/play/src/slotOrder.js');
  const items = { s: { name: '숫돌', kind: 'tool', tags: ['무구 강화'] }, f: { name: '가지전', kind: 'food' }, m: { name: '나뭇잎', kind: 'material' }, g: { name: '흰 검', kind: 'gear', tags: ['무구'] } };
  const of = (id) => items[id];
  assert.equal(sortCat(items.s), '강화 패');
  assert.deepEqual(sortKeys(['m:0', 'f:1', 's:0', 'g:0', 'f:0'], 'cat', of), ['g:0', 's:0', 'f:0', 'f:1', 'm:0']);
  assert.deepEqual(sortKeys(['m:0', 's:0', 'f:0', 'g:0'], 'name', of), ['f:0', 'm:0', 's:0', 'g:0']);
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const inv = applyPatches('systems/vault/modules/ui/components/InventoryModal.jsx', read('systems/vault/modules/ui/components/InventoryModal.jsx'));
  assert.ok(inv.includes('data-bag-slot-mode') && inv.includes('data-bag-sort') && inv.includes('data-inv-sort') && inv.includes('data-bag-empty-slot'));
  assert.ok(applyPatches('systems/vault/modules/ui/components/Locker.jsx', read('systems/vault/modules/ui/components/Locker.jsx')).includes('data-locker-sort'));
  assert.ok(applyPatches('systems/vault/modules/game/bag.js', read('systems/vault/modules/game/bag.js')).includes('bagOrder'));
  const host = read('systems/play/src/usePlayHost.js');
  assert.ok(host.includes("kind === 'bag'") && host.includes('timedAt: from + step') && host.includes('const regenFrom'));
  const ex = applyPatches('systems/vault/modules/game/exploreActions.js', read('systems/vault/modules/game/exploreActions.js'));
  assert.ok(ex.includes("!it.tags?.includes('중요한 아이템') && !it.tags?.includes('본편')"));
  assert.ok(read('systems/play/src/reskin.js').includes('e.texts.filter((t) => !sp.has(bare(t)))'));
  const auth = read('auth.js');
  assert.ok(auth.includes('function markDirty(') && auth.includes('PUSH_GAP = 10000') && read('systems/play/src/store.js').includes('markDirty'));
});

test('V.01: 악기 보정은 1d(이해)', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const b = applyPatches('systems/vault/modules/game/battle.js', read('systems/vault/modules/game/battle.js'));
  assert.ok(b.includes("stats.fx === 'instrument' && c > 0 ? die(c, rng) : 0"));
  assert.ok(read('systems/play/src/itemRetune.js').includes('1d(이해)만큼 공격력 보정'));
});

test('V.01: 가방이 둘 이상이면 넣을 가방을 묻고, 같은 물건이 든 가방부터 넣는다', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const inv = applyPatches('systems/vault/modules/ui/components/InventoryModal.jsx', read('systems/vault/modules/ui/components/InventoryModal.jsx'));
  assert.ok(inv.includes('data-bag-ask-pick') && inv.includes('const bagPut = ') && !inv.includes("items: [[picked.id, n]] })?.error"));
  const host = read('systems/play/src/usePlayHost.js');
  assert.ok(host.includes('Number.isInteger(a.bag) && a.bag >= 0') && host.includes('(bagContents(p, i)[id] || 0) > 0'));
});

test('V.01: 가방 속도 서로 다른 물건으로 센다 · 잠 5시간 · 쇠약 12시간', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  assert.ok(read('systems/play/src/usePlayHost.js').includes("for (const b of safe.bags ?? [])"));
  assert.ok(applyPatches('systems/vault/modules/game/progress.js', read('systems/vault/modules/game/progress.js')).includes('export const SLEEP_MIN = 300'));
  assert.ok(applyPatches('systems/vault/modules/game/statCalc.js', read('systems/vault/modules/game/statCalc.js')).includes('export const WEAK_MS = 12 * 3600 * 1000'));
});

test('V.01: 우편함에서 계정 ID로 찾아 서신(동봉 가능) 보내기', () => {
  const c = read('community.js'), p = read('party.js'), s = read('server.js'), q = read('supabase/v01_patch.sql');
  assert.ok(c.includes('data-letter-send') || c.includes("send.dataset.letterSend=''"));
  assert.ok(c.includes('window.BiryeongParty.openLetter(u)') && p.includes('openLetter: (u) => openGift(u, { letter: true })'));
  assert.ok(p.includes("letter ? { letter: true, money: m, items") && s.includes('if (p.letter) {') && p.includes('우정 편지를 동봉한 서신을 보냈다') && s.includes('서신에 동봉한 우정 편지도 친구가 된다'));
  assert.ok(q.includes('case when letter then 500 else 200 end') && read('supabase/schema.sql').includes('case when letter then 500 else 200 end'));
});

test('V.01: 재료 조합이 겹치는 레시피 없음', async () => {
  const { RECIPE_FIX } = await import('../systems/play/src/recipeFix.js');
  assert.deepEqual(RECIPE_FIX['r-curse-doll'], [['fine-woodchip', 5], ['nail', 1]]);
  const a = read('systems/play/src/ailments.js');
  assert.ok(a.includes("[['dangwi', 1], ['herb-decoction', 1], ['arrowroot', 1]]") && a.includes("[['charm-scrap', 2], ['charcoal', 1]]"));
  assert.ok(read('systems/play/src/reskin.js').includes("import { RECIPE_FIX } from './recipeFix.js'"));
});

test('V.01: 절제가 높으면 몸의 이상에 조금 덜 걸린다', async () => {
  const A = await import('../systems/play/src/ailments.js');
  assert.equal(A.ailResist({ stats: { control: 0 } }), 1);
  assert.ok(Math.abs(A.ailResist({ stats: { control: 20 } }) - 0.9) < 1e-9);
  assert.equal(A.ailResist({ stats: { control: 99 } }), 0.8);
  const seq = [0.115]; const rng = () => seq.shift() ?? 0.99;
  assert.equal(A.effortAilment({ stats: { control: 0 } }, 0.12, rng).got.length, 1);
  assert.equal(A.effortAilment({ stats: { control: 40 } }, 0.12, () => 0.115).got.length, 0);
});

test('V.01: 숯 99개 스탯 올리기는 20까지 · 계정당 10번', async () => {
  const h = read('systems/play/src/usePlayHost.js');
  assert.ok(h.includes('const CHARCOAL99_CAP = 20, CHARCOAL99_MAX = 10') && h.includes('charcoal99Used: used99 + 1'));
  const { applyPatches } = await import('../systems/play/patches.mjs');
  assert.ok(applyPatches('systems/vault/modules/ui/components/InventoryModal.jsx', read('systems/vault/modules/ui/components/InventoryModal.jsx')).includes('(player.stats?.[stat] ?? 0) >= 20'));
});

test('V.01: 상태 고치기 — 접속하지 않은 사람은 서버 기록에 바로 적는다', () => {
  for (const f of ['supabase/v01_patch.sql', 'supabase/schema.sql']) assert.ok(read(f).includes("if t.last_seen < now() - interval '5 minutes' then") && read(f).includes("'direct', direct"));
  assert.ok(read('server.js').includes('res?.direct ?'));
});

test('V.01: 서버가 원본 — 자주 올리고, 다른 기기 기록은 묻지 않고 받고, 같은 브라우저의 옛 창은 멈춘다', () => {
  const a = read('auth.js');
  assert.ok(a.includes('const PUSH_GAP = 10000') && a.includes('BroadcastChannel(`biryeong-tab:${id}`)') && a.includes('const stashLocal'));
  assert.ok(!a.includes('[취소] 이 기기의 기록을 서버에 덮어쓴다') && !a.includes('[취소] 이 기기의 기록을 남기고 서버에 덮어쓴다'));
  assert.ok(read('systems/play/src/store.js').includes('frozen?.()') && read('app.js').includes('Auth.frozen?.()') && read('server.js').includes('Auth.frozen?.()'));
});

test('V.01: 이미 강화된 유품 무구를 끼고 있으면 2장 강화 단계가 바로 이어진다', () => {
  const q = read('quest.js'), h = read('systems/play/src/usePlayHost.js');
  assert.ok(q.includes('const heirEnhNow = ') && q.includes("if (n.type === 'heirlvl') have = heirEnhNow() >= Number(n.arg) ? 1 : 0;"));
  assert.ok(h.includes('equippedEnh: () =>'));
});

test('V.01: 3~4장 시트 v3 반영 · 2권 5~7장', async () => {
  const ch = (n) => JSON.parse(read(`story-chapters/ch${n}.json`));
  assert.equal(ch(4).scenes[4].title, '神空降臨');
  assert.ok(!JSON.stringify(ch(4)).includes('사실 나 신력 하나도 없다') && !JSON.stringify(ch(4)).includes('사잉사이'));
  for (const n of [5, 6, 7]) assert.equal(ch(n).scenes.length, 6);
  const c5 = JSON.stringify(ch(5)), c6 = JSON.stringify(ch(6)), c7 = JSON.stringify(ch(7));
  assert.ok(c5.includes('battle:baekmok') && c5.includes('st-eave-glass') && c5.includes('out:seoul/records'));
  assert.ok(c6.includes('rescue×50') && c6.includes('battle:ssang') && c6.includes('"flag":"V6-1"') && c6.includes('"lesson"'));
  assert.ok(c7.includes('battle:cheonseong') && c7.includes('"pick"'));
  const q = read('quest.js');
  assert.ok(q.includes("n.type === 'rescue'") && q.includes("type === 'lesson' && id && id !== 'divination-fortune'") && q.includes('st.pick && a && claimOnce'));
  assert.ok(read('systems/play/src/storyBoss.js').includes("st-white-petal") && read('systems/play/patches.mjs').includes("import '@story/story5.js'"));
});

test('V.01: 본편 2권 새 탐사 공간 — 본관 지하 2층 · 생활관 앞마당 · 기록실 입력', async () => {
  const { B2_FLOOR, YARD } = await import('../systems/play/src/storyPlaces.js');
  const { FLOORS } = await import('../systems/vault/modules/game/explore.js');
  assert.ok(FLOORS.some((f) => f.id === 'b2') && B2_FLOOR.gate === 'b2' && YARD.spots.some((s) => s.id === 'eaves'));
  const keys = new Set(B2_FLOOR.areas.flatMap((a) => [`mainHall:b2:${a.id}`, ...a.choices.map((c) => `mainHall:b2:${c.id}`)]));
  const c7 = JSON.parse(read('story-chapters/ch7.json'));
  for (const s of c7.scenes) for (const st of s.steps) for (const n of st.n || []) if (n.startsWith('visit:mainHall:b2')) assert.ok(keys.has(n.slice(6)), n);
  const c5 = read('story-chapters/ch5.json');
  assert.ok(c5.includes('visit:dorm:yard:eaves') && c5.includes('say:@me') && !c5.includes('act:') && !read('story-chapters/ch7.json').includes('act:'));
  assert.ok(read('quest.js').includes("window.BiryeongStoryGate = ") && read('systems/play/src/App.jsx').includes("act === 'yard'") && read('systems/site-data/build.mjs').includes("act('dorm', 'yard', '앞마당')"));
});

test('V.01: 보스전 가져갈 아이템 — 가방 속 물건도 고르고 모자란 만큼 가방에서 꺼낸다', async () => {
  const { applyPatches } = await import('../systems/play/patches.mjs');
  const bp = applyPatches('systems/vault/modules/ui/components/BringPicker.jsx', read('systems/vault/modules/ui/components/BringPicker.jsx'));
  assert.ok(bp.includes('const haveOf = (id) =>') && bp.includes('globalThis.BiryeongBagPull?.(sel)') && bp.includes('· 가방 ${inBags(i.id)}'));
  assert.ok(applyPatches('systems/vault/modules/game/bossSlots.js', read('systems/vault/modules/game/bossSlots.js')).includes('player?.bags ?? []'));
  assert.ok(read('systems/play/src/usePlayHost.js').includes('globalThis.BiryeongBagPull = '));
});

test('V.01-68: 신공강림 에필로그 — 사이트의 장면과 ch4.json 의 4-6 이 같고, 새 인물 얼굴이 있다', () => {
  const w = {}; new Function('window', read('story-epilogue.js'))(w); new Function('window', read('config.js'))(w);
  const s = JSON.parse(read('story-chapters/ch4.json')).scenes.at(-1);
  assert.equal(s.id, '4-6'); assert.deepEqual(w.BIRYEONG_EPILOGUES[4], [s]);
  for (const k of ['고설희', '차이준', '도담']) { assert.ok(s.lines.some((l) => l.w === k), k); assert.ok(read(w.BIRYEONG_PORTRAITS[k].base).length > 0); }
});

test('V.01-70: 5 · 6장 새 시트 — 새 인물 얼굴 · 강도원 표정 · 쌍응수는 루트 공개 뒤', () => {
  const w = {}; new Function('window', read('config.js'))(w); const P = w.BIRYEONG_PORTRAITS;
  const L = (n) => JSON.parse(read(`story-chapters/ch${n}.json`)).scenes;
  const five = L(5).flatMap((s) => s.lines), six = L(6).flatMap((s) => s.lines);
  for (const [k, l] of [['제유훤', five], ['서열하', five], ['주연림', six], ['강도원', six]]) { assert.ok(l.some((x) => x.w === k), k); assert.ok(read(P[k].base).length > 0); }
  const d = six.filter((x) => x.w === '강도원'); const i = d.findIndex((x) => x.x.includes('창을 돌려 달라는'));
  assert.ok(i > 0 && d.slice(0, i).every((x) => !x.e) && d.slice(i).every((x) => x.e === 'panic') && read(P['강도원'].panic).length > 0);
  assert.ok(!five[0].x.startsWith('6월 2일 아침'));
  assert.ok(!JSON.stringify(six).includes('특정 시간이 되면') && JSON.stringify(L(6)[4]).includes('"V6-1"') && JSON.stringify(L(6)[4]).includes('"V6-2"'));
});

test('V.01-71: 물치항 구조 터 — 한 번 뛰어들어 여럿을 구한다', async () => {
  const R = await import('../systems/play/src/rescue.js');
  for (const m of R.RESCUE_MAPS) {
    assert.ok(m.length === 10 && m.every((r) => /^[.#]{10}$/.test(r)) && m[9][0] === '.');
    const seen = new Set(['0,9']), q = [[0, 9]];
    while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = `${X},${Y}`; if (m[Y]?.[X] === '.' && !seen.has(k)) { seen.add(k); q.push([X, Y]); } } }
    assert.equal(seen.size, m.join('').split('.').length - 1, '막힌 길이 없다');
    assert.ok(m.join('').split('#').length - 1 >= 28, '장애물이 잔뜩');
  }
  const S = { a: 1 }; R.registerRescue(S); assert.ok(!Object.keys(S).includes(R.RESCUE_ID) && S[R.RESCUE_ID].cost === 20);
  const site = R.makeRescueSite({ name: '해풍괴' }); assert.ok(site.spirits.every((s) => s.chance === 0.2) && site.ghost.chance === 0.2 && site.nodes.every((n) => n.tries === 2));
  const h = { endTurn: (p, s) => ({ ...p, huntExpedition: s }), addLog: (s) => s }; const n = { ...site.nodes[0], attemptsLeft: 2 };
  const go = (x) => R.attemptRescue({ mp: 5, huntExpedition: { nodes: [n], maxTurns: 30 } }, n, h, 0, () => x);
  assert.equal(go(0.2).rescued, 1); assert.equal(go(0.6).rescued, 0); assert.equal(go(0.2).player.mp, 5, '구할 때는 의지력을 쓰지 않는다');
  const q = read('quest.js'); assert.ok(!q.includes('spendMp?.(20)') && q.includes("go('#/go/pioneer/mulchi-alley')"));
});

test('V.01-72: 점검 중 화면 — 관리자 단추 · 화이트 모드 바탕 · 정중앙', () => {
  const js = read('maintenance.js'), css = read('maintenance.css'), html = read('index.html');
  assert.ok(html.includes('maintenance.js?v=') && html.indexOf('maintenance.css') < html.indexOf('theme-boot.js') && html.indexOf('sync.js') < html.indexOf('maintenance.js'));
  assert.ok(css.includes("content:'점검 중입니다'") && css.includes('#f0f6ee') && css.includes('align-items:center;justify-content:center'));
  assert.ok(js.includes("FLAG = 'MAINTENANCE'") && js.includes('!!on && !admin') && read('app.js').includes('BiryeongMaintenance?.renderAdmin(panelBody)'));
  assert.ok(read('auth.js').includes('async freeze()') && read('theme-boot.js').includes("'biryeong-maintenance'"));
});

test('V.01-73 서버: 보이는 칭호 · 보낸 서신 · 새 댓글 알림이 두 SQL 에 같이 있다', () => {
  for (const f of ['supabase/schema.sql', 'supabase/v01_patch.sql']) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
    for (const k of ['bry_title_set', "'sent', (select", 'bry_reply_seen', "'last_msg'"]) assert.ok(s.includes(k), `${f}: ${k}`)
  }
})

test('V.01-74: 아이템은 난이도가 높을수록 좋다 · 전투용/개척용이 나뉜다 · 하늘못 벼랑 재료는 모두 쓰인다', async () => {
  const { ITEM_BALANCE: B, applyBalance } = await import('../systems/play/src/itemBalance.js')
  const T = await import('../systems/play/src/topSite.js')
  for (const [id, b] of Object.entries(B)) {
    const e = b.effect ?? {}
    assert.ok(!(e.hunt && (e.battleStat || e.onlyBattle)), `${id} 는 한쪽에서만`)
    assert.ok(!e.hunt?.stat?.aggression && !e.battleStat?.insight && !e.partyStat?.insight, `${id} 쓸모없는 육조`)
  }
  // 같은 갈래는 어려운 쪽이 반드시 낫다
  const up = (ids, f) => ids.reduce((a, id) => { const v = f(B[id].effect); assert.ok(v > a, `${id}: ${v} > ${a}`); return v }, 0)
  up(['cinnabar-paste', 'nw-crystal-whetstone', 'antler-tonic', 'nw-wolf-howl-charm', 'white-wolf-amulet', 'tp-moon-whetstone', 'tp-moon-edge', 'tp-war-paste'], (e) => Math.max(...Object.values(e.battleStat)))
  up(['grilled-mushroom', 'ghostfire-lantern', 'pine-nut-porridge', 'nw-soul-lamp', 'tp-moss-lamp', 'tp-star-lantern', 'tp-galaxy-lantern'], (e) => e.hunt.turns)
  up(['curse-doll', 'nw-seal-stamp', 'sealing-talisman', 'nw-double-seal', 'turtle-oracle', 'tp-haetae-seal', 'tp-border-oracle'], (e) => e.drainSpirit)
  const spirit = { 'nw-namul-rice': 5, 'fortune-pill': 20, 'nw-fortune-taffy': 30, 'elixir-of-youth': 40, 'turtle-shell-tonic': 60 }
  for (const [id, was] of Object.entries(spirit)) { const v = B[id].effect.spirit; assert.ok(v >= was / 3 && v <= was / 2 + 0.5, `${id} 영력 ${v}`) }
  const used = new Set(T.TOP_RECIPES.flatMap((r) => r.inputs.map(([i]) => i))), ids = new Set(T.TOP_ITEMS.map((i) => i.id))
  for (const i of T.TOP_ITEMS.filter((x) => x.kind === 'material')) assert.ok(used.has(i.id), `${i.name} 은 어디에도 안 쓰인다`)
  for (const t of [1, 2, 3]) assert.equal(T.TOP_RECIPES.filter((r) => r.id.startsWith('r-tp-') && r.tier === t).length, 10)
  assert.equal(T.TOP_RECIPES.filter((r) => r.id.startsWith('r-fd-') && r.tier === 4 && r.place === 'K').length, 20)
  for (const r of T.TOP_RECIPES) assert.ok(ids.has(r.result), r.result)
  const [x] = applyBalance([{ id: 'zz', kind: 'food', tags: ['완성품'], effect: { partyHp: 1 }, battle: true }])
  assert.ok(x.tags.includes('전투 중 사용 가능') && x.tags.includes('#턴소모有'))
})

test('V.01-75: 전설은 움직임 개수가 정해져 있고 순서만 섞인다 · 기믹이 모두 다르다 · 업적', async () => {
  const L = await import('../systems/play/src/legends.js'), F = await import('../systems/play/src/fishing.js'), { SPOT_FISH } = await import('../systems/play/src/fishData.js')
  const all = Object.values(SPOT_FISH).flatMap((s) => s.l.map((e) => e.f))
  assert.equal(new Set(all).size, 24); assert.ok(all.every((f) => L.LEGENDS[f]))
  assert.equal(new Set(Object.values(L.LEGENDS).map((x) => x.g)).size, 24)
  for (const f of all) {
    const a = F.moveSeq({ f, temper: 'legend' }), b = F.moveSeq({ f, temper: 'legend' }), c = (s) => ['rest', 'hold', 'rush', 'dive'].map((k) => s.filter((x) => x === k).length)
    assert.deepEqual(c(a), L.LEGENDS[f].mix); assert.deepEqual(c(b), L.LEGENDS[f].mix)
  }
  const seqs = new Set(Array.from({ length: 12 }, () => F.moveSeq({ f: 'f310', temper: 'legend' }).join())); assert.ok(seqs.size > 6)
  assert.ok(F.timeOk('새벽 3시~4시', { hour: 3, minute: 55 }) && !F.timeOk('새벽 3시~4시', { hour: 4, minute: 0 }))
  const w = {}; for (const f of ['titles.js', 'titles2.js', 'titles3.js']) new Function('window', read(f))(w)
  assert.ok(w.BIRYEONG_ACHIEVEMENTS.filter((a) => a.group === 'fishing').length >= 10)
  assert.ok(w.BIRYEONG_TITLES.every((t) => t.perkText))
})

test('V.01-76 내 기숙사: 놓기 · 거두기가 소지품과 맞고, 도전과제는 칭호 기능 갈래를 모두 덮는다', async () => {
  const R = await import('../systems/play/src/roomRules.js'), { FURN } = await import('../systems/play/src/furniture.js')
  assert.ok(FURN.length >= 50 && FURN.some((f) => f[5] === 4 && f[6] === 3) && FURN.every((f) => f[5] <= 4 && f[6] <= 3))
  let p = { inventory: { 'deco-pot-fern': 9, 'deco-hall-bed': 1 }, money: 25000 }
  for (let i = 0; i < 8; i++) { const r = R.place(p, { k: 'i', id: 'deco-pot-fern', x: i, y: 0, d: 2 }); assert.ok(!r.error, r.error); p = r.player }
  assert.equal(p.inventory['deco-pot-fern'], 1)
  assert.deepEqual(R.featsNow(R.roomOf(p)), ['dirN', 'plants'])
  assert.ok(R.place(p, { k: 'i', id: 'deco-hall-bed', x: 5, y: 1, d: 0 }).error && R.place(p, { k: 'i', id: 'deco-frame', x: 0, y: 0 }).error)
  p = R.liftAll(p).player; assert.equal(p.inventory['deco-pot-fern'], 9)
  assert.deepEqual(Object.keys(p.room.feats).sort(), ['dirN', 'plants'], '한 번 이룬 것은 남는다'); assert.equal(R.roomPerks(p).length, 0)
  p = R.widen(p, 'w').player; assert.equal(p.room.w, 10); assert.equal(p.money, 15000); assert.ok(R.widen(p, 'w').error)
  const types = new Set(R.FEATS.map((f) => f.perk.type)), src = read('titles2.js')
  for (const t of ['winMoney', 'winSpirit', 'lessonSpirit', 'craftBonus', 'cookBonus', 'gatherBonus', 'harvestBonus', 'discount', 'sell', 'statRefund', 'trainSpirit', 'wakeSpirit', 'regen', 'dailyMoney', 'itemSave', 'stat']) assert.ok(types.has(t) && src.includes(t), t)
  assert.equal(R.FEATS.length, 21); assert.ok(read('titles3.js').includes("{ count: 'roomFeats', n: 21 }") && read('titles3.js').includes('개집살이'))
  const evil = R.cleanShare({ w: 99, h: 6, items: [{ k: 'i', id: '<img>', x: 0, y: 0 }, { k: 'i', id: 'deco-bed-wood', x: 0, y: 0, d: 0 }, { k: 'i', id: 'deco-bed-wood', x: 0, y: 0, d: 0 }] })
  assert.equal(evil.w, 8); assert.equal(evil.items.length, 1)
})

test('V.01-79: 방의 서랍은 가방 속 물건까지 세고, 소지품이 없으면 가방에서 꺼내 놓는다', async () => {
  const R = await import('../systems/play/src/roomRules.js')
  let p = { inventory: { 'deco-chair-wood': 0, 'deco-pot-fern': 1 }, bags: [{ 'deco-pot-fern': 1, hanji: 1 }, { inkstick: 1 }], fishing: { dex: { f084: { big: 1, best: 50 } } } }
  const d = R.drawer(p).find((x) => x.it.id === 'deco-pot-fern'); assert.equal(d.n, 2); assert.equal(d.bag, 1)
  for (const x of [0, 1]) { const r = R.place(p, { k: 'i', id: 'deco-pot-fern', x, y: 0, d: 0 }); assert.ok(!r.error, r.error); p = r.player }
  assert.ok(!p.inventory['deco-pot-fern'] && !p.bags[0]['deco-pot-fern']); assert.ok(R.place(p, { k: 'i', id: 'deco-pot-fern', x: 3, y: 0 }).error)
  const pr = R.makePrint(p, 'f084'); assert.ok(!pr.error, pr.error); assert.ok(!pr.player.bags[0].hanji && !pr.player.bags[1].inkstick)
  assert.ok(read('index.html').includes('第二卷'))
})

test('V.01-80: 기록실 이름 입력 — 휴대폰 자판의 풀어쓴 한글 · 숨은 글자 · 자동 대문자도 같은 이름으로 본다', () => {
  const src = read('quest.js'), line = src.match(/const plainName = (.*);\n/)[1]
  const plain = new Function(`return ${line}`)()
  for (const v of ['연호수'.normalize('NFD'), '연호수\u200b', ' 연 호수. ']) assert.equal(plain(v), '연호수')
  assert.equal(plain('Kim'), plain('kim')); assert.notEqual(plain('연호'), plain('연호수')); assert.ok(plain('...'))
  assert.ok(src.includes("document.querySelectorAll('.quest-inline').forEach(swapBox)")) // 적는 중에 입력칸을 갈아 치우지 않는다
})
