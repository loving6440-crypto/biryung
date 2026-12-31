import { readFileSync } from 'node:fs'
/**
 * 비령 — 보관고(초록동색 원본) 코드에 묶을 때만 끼우는 조각들.
 *
 * 보관고 파일은 그대로 두고, 실행 화면을 묶을 때(build.mjs) 아래 [찾을 글 → 바꿀 글]을 적용한다.
 * 찾을 글이 정확히 한 번 나오지 않으면 빌드를 멈춘다(원본이 바뀌었다는 뜻이니 여기를 고친다).
 *   @story/…    → systems/play/src/…   (비령 쪽 모듈)
 *   @biryeong/… → systems/biryeong/…
 */
import { VAULT_EDITS_D06 } from './vaultEdits.mjs' // V.01 보관고를 직접 고쳤던 것(D.06.7~18)을 끼워 넣기로
export const SOURCE_PATCHES = [
  // ── V.01 절제: 몸의 이상에 조금 덜 걸린다(ailments.js ailResist) ──
  { file: 'game/constants.js', edits: [["    detail: '체력/영력/의지력의 활용이 효율적으로 변한다.',", "    detail: '체력/영력/의지력의 활용이 효율적으로 변한다. 몸의 이상(배드 스테이터스)에 걸릴 확률도 조금 줄어든다(절제 1당 0.5%).',"]] },
  // ── V.01 기숙사 잠 5시간 ──
  { file: 'game/progress.js', edits: [['export const SLEEP_MIN = 360', 'export const SLEEP_MIN = 300 // V.01 6시간 → 5시간']] },
  { file: 'ui/components/locations/Dormitory.jsx', edits: [['/** 기숙사 · 휴식: 6시간을 푹 잔다.', '/** 기숙사 · 휴식: 5시간을 푹 잔다.']] },
  // ── V.01 누군가의 가방: 일반 완성품만 ──
  { file: 'game/exploreActions.js', edits: [["export const SOMEONES_BAG_POOL = () => ITEMS.filter((it) => (it.tags?.includes('완성품') || it.id === 'trash') && it.id !== SOMEONES_BAG_ID && !it.id.includes('#')).map((it) => it.id)", "// V.01 일반 완성품만: 중요한 아이템 · 본편 물건 · 재료 · 쓰레기는 나오지 않는다\nexport const SOMEONES_BAG_POOL = () => ITEMS.filter((it) => it.tags?.includes('완성품') && !it.tags?.includes('중요한 아이템') && !it.tags?.includes('본편') && it.kind !== 'material' && it.id !== 'trash' && it.id !== SOMEONES_BAG_ID && !it.id.includes('#')).map((it) => it.id)"]] },
  // ── V.01 가방 이름 ──
  { file: 'game/bag.js', edits: [["export const bagCount = (player) =>", "/** V.01 가방 이름(한 번 붙이면 못 바꾼다) — player.bagNames[가방 번호] */\nexport const bagName = (player, i) => String(player?.bagNames?.[i] ?? '').trim()\nexport function nameBag(player, i, name) {\n  const nm = String(name ?? '').replace(/[#\\s]+/g, ' ').trim().slice(0, 12)\n  if (!Number.isInteger(i) || i < 0 || i >= bagCount(player)) return { error: '그 가방이 없다.' }\n  if (!nm) return { error: '이름을 적어 주세요.' }\n  if (bagName(player, i)) return { error: '이미 이름이 붙은 가방이다. 이름은 바꿀 수 없다.' }\n  const names = Array.from({ length: bagCount(player) }, (_, k) => bagName(player, k))\n  names[i] = nm\n  return { player: { ...player, bagNames: names } }\n}\nexport const bagCount = (player) =>"], ["  const filled = (player.bags ?? []).filter((c) => !isEmpty(c))\n  const bags = Array.from({ length: count }, (_, i) => filled[i] ?? {})\n  return { ...player, bags }", "  // V.01 가방 이름도 속 물건과 함께 옮긴다: 물건이 든 가방 → 이름만 있는 빈 가방 → 나머지\n  const pairs = (player.bags ?? []).map((c, i) => ({ c: c ?? {}, n: String(player.bagNames?.[i] ?? '').trim(), o: player.bagOrder?.[i] ?? null }))\n  const order = [...pairs.filter((x) => !isEmpty(x.c)), ...pairs.filter((x) => isEmpty(x.c) && x.n), ...pairs.filter((x) => isEmpty(x.c) && !x.n)]\n  const bags = Array.from({ length: count }, (_, i) => (order[i] && !isEmpty(order[i].c) ? order[i].c : {}))\n  const bagNames = Array.from({ length: count }, (_, i) => order[i]?.n ?? '')\n  const bagOrder = Array.from({ length: count }, (_, i) => (order[i] && !isEmpty(order[i].c) ? order[i].o : null))\n  return { ...player, bags, bagNames, bagOrder }"]] },
  // ── V.01 동아리 부실: 탈퇴 신청 · 탈퇴 취소 · 재가입 24시간 · 관리자 한마디 지우기 ──
  { file: 'ui/components/ClubRoomPanel.jsx', edits: [["  const sameClub = myClub?.id === clubId\n", "  const sameClub = myClub?.id === clubId\n  const X = globalThis.BiryeongClubX?.() ?? {} // V.01 탈퇴 · 재가입 · 관리자 한마디 지우기\n  const st = X.state?.() ?? {}\n  const [, setTick] = useState(0)\n  const leave = () => { if (!window.confirm('동아리 탈퇴를 신청할까요? 24시간 뒤에 처리되고, 그동안 할일은 채울 수 있지만 보상은 받을 수 없다.')) return; const r = X.leave?.(); setMsg(r?.ok ? '탈퇴를 신청했다. 24시간 뒤에 처리된다.' : (r?.error ?? '신청하지 못했다.')); setTick((x) => x + 1) }\n  const cancelLeave = () => { const r = X.cancelLeave?.(); setMsg(r?.ok ? '탈퇴 신청을 거두었다.' : (r?.error ?? '거두지 못했다.')); setTick((x) => x + 1) }\n  const hideHope = async (m) => { if (!window.confirm(`${m.name}의 한마디 「${m.hope}」를 지울까요?`)) return; const r = await X.hideHope?.(m.id); if (r?.ok) { setMembers((list) => (list ?? []).map((x) => (x.id === m.id ? { ...x, hope: '' } : x))); setMsg('한마디를 지웠다.') } else setMsg(r?.error ?? '지우지 못했다.') }\n"], ["    if (r?.ok) {\n      setMsg(`${meta?.name ?? '동아리'}에 가입했다.`)", "    if (r?.ok) {\n      setMsg(r.rejoin ? `${meta?.name ?? '동아리'}에 다시 가입했다. 24시간 뒤에 정식 멤버가 된다 — 그동안 할일은 채울 수 있지만 보상은 받을 수 없다.` : `${meta?.name ?? '동아리'}에 가입했다.`)"], ["      {sameClub && <p className=\"mt-2 text-xs text-gold\">이미 이 동아리의 멤버다.</p>}\n", "      {sameClub && <p className=\"mt-2 text-xs text-gold\">이미 이 동아리의 멤버다.{st.leavingLeft > 0 ? ` · 탈퇴 처리 중(${X.waitText?.(st.leavingLeft)} 남음)` : st.joiningLeft > 0 ? ` · 재가입 처리 중(${X.waitText?.(st.joiningLeft)} 뒤 정식 멤버)` : ''}</p>}\n"], ["        <button type=\"button\" onClick={() => setTab('activity')} className=\"flat-btn-ghost !py-1 text-xs\">\n          동아리 활동하기\n        </button>\n", "        <button type=\"button\" onClick={() => setTab('activity')} className=\"flat-btn-ghost !py-1 text-xs\">\n          동아리 활동하기\n        </button>\n        {sameClub && !st.leavingLeft && <button type=\"button\" onClick={leave} className=\"flat-btn-ghost !py-1 text-xs\" data-club-leave>탈퇴 신청</button>}\n        {sameClub && st.leavingLeft > 0 && <button type=\"button\" onClick={cancelLeave} className=\"flat-btn-ghost !py-1 text-xs\" data-club-cancel-leave>탈퇴 취소</button>}\n"], ["                  {m.hope && <span className=\"text-xs text-paper/50\">· {m.hope}</span>}\n", "                  {m.hope && <span className=\"text-xs text-paper/50\">· {m.hope}</span>}\n                  {m.leaving && <span className=\"text-[10px] text-crimson/80\">(탈퇴 처리 중)</span>}\n                  {m.joining && <span className=\"text-[10px] text-paper/45\">(가입 처리 중)</span>}\n                  {X.isAdmin && m.hope && <button type=\"button\" onClick={() => hideHope(m)} className=\"text-[10px] text-crimson/80 underline\" data-club-hide-hope={m.id}>한마디 지우기</button>}\n"]] },
  // ── V.01 사당 봉인각: 문지기 도깨비(NPC) 자리를 비운다 — 혼자 일어나 양호실로 ──
  { file: 'game/shrineExplore.js', edits: [["              {\n                id: 'keeperTalk',\n                name: '{{npc:shrineKeeper|에게}} 말을 건다',\n                npc: SHRINE_KEEPER,\n                text: [],\n                // 순서대로. 마지막 장 뒤에는 문지기가 연 도깨비문으로 양호실에 간다. (초록동색 문지기 대사는 뺐다)\n                seq: [NPC_LINE_PLACEHOLDER],\n                end: { goto: 'infirmary' },\n              },\n", "              {\n                id: 'getUp',\n                name: '몸을 일으킨다',\n                text: [],\n                // V.01 봉인각의 문지기(NPC) 자리를 비웠다 — 혼자 일어나 양호실로 간다\n                seq: ['욱신거리는 몸을 겨우 일으킨다. 봉인각의 문은 아무 일도 없었다는 듯 굳게 닫혀 있다. 비틀거리며 사당을 빠져나오자, 발길이 저절로 양호실 쪽으로 향한다.'],\n                end: { goto: 'infirmary' },\n              },\n"]] },
  // ── V.01 볍씨 주머니: N개를 열면 Nd3(3면 주사위 N개) — N ~ 3N개 ──
  {
    file: 'game/exploreActions.js',
    edits: [
      ['//  - 볍씨 주머니 열기: 주머니 o개 → o d o 개의 볍씨. (3개면 3d3)', '//  - 볍씨 주머니 열기: 주머니 N개 → Nd3 개의 볍씨. (3개면 3d3, 34개면 34d3 — N ~ 3N)'],
      ['  for (let i = 0; i < o; i++) grains += die(o, rng)', '  for (let i = 0; i < o; i++) grains += die(3, rng) // V.01 Nd3'],
    ],
  },
  { file: 'ui/components/ExploreWidgets.jsx', edits: [['주머니 수만큼 굴린 주사위(주머니 3개면 3d3)만큼 볍씨가 나온다.', '주머니 수(N)만큼 3면 주사위를 굴린 값(Nd3)만큼 볍씨가 나온다. (3개면 3d3 · {n}~{n * 3}개)']] },
  { file: 'game/materialLevels.js', edits: [["what: '주머니 o개 → o d o개'", "what: '주머니 N개 → Nd3개'"]] },
  // ── V.01 본관 지하: 비령에 없는 장치(문헌보관소 들어가기)를 가리키던 힌트 두 곳을 뺀다 ──
  { file: 'game/explore.js', edits: [["함부로 마주할 수 있는 게 아니다.\\n\\n‘더 많은’사람을 모아보거나 ‘도깨비불’ 에 대한 정보를 습득한다면 이 안으로 들어갈 수 있을 것 같다. 그런데 어디서, 어떻게? 그 부분은 시간이 해결해줄 부분인듯 하다.'", "함부로 마주할 수 있는 게 아니다.'"], ["          {\n            when: { insight: [20, null] },\n            mode: 'append',\n            text: '이 문을 열어버릴 수 있을 것 같다. 적당한 힘과 적당한 협업이 가능하다면 그대로 부술 수 있을 것 같단 확신이 뇌리에 꽂힌다. 당신과 비슷한 처지의 사람들을 찾아봐야 할 것 같다.',\n          },\n", '']] },
  // ── V.01 기숙사에서 자면 영력 +50(예전 +100) ──
  {
    file: 'game/progress.js',
    edits: [
      ['export const SLEEP_SPIRIT = 100', 'export const SLEEP_SPIRIT = 50 // V.01 100 → 50'],
      ['일어나면 체력·의지력이 가득 차고, 영력이 +100 (최대 500까지만) 오른다.', '일어나면 체력·의지력이 가득 차고, 영력이 +50 (최대 500까지만) 오른다.'],
      ['/** 푹 자고 일어났을 때 오르는 영력. +100, 단', '/** 푹 자고 일어났을 때 오르는 영력. +50, 단'],
    ],
  },
  { file: 'ui/components/locations/Dormitory.jsx', edits: [['영력이 +100(게이지 최댓값까지)', '영력이 +50(게이지 최댓값까지)']] },
  // ── V.01 테트리스: 화이트 모드에서도 다크 모드 색 그대로 ──
  { file: 'ui/components/minigames/Tetris.jsx', edits: [['    <div className="mx-auto w-full max-w-[26rem]">\n      <div className="flex gap-3">', '    <div className="bry-dark-zone mx-auto w-full max-w-[26rem]" data-tetris-dark>\n      <div className="flex gap-3">']] },
  // ── V.01 고독: (일행) 추가전투에서만 쓴다 · 고독으로 이긴 판은 표시해 클리어 업적에서 뺀다 ──
  {
    file: 'game/mbattle.js',
    edits: [
      ["  if (e.instantKill) {\n", "  if (e.instantKill) {\n    if (!mb.extraFight) return { error: 'extra-only' } // V.01 본편 · 퇴마 실습에서는 쓸 수 없다\n    mb.godok = true\n"],
      ["    enemyId: mb.enemy.id,\n", "    enemyId: mb.enemy.id,\n    godok: !!mb.godok, // V.01 고독으로 끝난 판\n"],
    ],
  },
  // ── V.01 사당 탐사 조건을 시트(비령_조사)에 맞춘다: 표지판 안목 10 · 신위전 [천을 걷어본다] 호전 15 ──
  {
    file: 'game/shrineExplore.js',
    edits: [
      ['export const SHRINE_SIGN_INSIGHT = 20', 'export const SHRINE_SIGN_INSIGHT = 10 // V.01 시트: 안목 10'],
      ['/** 표지판을 읽을 수 있는가 (안목 20 이상) */', '/** 표지판을 읽을 수 있는가 (안목 10 이상) */'],
      ["            caption: '(호전 25 이하일 시)',\n            when: { aggression: [null, 25] },", "            caption: '(호전 15 미만일 시)',\n            when: { aggression: [null, 14] }, // V.01 시트: 호전 15 아래 → 망설인다 / 15 이상 → 걷어낸다(겹치지 않게)"],
    ],
  },
  { file: 'ui/components/locations/Shrine.jsx', edits: [['/** 표지판: 안목 20 이상이면', '/** 표지판: 안목 10 이상이면']] },
  { file: 'game/activities.js', edits: [['// v-B.07: 표지판(안목 20 이상)을', '// v-B.07: 표지판(안목 10 이상 — V.01)을']] },
  { file: 'game/exploreActions.js', edits: [['//  - 사당 표지판: 안목 20 이상이면', '//  - 사당 표지판: 안목 10 이상이면']] },
  // ── V.01 한 주는 일요일 ~ 토요일: 일요일 0시(KST)에 「지난 주」가 된다(랭킹 · 동아리 주간 · 주간 기록 모두) ──
  {
    file: 'game/activityCounters.js',
    edits: [
      ["/** 이 시각이 속한 주의 시작(월요일 00:00 KST)의 UTC ms. 서버의 랭킹 주차 계산과 똑같다. */", "/** 이 시각이 속한 주의 시작(일요일 00:00 KST — V.01)의 UTC ms. 서버의 랭킹 주차 계산(week0)과 똑같다. */"],
      ["  const sinceMon = (dow + 6) % 7\n  return Math.floor(k / DAY_MS) * DAY_MS - sinceMon * DAY_MS - KST_MS", "  const sinceSun = dow // V.01 일요일이 한 주의 첫날\n  return Math.floor(k / DAY_MS) * DAY_MS - sinceSun * DAY_MS - KST_MS"],
      ["  if (player.weekly?.weekStart === ws) return player\n", "  if (player.weekly?.weekStart === ws) return player\n  // V.01 예전(월요일 시작)으로 적힌 이번 주 기록은 지우지 않고 날짜만 일요일로 옮긴다\n  if (player.weekly?.weekStart === ws + DAY_MS) return { ...player, weekly: { ...player.weekly, weekStart: ws } }\n"],
    ],
  },
  { file: 'game/clubs.js', edits: [["(매주 월요일 0시에 새로 정해질 예정)", "(매주 일요일 0시에 새로 정해질 예정)"], ["매주 월요일 0시(KST)에 바뀌는", "매주 일요일 0시(KST)에 바뀌는"]] },
  { file: 'ui/components/RankingPanel.jsx', edits: [["각자의 최고 기록 · 매주 월요일 0시에 리셋", "각자의 최고 기록 · 매주 일요일 0시에 리셋(일 ~ 토)"]] },
  // ── V.01 쇠약 12시간 ──
  { file: 'game/statCalc.js', edits: [["export const WEAK_MS = 24 * 3600 * 1000 // [쇠약] 지속 시간: 리얼타임 24시간", "export const WEAK_MS = 12 * 3600 * 1000 // [쇠약] 지속 시간: 리얼타임 12시간 (V.01: 24시간 → 12시간)"]] },
  { file: 'game/progress.js', edits: [["    // 전투불능: [쇠약] 24시간(다시 쓰러지면 그때부터 24시간으로 갱신).", "    // 전투불능: [쇠약] 12시간(다시 쓰러지면 그때부터 12시간으로 갱신)."]] },
  {
    file: 'game/mbattle.js',
    edits: [
      ["    enemyId: mb.enemy.id,\n", "    enemyId: mb.enemy.id,\n    partySize: mb.enemy.partySize || 1, // V.01 3인용 보스를 2인으로(도깨비불)\n"],
      ["      borrowedPsychic: m.borrowedPsychic||null,\n", "      borrowedPsychic: m.borrowedPsychic||null,\n      bryStat: m.bryStat || {}, // V.01 영능력 얻는 방법(한 판의 기록)\n"],
    ],
  },
  {
    file: 'ui/components/locations/MultiBattle.jsx',
    edits: [
      ["  const me = view.members.find((m) => m.id === meId)\n", "  const me = view.members.find((m) => m.id === meId)\n  // V.01 판이 끝나면 한 번: 내 한 판 기록을 영능력 얻는 방법에 넘긴다(psyUnlock.js)\n  const psyNoted = useRef(false)\n  useEffect(() => {\n    if (!view.over || psyNoted.current || !me) return\n    psyNoted.current = true\n    globalThis.__BRY_PSY_STAT?.(me.bryStat, { party: true, size: view.members.length, win: view.over === 'win', boss: !!view.boss, partySize: view.partySize })\n  }, [view.over, me, view.members.length, view.boss, view.partySize])\n"],
    ],
  },
  // ── V.01 영능력 얻는 방법 세기(psyUnlock.js): 한 판 동안 state.bryStat 에 모은다 ──
  {
    file: 'game/battle.js',
    edits: [
      ["export function playerTurn(state, action, ctx, rng = Math.random) {", "/** V.01 영능력 얻는 방법을 세는 칸(한 판) — psyUnlock.js */\nexport function bryStatAdd(s, k, v = 1, max = false) { const b = { ...(s.bryStat || {}) }; b[k] = max ? Math.max(b[k] || 0, v) : (b[k] || 0) + v; s.bryStat = b; return s }\nexport function playerTurn(state, action, ctx, rng = Math.random) {"],
      ["      s.guard = true\n      ev.push({ kind: 'player', text: '막기 자세를 취했다.' })", "      s.guard = true\n      bryStatAdd(s, 'g')\n      ev.push({ kind: 'player', text: '막기 자세를 취했다.' })"],
      ["  if (act === 'attack') {\n    let r, buffNote = ''", "  if (act === 'attack') {\n    bryStatAdd(s, 'a'); if (ctx.rash) bryStatAdd(s, 'rash')\n    let r, buffNote = ''"],
      ["    mpCost = mpCostOf(stats, amount)\n    const n = scanTurns(stats, s.enemy, amount)", "    mpCost = mpCostOf(stats, amount)\n    bryStatAdd(s, 'sc', mpCost, true)\n    const n = scanTurns(stats, s.enemy, amount)"],
      ["    s.queue = [reroll, ...s.queue.slice(1)]", "    s.queue = [reroll, ...s.queue.slice(1)]\n    bryStatAdd(s, 'mist')"],
      ["  return { ...r, state: s, events: ev, mpCost }\n}", "  if (mpCost > 0) bryStatAdd(s, 'mp', mpCost)\n  return { ...r, state: s, events: ev, mpCost }\n}"],
    ],
  },
  {
    file: 'game/mbattle.js',
    edits: [
      ["    if (rr.hit) m.act = { action: 'attack', forced: true }", "    if (rr.hit) m.act = { action: 'attack', forced: true, rash: true }"],
      ["forced: !!act.forced }, rng)", "forced: !!act.forced, rash: !!act.rash }, rng)"],
      ["  m.ps = r.state.ps || {}\n  mb.es = r.state.es || {}", "  m.ps = r.state.ps || {}\n  if (r.state.bryStat) m.bryStat = r.state.bryStat\n  mb.es = r.state.es || {}"],
      ["    t.php = r.state.php\n    t.phpMax = r.state.phpMax ?? t.phpMax", "    t.php = r.state.php\n    if (prevPhp > t.php) { const b = { ...(t.bryStat || {}) }; b.hit = (b.hit || 0) + 1; if (intent === 'smash' && !v.guard) b.smash = (b.smash || 0) + 1; t.bryStat = b }\n    t.phpMax = r.state.phpMax ?? t.phpMax"],
      ["function finishIfOver(mb) {\n  if (mb.over) return true", "function finishIfOver(mb) {\n  // V.01 3인 전투에서 다른 일행이 모두 쓰러지고 혼자 남았다(내려쬐는 빛)\n  if (mb.members.length === 3 && aliveOf(mb).length === 1 && mb.members.filter((x) => x.status === 'down' || x.pendingDeath).length === 2) { const x = aliveOf(mb)[0]; x.bryStat = { ...(x.bryStat || {}), alone: 1 } }\n  if (mb.over) return true"],
    ],
  },
  {
    file: 'ui/components/locations/Battle.jsx',
    edits: [
      ["        resolve(state, 'attack', { forced: true }) // 돌발로 억지로 움직인 턴은 '직접 고른 턴'이 아니다 (칠성낙인)", "        resolve(state, 'attack', { forced: true, rash: true }) // 돌발로 억지로 움직인 턴은 '직접 고른 턴'이 아니다 (칠성낙인)"],
      ["      onFinish({ win: state.over === 'win', fled: state.over === 'fled', enemy: state.enemy, hp: state.php, mp: mpRef.current, log: fullLogRef.current })", "      globalThis.__BRY_PSY_STAT?.(state.bryStat, { party: false, size: 1, win: state.over === 'win', boss: !!state.enemy?.boss, partySize: state.enemy?.partySize }) // V.01 영능력 얻는 방법\n      onFinish({ win: state.over === 'win', fled: state.over === 'fled', enemy: state.enemy, hp: state.php, mp: mpRef.current, log: fullLogRef.current })"],
    ],
  },
  {
    file: 'game/progress.js',
    edits: [
      ["    p = bumpWeekly(p, rs.kind === 'bed' ? 'nurseRest' : 'nurseCounsel', 1, now)", "    p = bumpWeekly(p, rs.kind === 'bed' ? 'nurseRest' : 'nurseCounsel', 1, now)\n    p = { ...p, psyProg: { ...(p.psyProg || {}), nurse: (p.psyProg?.nurse || 0) + 1 } } // V.01 형상 기억: 양호실 이용(누적)"],
    ],
  },
  // ── V.01 영능력 점검: 혼자 · 일행 전투에서 다르게 돌던 것 맞추기 ──
  {
    file: 'game/battle.js',
    edits: [
      // 생존본능: 효험을 걸어도 도주 확률이 같으니(신속 그대로) 의지력 10을 받지 않는다
      ["  const buffed = !!ctx.buff && mpNow >= mpCostOf(stats, BUFF_COST)", "  const buffed = false // V.01 생존본능은 효험과 상관없다 — 효험 의지력을 받지 않는다"],
      // 형상 기억: 「100까지」 회복 — 최대 체력을 넘지 않고, 이미 100보다 많으면 깎지 않는다
      ["    if (healSelf) s.php = 100", "    if (healSelf) s.php = Math.max(Math.floor(s.php), Math.min(s.phpMax ?? 100, 100))"],
      ["${healSelf ? '자신의' : '일행의'} 체력을 100으로 되돌렸다", "${healSelf ? '자신의' : '일행의'} 체력을 100까지 되돌렸다(최대 체력은 넘지 않는다)"],
      // 벽사진경: 일행의 의지력을 채우는 영능력 — 혼자 싸울 때는 의지력만 날아가므로 쓰지 못하게
      ["    if (id === 'earth-step' && state.myTurns > 0)", "    if (id === 'warding-scripture' && !state.party)\n      return { state, events: [{ kind: 'warn', text: '벽사진경은 일행 전투에서만 쓸 수 있다.' }], mpCost: 0, invalid: true }\n    if (id === 'earth-step' && state.myTurns > 0)"],
    ],
  },
  {
    file: 'game/mbattle.js',
    edits: [
      ["if (healed) healed.php = Math.min(healed.phpMax, 100)", "if (healed) healed.php = Math.max(healed.php, Math.min(healed.phpMax, 100)) // V.01 100까지 — 더 많으면 그대로"],
      // 벽사진경을 나에게 쓰면 아래(selfMpRestoration)에서 한 번만 채운다 — 예전엔 두 번 채워져 의지력이 늘었다
      ["if (target) target.mp = Math.min(target.mpMax, target.mp + (r.healMpAmount || 0))", "if (target && target.id !== m.id) target.mp = Math.min(target.mpMax, target.mp + (r.healMpAmount || 0))"],
      // 진리의 어둠: 내가 바친 의지력만큼 다른 일행이 받는다(의지력이 0인 일행도 받는다)
      ["x.mp+Math.floor(x.mp*0.5)", "x.mp+Math.max(0,Math.floor(r.shareMpAmount||0))"],
      // 영력결계 중에도 쓸 수 있는 「적을 노리지 않는」 영능력 — 혼자 싸울 때와 같은 목록
      ["export const BARRIER_ALLY_SKILLS = ['survival', 'echo-form', 'falling-light', 'karmic-recompense', 'warding-scripture', 'earth-step', 'seven-stars','steal-agwi','steal-geumdwaeji','steal-geuseundae-2','steal-mangtae-halabeom','steal-songaksi','steal-imae-mangryang','steal-myogwi','steal-dokgak-gwi']", "export const BARRIER_ALLY_SKILLS = ['survival', 'echo-form', 'falling-light', 'karmic-recompense', 'warding-scripture', 'earth-step', 'seven-stars','steal-agwi','steal-geumdwaeji','steal-geuseundae-2','steal-mangtae-halabeom','steal-songaksi','steal-imae-mangryang','steal-myogwi','steal-dokgak-gwi','steal-scarecrow','steal-mongdangbi','steal-gumiho-2','steal-noho-seung','steal-chokru-gwi','steal-yeoksin-2','steal-geumdwaeji-2']"],
    ],
  },
  {
    file: 'ui/components/locations/Battle.jsx',
    edits: [
      ["(id === 'survival' || id === 'monkey-paw' || id === 'dokkaebi-fire')", "(id === 'monkey-paw' || id === 'dokkaebi-fire')"],
      ["    if (barrierOn(cur.enemy) && !['survival','echo-form','falling-light','karmic-recompense','earth-step','seven-stars','warding-scripture','steal-geumdwaeji','steal-songaksi','steal-myogwi','steal-dokgak-gwi'].includes(id)) {", "    if (barrierOn(cur.enemy) && !['survival', 'echo-form', 'falling-light', 'karmic-recompense', 'warding-scripture', 'earth-step', 'seven-stars','steal-agwi','steal-geumdwaeji','steal-geuseundae-2','steal-mangtae-halabeom','steal-songaksi','steal-imae-mangryang','steal-myogwi','steal-dokgak-gwi','steal-scarecrow','steal-mongdangbi','steal-gumiho-2','steal-noho-seung','steal-chokru-gwi','steal-yeoksin-2','steal-geumdwaeji-2'].includes(id)) {"],
      // 칠성낙인: 일행 전투처럼 혼자 싸울 때도 영능력 공격(원숭이 손 · 빼앗은 영능력)에 더한 호전이 실린다
      ["      r = psychicTurn(pre.state, id, {\n        stats,\n", "      r = psychicTurn(pre.state, id, {\n        stats: cur.starBonus ? withHidden(stats, { aggression: stats.aggression + cur.starBonus }) : stats,\n"],
    ],
  },
  // ── V.01 매점 판매가: 개척에서 나오는 재료는 「그 재료를 주는 가장 쉬운 개척 터의 레벨(관련 스탯 평균)」로 값을 정한다 ──
  //   예전에는 칸마다 제각각인 칸 레벨 ÷ 4 라서, 같은 터에서도 들쑥날쑥했다(벽돌 4냥 · 취나물 3냥 …).
  //   식물 · 장애물: 1 + 터 레벨 × 0.6 · 동물: 그 1.25배 · 드물게 나오면 √확률로 나눠 더 비싸게 · 영물: 8 + 터 레벨 × 2.6 · 요괴: 단계 × 5
  {
    file: 'game/sell.js',
    edits: [
      ["    for (const n of [...(site.nodes ?? []), ...spirits]) {\n      const sp = HUNT_SPECIES[n.species]\n      for (const r of sp?.rewards ?? []) {\n        const chance = Math.max(0.05, r.chance ?? 1)\n        const v = sp.kind === 'spirit' ? Math.round(n.level / 3) + 10 : Math.round(n.level / 4 / Math.sqrt(chance))\n        put(r.item, Math.max(1, v))\n      }\n    }",
       "    const L = Number.isFinite(site.targetStat) ? site.targetStat : 1\n    for (const n of [...(site.nodes ?? []), ...spirits]) {\n      const sp = HUNT_SPECIES[n.species]\n      for (const r of sp?.rewards ?? []) {\n        const chance = Math.max(0.05, r.chance ?? 1)\n        const base = 1 + L * 0.6\n        const v = sp.kind === 'spirit' ? Math.round(8 + L * 2.6) : Math.round(base * (sp.kind === 'animal' ? 1.25 : 1) / Math.sqrt(chance))\n        put(r.item, Math.max(1, v))\n      }\n    }"],
    ],
  },
  // ── vC.06 개척 터: 레벨을 만렙 40 기준으로 · 이름 · 설명 · 순서(huntLevels.js) · 개척 기록 칸 고정 ──
  {
    file: 'game/huntSites.js',
    edits: [
      ["import { TRAIL_SPECIES, TRAILS } from './huntTrails.js'", "import { TRAIL_SPECIES, TRAILS } from './huntTrails.js'\nimport { remapHuntSites as __remapHunt } from '@story/huntLevels.js'"],
      ["/* 구형 길 분할 목록은 v79부터 사용하지 않는다.", "__remapHunt(HUNT_SITES, HUNT_PATHS, HUNT_SPECIES) // vC.06 · vD.01 재료는 터 두 곳까지\n\n/* 구형 길 분할 목록은 v79부터 사용하지 않는다."],
    ],
  },
  {
    file: 'ui/components/locations/HuntField.jsx',
    edits: [
      ["{site.theme && <p className=\"mt-1 text-xs leading-relaxed text-paper/65\" data-site-note>{site.theme} — {site.note} <span className=\"text-paper/45\">(관련 스탯 평균 {site.targetStat} 안팎이면 수월하다.",
       "{site.note && <p className=\"mt-1 text-xs leading-relaxed text-paper/65\" data-site-note>{site.note} <span className=\"text-paper/45\">(관련 스탯 평균 {site.targetStat} 안팎이면 수월하다."],
      ["{current.log.map((text, i) => <li key={i}>{text}</li>)}</ol>", "{[...current.log].reverse().map((text, i) => <li key={current.log.length - i}>{text}</li>)}</ol>"],
      ["          <p className=\"mt-4 text-xs text-gold\">획득: ", "          <p className=\"mt-4 h-9 overflow-y-auto text-xs leading-snug text-gold\" data-hunt-gained>획득: "],
      ["<ol className=\"mt-2 max-h-36 space-y-1 overflow-auto text-xs text-paper/70\" aria-label=\"개척 기록\"", "<ol className=\"mt-2 flex h-40 flex-col-reverse gap-1 overflow-y-auto overscroll-contain rounded border border-edge/15 p-2 text-xs text-paper/70\" data-hunt-log aria-label=\"개척 기록\""],
    ],
  },
  // ── vC.06 제작법 보기: [레벨 순서대로 보기] · [가나다순으로 보기] ──
  {
    file: 'ui/components/RecipeBook.jsx',
    edits: [
      ["  const rows = listed\n    .filter(({ r }) => !onlyCan || free || canMake(r))\n    .sort((a, b) => (itemOf(a.r.result)?.name ?? '').localeCompare(itemOf(b.r.result)?.name ?? '', 'ko'))",
       "  const [order, setOrder] = useState(() => { try { return localStorage.getItem('recipeOrder') === 'lv' ? 'lv' : 'name' } catch { return 'name' } })\n  const pickOrder = (o) => { setOrder(o); try { localStorage.setItem('recipeOrder', o) } catch { /* 무시 */ } }\n  const byName = (a, b) => (itemOf(a.r.result)?.name ?? '').localeCompare(itemOf(b.r.result)?.name ?? '', 'ko', { numeric: true })\n  const rows = listed\n    .filter(({ r }) => !onlyCan || free || canMake(r))\n    .sort((a, b) => (order === 'lv' ? (a.lv ?? 1e9) - (b.lv ?? 1e9) : 0) || byName(a, b))"],
      ["    <div data-recipe-book>\n", "    <div data-recipe-book>\n      <div className=\"mb-2 flex flex-wrap gap-1.5\" role=\"group\" aria-label=\"제작법 정렬\" data-recipe-order>\n        <button type=\"button\" aria-pressed={order === 'lv'} data-recipe-order-lv onClick={() => pickOrder('lv')} className={`flat-chip border px-3 py-1 text-xs ${order === 'lv' ? 'border-gold/60 text-gold' : 'border-edge/25 text-paper/70'}`}>레벨 순서대로 보기</button>\n        <button type=\"button\" aria-pressed={order === 'name'} data-recipe-order-name onClick={() => pickOrder('name')} className={`flat-chip border px-3 py-1 text-xs ${order === 'name' ? 'border-gold/60 text-gold' : 'border-edge/25 text-paper/70'}`}>가나다순으로 보기</button>\n      </div>\n"],
    ],
  },
  // ── vC.06 조사 글: typeAuto(ms)가 있으면 누르지 않아도 그만큼 뒤에 이어지는 글이 저절로 타이핑된다(비품실 안내사항: 3초) ──
  {
    file: 'ui/components/Scene.jsx',
    edits: [
      ["  useAnyClick(!!typeText && typed < 0, () => setTyped(0))\n", "  useAnyClick(!!typeText && typed < 0 && !node.typeAuto, () => setTyped(0))\n  useEffect(() => {\n    if (!typeText || typed >= 0 || !node.typeAuto) return undefined\n    const t = setTimeout(() => setTyped(0), node.typeAuto)\n    return () => clearTimeout(t)\n  }, [typeText, typed, node.typeAuto]) // eslint-disable-line react-hooks/exhaustive-deps\n"],
      ["{typed < 0 ? <span className=\"text-[11px] text-paper/40\">(화면을 누르면 이어서 읽힌다)</span>", "{typed < 0 ? (node.typeAuto ? null : <span className=\"text-[11px] text-paper/40\">(화면을 누르면 이어서 읽힌다)</span>)"],
    ],
  },
  // ── vC.06 몸의 이상(ailments.js): 육조 스탯 보정 · 혼자 하는 전투의 라운드 피해 · 낫게 하는 물건 ──
  {
    file: 'game/statCalc.js',
    edits: [
      ["import { equipOf, gearBonus, specialEnhOf, trinketFx, weaponFx } from './items.js'", "import { equipOf, gearBonus, specialEnhOf, trinketFx, weaponFx } from './items.js'\nimport { ailmentStatBonus as __ailStat } from '@story/ailments.js'"],
      ["  const bonus = { ...gearBonus(player) }\n", "  const bonus = { ...gearBonus(player) }\n  for (const [k, v] of Object.entries(__ailStat(player, now))) bonus[k] = (bonus[k] || 0) + v // vC.06 몸의 이상\n"],
      ["(weak ? Math.max(1, Math.floor(v / 2)) : v) + (bonus[k] || 0)]))", "Math.max(1, (weak ? Math.max(1, Math.floor(v / 2)) : v) + (bonus[k] || 0))]))"],
    ],
  },
  {
    file: 'game/battle.js',
    edits: [
      ["    if (s.ps.poison > 0 && s.php > 0) tickHurt(", "    for (const t of __ailRound()) { if (s.php <= 1) break; const d = Math.min(s.php - 1, t.dmg); s.php -= d; ev.push({ kind: 'warn', text: `${t.text} 체력 ${d}을(를) 잃었다.` }) } // vC.06 몸의 이상(쓰러지지는 않는다)\n    if (s.ps.poison > 0 && s.php > 0) tickHurt("],
      ["export const ENEMIES = [", "import { ailmentRoundTicks as __ailRound } from '@story/ailments.js'\nexport const ENEMIES = ["],
    ],
  },
  // ── vC.06 소지품: 테두리 색 안내 · 몸의 이상 표시 ──
  {
    file: 'ui/components/InventoryModal.jsx',
    edits: [
      ['<p className="mt-4 text-[11px] tracking-widest text-paper/55">가진 물건</p>', '<p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tracking-widest text-paper/55"><span>가진 물건</span><span className="text-[10px] tracking-normal" data-kind-legend><b style={{ color: \'#e3bf6a\' }}>▢ 장비</b> · <b style={{ color: \'#5fb3c2\' }}>▢ 완성품</b> · <b style={{ color: \'#8d9c6f\' }}>▢ 재료</b> <span className="text-paper/40">(테두리 색)</span></span></p>'],
    ],
  },
  // ── vC.06 수업 미니게임 창: 위아래로 더 넉넉하게(화면 높이의 94%까지, 위 여백도 줄인다) ──
  {
    file: 'ui/components/GameModal.jsx',
    edits: [
      ['className="pointer-events-none fixed inset-0 z-[65] flex items-start justify-center p-2 pt-14 sm:p-4 sm:pt-16"', 'className="pointer-events-none fixed inset-0 z-[65] flex items-start justify-center p-2 pt-3 sm:p-4 sm:pt-6" data-game-modal-wrap'],
      ['className={`pointer-events-auto ink-panel max-h-[75vh] w-full overflow-y-auto', 'className={`pointer-events-auto ink-panel max-h-[94dvh] min-h-[min(640px,88dvh)] w-full overflow-y-auto'],
    ],
  },
  // ── vC.06 동아리 활동: 내 동아리 부실에 오면 [오늘의 할일] · [이번주에 할일]이 바로 보인다(ClubQuests.jsx) ──
  {
    file: 'ui/components/ClubRoomPanel.jsx',
    edits: [
      ["import { clubOf as clubMetaOf } from '../../game/clubs'", "import { clubOf as clubMetaOf } from '../../game/clubs'\nimport ClubQuests from '@story/ClubQuests.jsx'"],
      ["        <button type=\"button\" onClick={() => setTab('activity')} className=\"flat-btn-ghost !py-1 text-xs\">\n          동아리 활동하기\n        </button>\n", ""],
      ["      {tab === 'activity' && (\n        <div className=\"mt-4 rounded-lg bg-shade/25 p-3\">\n          <p className=\"text-sm text-paper/60\">(준비 중)</p>\n        </div>\n      )}\n", "      {sameClub ? <ClubQuests clubId={clubId} /> : <p className=\"mt-3 text-[11px] text-paper/45\">이 동아리에 가입하면 부실에서 [오늘의 할일] · [이번주에 할일]을 할 수 있다.</p>}\n"],
    ],
  },
  // ── vC.06 인물의 부탁: 조사 장소마다 [이 장소에서 받을 수 있는 퀘스트](NpcQuests.jsx) — 본관 · 별관 · 비령산 (사당 제외) ──
  {
    file: 'ui/components/locations/Explore.jsx',
    edits: [
      ["import { GotoInfirmary, LockerSpot, StudentList } from '../ExploreWidgets'", "import { GotoInfirmary, LockerSpot, StudentList } from '../ExploreWidgets'\nimport NpcQuests from '@story/NpcQuests.jsx'"],
      ["                onShow={(node, paras) => paras.length && onInvestigate?.(floor.name, node.name, paras.join(' ').replace(/\\*+|~~/g, ''))}\n              />\n", "                onShow={(node, paras) => paras.length && onInvestigate?.(floor.name, node.name, paras.join(' ').replace(/\\*+|~~/g, ''))}\n              />\n              <NpcQuests place={`mainHall:${floor.id}:${area.id}`} />\n"],
    ],
  },
  {
    file: 'ui/components/locations/Annex.jsx',
    edits: [
      ["import ClubRoomPanel from '../ClubRoomPanel'", "import ClubRoomPanel from '../ClubRoomPanel'\nimport NpcQuests from '@story/NpcQuests.jsx'"],
      ["                <Scene key={`${room.id}:${visit}`} root={room} ctx={ctx} scope={`annex:${floor.id}:${room.id}`} onHome={home} />\n              </div>\n", "                <Scene key={`${room.id}:${visit}`} root={room} ctx={ctx} scope={`annex:${floor.id}:${room.id}`} onHome={home} />\n              </div>\n              <NpcQuests place={`annex:${floor.id}:${room.id}`} />\n"],
    ],
  },
  {
    file: 'ui/components/locations/Hike.jsx',
    edits: [
      ["import { HIKE_PATHS, hikeSpotKey, OUTSIDE_GUIDE_LINES } from '../../../game/hike'", "import { HIKE_PATHS, hikeSpotKey, OUTSIDE_GUIDE_LINES } from '../../../game/hike'\nimport NpcQuests from '@story/NpcQuests.jsx'"],
      ["          <Scene key={`${spot.id}:${visit}`} root={spot} ctx={ctx} scope={hikeSpotKey(pathId, spot.id, branchId)} onHome={home} renderWidget={renderWidget} />\n", "          <Scene key={`${spot.id}:${visit}`} root={spot} ctx={ctx} scope={hikeSpotKey(pathId, spot.id, branchId)} onHome={home} renderWidget={renderWidget} />\n          <NpcQuests place={hikeSpotKey(pathId, spot.id, branchId)} />\n"],
    ],
  },
  // ── vC.06 본편 1인 전투: 다인 전투 화면을 혼자 쓸 때는 「1인 전투」로 적는다 ──
  {
    file: 'ui/components/locations/MultiBattle.jsx',
    edits: [
      ['          다인 전투 · 라운드 <b className="font-serif text-base text-paper">{view.round}</b>', '          {view.members.length > 1 ? \'다인 전투\' : \'1인 전투\'} · 라운드 <b className="font-serif text-base text-paper">{view.round}</b>'],
      ['text-[10px] text-gold">{MULTI_TAG}</span>', 'text-[10px] text-gold">{view.members.length > 1 ? MULTI_TAG : \'1인 전투\'}</span>'],
    ],
  },
  // ── vC.07.3 일행 전투: 상대 카드마다 [일행과 함께 겨루기](RoomFight.jsx) — 추가전투 · 퇴마 실습 모두 ──
  {
    file: 'ui/components/locations/Battle.jsx',
    edits: [
      ["import { MULTI_TAG, isMulti } from '../../../game/mbattle'", "import { MULTI_TAG, isMulti } from '../../../game/mbattle'\nimport RoomFight from '@story/RoomFight.jsx'"],
      [`                  <button type="button" disabled={!!slowFight} onClick={() => requestStart(e.id)} className="flat-btn flat-btn-fight mt-3 justify-center">
                    <Swords size={15} aria-hidden />
                    겨루기
                  </button>
                )}
`, `                  <button type="button" disabled={!!slowFight} onClick={() => requestStart(e.id)} className="flat-btn flat-btn-fight mt-3 justify-center">
                    <Swords size={15} aria-hidden />
                    겨루기
                  </button>
                )}
                {!isMulti(e) && <RoomFight enemy={e} disabled={!!slowFight} />}
`],
      ["`‘${MULTI_TAG}’ — 일행(파티) 상태로만 참여할 수 있다.`}</p>", "`‘${MULTI_TAG}’ — 일행(파티) 상태로만 참여할 수 있다. 머리띠의 [접속자 확인하기]에서 초대해 일행을 만들면 [겨루기]가 열린다.`}</p>"],
      ["`‘${MULTI_TAG}’ — 일행에게 초대가 가고, 수락한 사람들이 함께 싸운다.`", "`‘${MULTI_TAG}’ — 도깨비들의 터 일행에게 알림이 가고, [함께 싸운다]를 누른 사람들이 같이 싸운다(세 명까지).`"],
    ],
  },
  // ── vC.07.6 보스 전투 준비: 본편 보스(패턴이 있는 이야기 상대)도 보스처럼 아이템 3개 · 영능력 2개만 가져간다(bringLimit).
  //    보관고 보스(boss: true)는 기믹까지 그대로, 이야기 보스는 기믹 없이 가져가기 제한만 건다 ──
  {
    file: 'game/mbattle.js',
    edits: [
      ["  (!enemy?.boss || (Array.isArray(member.psychicBring) && member.psychicBring.includes('spirit-barrier')))", "  (!(enemy?.boss || enemy?.bringLimit) || (Array.isArray(member.psychicBring) && member.psychicBring.includes('spirit-barrier')))"],
      ["  // 언어장벽 (v79.0.7): 1단계 간파는 턴을 쓰지 않는다.", "  if (a === 'psychic' && mb.enemy.bringLimit && !mb.enemy.boss && Array.isArray(m.psychicBring) && !m.psychicBring.includes(act.psychic) && !((m.borrowPsychic || 0) > 0 && !(m.psychics || []).includes(act.psychic))) return { error: 'not-brought' }\n  // 언어장벽 (v79.0.7): 1단계 간파는 턴을 쓰지 않는다."],
      ["    if (mb.enemy.boss) m.bring = { ...m.bring, [item.id]: m.bring[item.id] - 1 }", "    if ((mb.enemy.boss || mb.enemy.bringLimit) && m.bring) m.bring = { ...m.bring, [item.id]: m.bring[item.id] - 1 }"],
      ["  if (mb.enemy.boss) {\n    if ((m.bring?.[item.id] || 0) < 1) return { error: 'not-brought' }", "  if (mb.enemy.boss || mb.enemy.bringLimit) {\n    if ((m.bring?.[item.id] || 0) < 1) return { error: 'not-brought' }"],
      ["    boss: !!mb.enemy.boss,\n    rage: mb.rage || 0,", "    boss: !!mb.enemy.boss,\n    bringLimit: !!(mb.enemy.boss || mb.enemy.bringLimit),\n    rage: mb.rage || 0,"],
      // vC.07.6 빼앗은 영능력 · 일행 전투: 저주 털어내기(cl) · 쓸수록 세지는 것(es) · 부적 되찾기 횟수(chU)가 판에 남고, 의지력 회복은 그 사람의 최대치까지
      ["  barrierBroken: !!m.barrierBroken,\n})", "  barrierBroken: !!m.barrierBroken,\n  stealUses: m.stealUses || {},\n})"],
      ["  m.bound = r.state.bound\n", "  m.bound = r.state.bound\n  if (act.action === 'psychic' && String(act.psychic).startsWith('steal-')) { m.curse = r.state.curse ?? m.curse; m.stealUses = r.state.stealUses ?? m.stealUses }\n"],
    ],
  },
  {
    file: 'ui/components/locations/MultiBattle.jsx',
    edits: [
      ["(!view.boss || me?.psychicBring?.includes('spirit-barrier'))", "(!view.bringLimit || me?.psychicBring?.includes('spirit-barrier'))"],
      ["      {view.boss && (\n", "      {view.bringLimit && (\n"],
      ["          보스 전투 — 가져온 아이템만 쓸 수 있다", "          보스 전투 — 가져온 아이템 · 영능력만 쓸 수 있다"],
      ["p.id===me?.borrowedPsychic || !view.boss || !Array.isArray(me?.psychicBring)", "p.id===me?.borrowedPsychic || !view.bringLimit || !Array.isArray(me?.psychicBring)"],
    ],
  },
  // ── vD.01 금역 [산 탐사] → [뒷산 탐사] ──
  { file: 'ui/components/locations/Hike.jsx', edits: [['    <section aria-label="산 탐사">\n      <h2 className="font-serif text-2xl text-gold">산 탐사</h2>', '    <section aria-label="뒷산 탐사">\n      <h2 className="font-serif text-2xl text-gold">뒷산 탐사</h2>']] },
  { file: 'game/activities.js', edits: [["{ id: 'hike', label: '산 탐사', icon: Mountain }", "{ id: 'hike', label: '뒷산 탐사', icon: Mountain }"]] },
  // ── vD.01 개척: 성공 덤(부산물)은 칸마다 정한 것(huntLevels.js rebalanceHuntMaterials) ──
  { file: 'game/huntField.js', edits: [['    const bonus = HUNT_BONUSES[node.kind]', '    const bonus = node.bonus ?? HUNT_BONUSES[node.kind]']] },
  // ── vD.02 텃밭 씨앗을 한 번에 여러 개(1~99) ──
  {
    file: 'ui/components/locations/Garden.jsx',
    edits: [
      ["const CROP_COLORS = ['#b77568',", "/** vD.02 씨앗 여러 개 사기: 수를 고르고 [구매] */\nfunction SeedBuy({ id, money, onBuy }) {\n  const [n, setN] = useState(1)\n  const max = Math.max(1, Math.min(99, Math.floor((money || 0) / SEED_PRICE)))\n  const q = Math.max(1, Math.min(99, n))\n  return (<div className=\"flex shrink-0 items-center gap-1\" data-seed-buy={id}>\n    <button type=\"button\" className=\"flat-chip !px-1.5 !py-0.5 text-xs\" aria-label=\"하나 덜\" onClick={() => setN((v) => Math.max(1, v - 1))}>−</button>\n    <input type=\"number\" min={1} max={99} value={q} onChange={(e) => setN(Math.max(1, Math.min(99, Math.floor(Number(e.target.value) || 1))))} className=\"w-11 rounded border border-edge/30 bg-transparent px-1 py-0.5 text-center text-xs text-paper\" aria-label=\"살 개수\" data-seed-qty={id} />\n    <button type=\"button\" className=\"flat-chip !px-1.5 !py-0.5 text-xs\" aria-label=\"하나 더\" onClick={() => setN((v) => Math.min(99, v + 1))}>+</button>\n    <button type=\"button\" className=\"flat-chip !px-1.5 !py-0.5 text-[11px]\" onClick={() => setN(max)} title=\"가진 냥으로 살 수 있는 만큼\">최대</button>\n    <button type=\"button\" className=\"flat-btn !py-1 text-xs disabled:opacity-40\" disabled={(money || 0) < SEED_PRICE * q} onClick={() => onBuy(q)} data-buy-seed={id}>구매 · {SEED_PRICE * q}냥</button>\n  </div>)\n}\nconst CROP_COLORS = ['#b77568',"],
      ["{GARDEN_CROPS.map(crop => <div key={crop.id} className=\"flex items-center gap-2", "{GARDEN_CROPS.map(crop => <div key={crop.id} className=\"flex flex-wrap items-center gap-2"],
      ["{GARDEN_EXTRA_SEEDS.map(seed => <div key={seed.id} className=\"flex items-center gap-2", "{GARDEN_EXTRA_SEEDS.map(seed => <div key={seed.id} className=\"flex flex-wrap items-center gap-2"],
      ["<button type=\"button\" className=\"flat-btn shrink-0 !py-1 text-xs disabled:opacity-40\" disabled={player.money < SEED_PRICE} onClick={() => action('buy', {seedId:crop.seedId})} data-buy-seed={crop.seedId}>구매</button>", "<SeedBuy id={crop.seedId} money={player.money} onBuy={(n) => action('buy', { seedId: crop.seedId, n })} />"],
      ["<button type=\"button\" className=\"flat-btn shrink-0 !py-1 text-xs disabled:opacity-40\" disabled={player.money < SEED_PRICE} onClick={() => action('buy', {seedId:seed.id})} data-buy-seed={seed.id}>구매</button>", "<SeedBuy id={seed.id} money={player.money} onBuy={(n) => action('buy', { seedId: seed.id, n })} />"],
    ],
  },
  // ── vD.02 양호실 물품은 매점 진열대에 올리지 않는다(양호실에서만 판다) ──
  { file: 'game/items.js', edits: [["export const STORE_ITEMS = ITEMS.filter((i) => i.price != null && i.storeOnly !== 'garden')", "export const STORE_ITEMS = ITEMS.filter((i) => i.price != null && i.storeOnly !== 'garden' && i.storeOnly !== 'infirmary')"]] },
  // ── vD.02 아이템 태그 검색: [[태그]] 를 검색어에 담아 여러 개를 함께 고른다(모두 가진 것만) · 효과로 알아서 붙는 태그 ──
  {
    file: 'game/itemSearch.js',
    edits: [
      ["/** 검색어가 비었으면 항상 참. */\nexport function itemMatches(item, query) {\n  const q = norm(query)",
       `/** vD.02 태그: 원래 태그 + 효과로 알아서 붙는 태그 */
const E_TAGS = [
  ['#체력 회복', (e) => e.hp > 0 || e.hpFull || e.giveHp], ['#의지력 회복', (e) => e.mp > 0 || e.mpFull || e.giveMp || e.mpStats],
  ['#기운(버프)', (e) => e.buff || e.buffs || e.buffAll || e.randomBuff || e.timed], ['#몸의 이상', (e) => e.cureAil || e.shortenAil || e.ailGuard],
  ['#쇠약', (e) => e.cureWeak || e.weakCap != null], ['#영력', (e) => e.spirit], ['#피해 줄이기', (e) => e.dmgCut], ['#공격', (e) => e.enemyHit || e.boost],
  ['#부활', (e) => e.revive], ['#간파', (e) => e.reveal], ['#부적', (e) => e.charms],
]
export function itemTags(item) {
  const out = new Set(item?.tags ?? [])
  const e = item?.effect ?? {}
  for (const [t, f] of E_TAGS) if (f(e)) out.add(t)
  if (e.hunt) out.add('#개척')
  if (item?.battle || e.onlyBattle || (item?.tags ?? []).includes('전투 중 사용 가능')) out.add('#전투') // V.01-31 전투에서 쓸 수 있는 것은 모두
  if (item?.kind === 'material') out.add('재료')
  if (item?.kind === 'gear' || item?.slot) out.add('#장비')
  if (['food', 'drink'].includes(item?.kind) || item?.cook) out.add('#음식')
  if (item?.storeOnly === 'infirmary') out.add('#양호실')
  return [...out]
}
/** 고를 수 있는 태그(자주 쓰는 순) */
export const SEARCH_TAGS = ['#체력 회복', '#의지력 회복', '#기운(버프)', '#몸의 이상', '#쇠약', '#영력', '#전투', '#턴소모無', '#턴소모有', '#공격', '#피해 줄이기', '#부활', '#간파', '#부적', '#개척', '#음식', '#양호실', '#장비', '재료', '완성품', '본편', '전리품', '일행', '장신구', '무구', '특수 강화 패']
export const splitTagQuery = (query) => { const tags = []; const text = String(query ?? '').replace(/\\[\\[([^\\]]+)\\]\\]/g, (_, t) => { tags.push(t); return ' ' }).trim(); return { text, tags } }
export const joinTagQuery = (text, tags) => [String(text ?? '').trim(), ...tags.map((t) => \`[[\${t}]]\`)].filter(Boolean).join(' ')
/** 검색어가 비었으면 항상 참. */
export function itemMatches(item, query0) {
  const { text, tags } = splitTagQuery(query0)
  if (tags.length) { if (!item) return false; const have = itemTags(item); if (!tags.every((t) => have.includes(t))) return false }
  const query = text
  const q = norm(query)`],
    ],
  },
  {
    file: 'ui/components/ItemSearchBox.jsx',
    edits: [
      ["import { Search, X } from 'lucide-react'", "import { Search, X } from 'lucide-react'\nimport { useState } from 'react'\nimport { SEARCH_TAGS, splitTagQuery, joinTagQuery } from '../../game/itemSearch'"],
      ["export default function ItemSearchBox({ value, onChange, label = '아이템 검색', count, total, className = '' }) {\n  return <div className={`flex items-center gap-2 ${className}`}>",
       "export default function ItemSearchBox({ value, onChange, label = '아이템 검색', count, total, className = '' }) {\n  // vD.02 태그 고르기(여러 개 · 모두 가진 것만)\n  const [open, setOpen] = useState(false)\n  const { text, tags } = splitTagQuery(value)\n  const setText = (t) => onChange(joinTagQuery(t, tags))\n  const flip = (t) => onChange(joinTagQuery(text, tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t]))\n  return <div className={className}><div className=\"flex items-center gap-2\">"],
      ["<input type=\"search\" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}", "<input type=\"search\" aria-label={label} value={text} onChange={(e) => setText(e.target.value)}"],
      ["{value && <button type=\"button\" aria-label=\"검색어 지우기\" onClick={() => onChange('')} className=\"shrink-0 text-paper/50 hover:text-paper\"><X size={14} aria-hidden /></button>}\n    </label>",
       "{value && <button type=\"button\" aria-label=\"검색어 지우기\" onClick={() => onChange('')} className=\"shrink-0 text-paper/50 hover:text-paper\"><X size={14} aria-hidden /></button>}\n    </label>\n    <button type=\"button\" aria-expanded={open} aria-label=\"태그로 찾기\" data-tag-toggle onClick={() => setOpen((v) => !v)} className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs ring-1 ${tags.length ? 'text-gold ring-gold/50' : 'text-paper/70 ring-edge/20'}`}># 태그{tags.length ? ` ${tags.length}` : ''} ▾</button>"],
      ["    {value && total != null && <span className=\"shrink-0 text-[11px] tabular-nums text-paper/55\" aria-live=\"polite\">{count}/{total}</span>}\n  </div>",
       "    {value && total != null && <span className=\"shrink-0 text-[11px] tabular-nums text-paper/55\" aria-live=\"polite\">{count}/{total}</span>}\n  </div>\n  {open && <div className=\"mt-1.5 flex flex-wrap gap-1 rounded-lg bg-shade/40 p-2 ring-1 ring-edge/15\" role=\"group\" aria-label=\"태그 고르기\" data-tag-list>{SEARCH_TAGS.map((t) => <button key={t} type=\"button\" aria-pressed={tags.includes(t)} data-tag={t} onClick={() => flip(t)} className={`rounded-full px-2 py-0.5 text-[11px] ring-1 ${tags.includes(t) ? 'bg-gold-fill/25 text-gold ring-gold/50' : 'text-paper/70 ring-edge/20 hover:text-paper'}`}>{t}</button>)}{tags.length > 0 && <button type=\"button\" onClick={() => onChange(text)} className=\"rounded-full px-2 py-0.5 text-[11px] text-crimson ring-1 ring-crimson/40\">태그 모두 풀기</button>}</div>}\n  </div>"],
    ],
  },
  // 도감(재료 및 아이템) · 제작법 보기에도 검색 + 태그
  {
    file: 'ui/components/CodexModal.jsx',
    edits: [
      ["import ItemIcon from './ItemIcon'", "import ItemIcon from './ItemIcon'\nimport ItemSearchBox from './ItemSearchBox'\nimport { itemMatches } from '../../game/itemSearch'\nimport { itemOf as __itemOf } from '../../game/items'"],
      ["  const list = codexEntries(chapter, player, admin)\n  const groups = [...new Set(list.map((e) => e.group).filter(Boolean))]",
       "  const [cq, setCq] = useState('') // vD.02 재료 및 아이템 검색 · 태그\n  const all = codexEntries(chapter, player, admin)\n  const list = chapter === 'items' && cq ? all.filter((e) => itemMatches(__itemOf(e.id) ?? { name: e.name ?? '' }, cq)) : all\n  const groups = [...new Set(list.map((e) => e.group).filter(Boolean))]"],
      ["      {groups.length ? (\n        groups.map((g) => (", "      {chapter === 'items' && <ItemSearchBox className=\"mt-2\" label=\"도감 아이템 검색\" value={cq} onChange={setCq} count={list.length} total={all.length} />}\n      {groups.length ? (\n        groups.map((g) => ("],
    ],
  },
  {
    file: 'ui/components/RecipeBook.jsx',
    edits: [
      ["import { countOf, itemOf } from '../../game/items'", "import { countOf, itemOf } from '../../game/items'\nimport ItemSearchBox from './ItemSearchBox'\nimport { itemMatches } from '../../game/itemSearch'"],
      ["    .filter(({ r }) => !onlyCan || free || canMake(r))", "    .filter(({ r }) => !onlyCan || free || canMake(r))\n    .filter(({ r }) => !rq || itemMatches(itemOf(r.result), rq)) // vD.02 제작법 검색 · 태그"],
      ["export default function RecipeBook({ listed, player, canMake, onLoad, free = false, emptyText = '등록된 제작법이 없다.' }) {", "export default function RecipeBook({ listed, player, canMake, onLoad, free = false, emptyText = '등록된 제작법이 없다.' }) {\n  const [rq, setRq] = useState('')"],
      ["    <div data-recipe-book>\n", "    <div data-recipe-book>\n      <ItemSearchBox className=\"mb-2\" label=\"제작법 검색\" value={rq} onChange={setRq} />\n"],
    ],
  },
  // ── vD.02 소지품: 마우스오버는 itemTip.js 가 맡는다(이 창의 것은 화면 밖 스타일이라 안 보였다) · 버튼 폭 고정 · 가방에 똑똑하게 넣기(남는 건 소지품에) · 여러 개 골라 가방에 ──
  {
    file: 'ui/components/InventoryModal.jsx',
    edits: [
      ["const STACK_KEYS = new Set(['hp', 'mp', 'giveHp', 'giveMp', 'spirit', 'sellMoney', 'mpStats', 'trainUnder10', 'hpCost'])", "const STACK_KEYS = new Set(['hp', 'mp', 'giveHp', 'giveMp', 'spirit', 'sellMoney', 'mpStats', 'hpCost'])"],
      ["    {hover && !popupOpen && createPortal(", "    {false && hover && !popupOpen && createPortal("],
      ["  const [hover, setHover] = useState(null)", "  const [hover, setHover] = useState(null)\n  const [bagPickMode, setBagPickMode] = useState(false) // vD.02 가방에 넣을 것 여러 개 고르기\n  const [bagSel, setBagSel] = useState({})"],
      ["                    onClick={() => {\n                      setErr('')\n                      setTargeting(false)\n                      setSel(item.id)",
       "                    data-bag-picked={bagPickMode && bagSel[item.id] ? '1' : undefined}\n                    onClick={() => {\n                      if (bagPickMode) { if (item.id === BAG_ID || item.tags?.includes('중요한 아이템')) return; setBagSel((m) => { const n = { ...m }; if (n[item.id]) delete n[item.id]; else n[item.id] = countOf(player, item.id); return n }); return }\n                      setErr('')\n                      setTargeting(false)\n                      setSel(item.id)"],
      ["{owned.length > 0 && <ItemSearchBox className=\"mt-2\" label=\"소지품 검색\" value={query} onChange={setQuery} count={stacks.length} total={allStacks.length} />}",
       "{owned.length > 0 && <ItemSearchBox className=\"mt-2\" label=\"소지품 검색\" value={query} onChange={setQuery} count={stacks.length} total={allStacks.length} />}\n          {bags > 0 && onBag && !inBattle && owned.length > 0 && <div className=\"mt-2 flex flex-wrap items-center gap-2 text-xs\" data-bag-pick-bar>\n            {!bagPickMode ? <button type=\"button\" className=\"flat-btn !py-1 text-xs\" data-bag-pick-start onClick={() => { closeAll(); setBagSel({}); setBagPickMode(true) }}>가방에 넣을 것 골라 넣기</button> : <>\n              <span className=\"text-gold\">넣을 것을 눌러 고른다 — {Object.keys(bagSel).length}종 골랐다</span>\n              <button type=\"button\" className=\"flat-btn !py-1 text-xs disabled:opacity-40\" disabled={!Object.keys(bagSel).length} data-bag-pick-go onClick={() => { const r = bagDo({ type: 'putSmart', items: Object.entries(bagSel) }); if (!r?.error) { setBagSel({}); setBagPickMode(false) } }}>고른 것 모두 가방에</button>\n              <button type=\"button\" className=\"flat-btn-ghost !py-1 text-xs\" onClick={() => { setBagSel({}); setBagPickMode(false) }}>그만 고르기</button>\n            </>}\n          </div>}"],
      ["onClick={() => { const n = Math.min(pn, discardQty); const i = bagFor(picked.id, n); if (i < 0) return setErr(`가방에 칸이 모자란다. (가방 하나에 ${BAG_SLOTS}칸)`); if (!bagDo({ type: 'put', bag: i, id: picked.id, n })?.error) closeAll() }} className=\"flat-btn min-w-[5.5rem] !py-1 text-xs\">",
       "onClick={() => { const n = Math.min(pn, discardQty); if (!bagDo({ type: 'putSmart', items: [[picked.id, n]] })?.error) closeAll() }} className=\"flat-btn w-[6.5rem] shrink-0 justify-center !py-1 text-xs\">"],
      ["data-bag-put-all title=\"고른 묶음을 통째로 넣는다\" onClick={() => { const n = pn; const i = bagFor(picked.id, n); if (i < 0) return setErr(`가방에 칸이 모자란다. (가방 하나에 ${BAG_SLOTS}칸)`); if (!bagDo({ type: 'put', bag: i, id: picked.id, n })?.error) closeAll() }} className=\"flat-btn min-w-[5.5rem] !py-1 text-xs\">\n                    전부 넣기",
       "data-bag-put-all title=\"이 아이템을 가진 만큼 모두 넣는다(칸이 모자라면 남는 것은 소지품에)\" onClick={() => { const n = countOf(player, picked.id); if (!bagDo({ type: 'putSmart', items: [[picked.id, n]] })?.error) closeAll() }} className=\"flat-btn w-[6.5rem] shrink-0 justify-center !py-1 text-xs\">\n                    모두 넣기"],
      ["                    className=\"flat-btn min-w-[5.5rem] !py-1 text-xs disabled:opacity-40\"\n                    data-use-qty={useN}", "                    className=\"flat-btn w-[6.5rem] shrink-0 justify-center !py-1 text-xs disabled:opacity-40\"\n                    data-use-qty={useN}"],
      ["{chewyTarget ? '건네기' : useN > 1 ? `${useN}개 사용` : '사용'}", "{chewyTarget ? '건네기' : useN > 1 ? `사용 ×${useN}` : '사용'}"],
    ],
  },
  // ── vD.02 다음에 받는 공격 피해 줄이기(dmgCut: 0.5 = 절반 · 0.667 = 1/3 덜) — 단독 · 다인 전투 모두 ──
  {
    file: 'game/battleItems.js',
    edits: [
      ["export const BATTLE_STATE_KEYS = ['enemyHit', 'drainSpirit', 'reveal', 'charms', 'cleanse']", "export const BATTLE_STATE_KEYS = ['enemyHit', 'drainSpirit', 'reveal', 'charms', 'cleanse', 'dmgCut']"],
      ["  if (effect.cleanse) {\n    Object.assign(s, cleansed())", "  if (effect.dmgCut) {\n    s.dmgCut = effect.dmgCut\n    parts.push(`다음에 받는 공격의 피해가 ${effect.dmgCut <= 0.5 ? '절반으로' : '1/3 줄어든다'}`)\n  }\n  if (effect.cleanse) {\n    Object.assign(s, cleansed())"],
    ],
  },
  {
    file: 'game/battle.js',
    edits: [
      ["    if (ctx.reduction > 0 && dmg > 0) dmg -= Math.floor(dmg * Math.min(1, ctx.reduction))\n", "    if (ctx.reduction > 0 && dmg > 0) dmg -= Math.floor(dmg * Math.min(1, ctx.reduction))\n    if (s.dmgCut > 0 && s.dmgCut < 1 && dmg > 0) { const before = dmg; dmg = Math.floor(dmg * s.dmgCut); ev.push({ kind: 'warn', text: `받을 피해가 ${s.dmgCut <= 0.5 ? '절반으로' : '1/3 줄어'} — ${before} → ${dmg}` }); s.dmgCut = 0 } // vD.02\n"],
    ],
  },
  {
    file: 'game/mbattle.js',
    edits: [
      ["  if (e.cleanse) { Object.assign(m, cleansed()); parts.push('나쁜 상태 해제') }", "  if (e.cleanse) { Object.assign(m, cleansed()); parts.push('나쁜 상태 해제') }\n  if (e.dmgCut) { m.dmgCut = e.dmgCut; parts.push(`다음에 받는 공격의 피해가 ${e.dmgCut <= 0.5 ? '절반으로' : '1/3 줄어든다'}`) } // vD.02"],
      ["  stealUses: m.stealUses || {},\n})", "  stealUses: m.stealUses || {},\n  dmgCut: m.dmgCut || 0,\n})"],
      ["    t.survived = r.state.survived ?? t.survived // 명부 쇠사슬\n", "    t.survived = r.state.survived ?? t.survived // 명부 쇠사슬\n    t.dmgCut = r.state.dmgCut || 0 // vD.02 피해 줄이기는 한 번 맞으면 끝\n"],
    ],
  },
  // ── vD.02 음식의 시간 기운(timed): 개척 성공률 · 추가 보상 확률이 n분 동안 오른다 ──
  {
    file: 'game/huntField.js',
    edits: [
      ["  const buff = s?.oddsBuff?.left > 0 ? s.oddsBuff.amount : 0\n  const extra = gear.odds + buff\n  return { ...odds, success: clamp(odds.success + extra, 0, 100), bonus: clamp(odds.bonus + gear.bonus + (s?.bonusUp || 0), 0, 100), extra }",
       "  const buff = s?.oddsBuff?.left > 0 ? s.oddsBuff.amount : 0\n  const __tv = (k) => { const t = player?.timed?.[k]; return t && t.until > Date.now() ? Number(t.v) || 0 : 0 }\n  const extra = gear.odds + buff + __tv('huntOdds')\n  return { ...odds, success: clamp(odds.success + extra, 0, 100), bonus: clamp(odds.bonus + gear.bonus + (s?.bonusUp || 0) + __tv('huntBonus'), 0, 100), extra }"],
    ],
  },
  // ── vD.02 느린 싸움: 체력 · 의지력은 상대 영력만큼, 기다림은 영력×2에 가장 가까운 5의 배수(분) ──
  {
    file: 'game/progress.js',
    edits: [
      ['export const SLOW_FIGHT_COST_PER_SPIRIT = 2', 'export const SLOW_FIGHT_COST_PER_SPIRIT = 1'],
      ['export const slowFightMinutes = (enemy) => Math.max(1, Math.round(enemy.spirit * SLOW_FIGHT_WAIT_PER_SPIRIT))', 'export const slowFightMinutes = (enemy) => Math.max(5, Math.round((enemy.spirit * 2) / 5) * 5)'],
    ],
  },
  // ── vD.02.1 본관 3층 학생기록부: 서버의 저장 기록에서 그 학년 학생 전원을 읽는다 ──
  {
    file: 'ui/adapters/online.js',
    edits: [
      ['export const fetchStudents = notConnected()', "export const fetchStudents = async (grade) => { const A = globalThis.BiryeongAuth; if (!A?.call || !A.token?.()) return { ok: false }; try { return await A.call('bry_students', { p_grade: Number(grade) }) } catch { return { ok: false } } }"],
    ],
  },
  // ── vD.02.1 응급 처치 상자: 전투 중 나쁜 상태 하나를 골라 푼다(cureBs = ps 칸 이름 · 'curse' · 'bound') ──
  {
    file: 'game/battleItems.js',
    edits: [
      ["export const cleansed = () => ({ ps: {}, curse: 0, bound: false })", "export const cleansed = () => ({ ps: {}, curse: 0, bound: false })\n// vD.02.1 나쁜 상태 하나만 푼다. 따라붙는 자료 칸(독의 주사위 등)도 함께 지운다.\nconst BS_DATA = { thorns: ['thornsDie'], poison: ['poisonDie'], guardTrap: ['guardTrapDie'], burn: ['burnPct'], statSwap: ['swap'], plague: ['plagueDie'], paralyze: ['paralyzeChance'], statDown: ['downStat'] }\nexport const BS_EXTRA = { curse: '저주', bound: '속박' }\nexport function cureOneBs(o, key) {\n  if (!o || !key) return false\n  if (key === 'curse') { const had = (o.curse || 0) > 0; o.curse = 0; return had }\n  if (key === 'bound') { const had = !!o.bound; o.bound = false; return had }\n  const ps = { ...(o.ps || {}) }; const had = (ps[key] || 0) > 0\n  delete ps[key]; for (const d of BS_DATA[key] ?? []) delete ps[d]\n  o.ps = ps\n  return had\n}\n/** 지금 걸린 나쁜 상태 칸 이름들 */\nexport const activeBs = (o) => [...Object.keys(o?.ps || {}).filter((k) => typeof o.ps[k] === 'number' && o.ps[k] > 0 && !/Die$|Pct$|Chance$/.test(k) && k !== 'swap' && k !== 'downStat'), ...((o?.curse || 0) > 0 ? ['curse'] : []), ...(o?.bound ? ['bound'] : [])]"],
      ["export const BATTLE_STATE_KEYS = ['enemyHit', 'drainSpirit', 'reveal', 'charms', 'cleanse', 'dmgCut']", "export const BATTLE_STATE_KEYS = ['enemyHit', 'drainSpirit', 'reveal', 'charms', 'cleanse', 'dmgCut', 'cureBs']"],
      ["  if (effect.cleanse) {\n    Object.assign(s, cleansed())", "  if (effect.cureBs) {\n    for (const k of [].concat(effect.cureBs)) cureOneBs(s, k)\n    parts.push(`[${effect.cureBsLabel || [].concat(effect.cureBs).join(' · ')}] 상태가 풀렸다`)\n  }\n  if (effect.cleanse) {\n    Object.assign(s, cleansed())"],
    ],
  },
  {
    file: 'game/mbattle.js',
    edits: [
      ["import { cleansed, rollItemHit } from './battleItems.js'", "import { cleansed, rollItemHit, cureOneBs } from './battleItems.js'"],
      ["  if (e.cleanse) { Object.assign(m, cleansed()); parts.push('나쁜 상태 해제') }", "  if (e.cleanse) { Object.assign(m, cleansed()); parts.push('나쁜 상태 해제') }\n  if (e.cureBs) { for (const k of [].concat(e.cureBs)) cureOneBs(m, k); parts.push(`[${e.cureBsLabel || [].concat(e.cureBs).join(' · ')}] 해제`) } // vD.02.1 응급 처치 상자\n  if (e.cureOneBs && !e.cureBs) parts.push(e.cureAilLabel ? `${e.cureAilLabel} 나았다` : '응급 처치')"],
    ],
  },
  {
    file: 'ui/components/locations/Battle.jsx',
    edits: [
      ["  const afflictKey = b && phase === 'fight' && !b.over ? `${itemSealed(b) ? 1 : 0}${healBlocked(b) ? 1 : 0}${b.pendingDeath ? 1 : 0}` : '000'\n  useEffect(() => {\n    onAfflict?.({ itemSeal: afflictKey[0] === '1', healBlock: afflictKey[1] === '1', downed: afflictKey[2] === '1' })",
       "  const afflictKey = b && phase === 'fight' && !b.over ? `${itemSealed(b) ? 1 : 0}${healBlocked(b) ? 1 : 0}${b.pendingDeath ? 1 : 0}|${__activeBs(b).join(',')}` : '000|'\n  useEffect(() => {\n    onAfflict?.({ itemSeal: afflictKey[0] === '1', healBlock: afflictKey[1] === '1', downed: afflictKey[2] === '1', bs: afflictKey.split('|')[1] ? afflictKey.split('|')[1].split(',') : [] }) // vD.02.1 나쁜 상태 목록도"],
      ["import { MULTI_TAG, isMulti } from '../../../game/mbattle'", "import { MULTI_TAG, isMulti } from '../../../game/mbattle'\nimport { activeBs as __activeBs } from '../../../game/battleItems'"],
    ],
  },
  // ── vD.02.1 언어장벽: 고른 턴은 앞 턴(기 모으기)과 상관없이 새로 굴린다. 새로 기 모으기가 나오면 80% 기 모으기→강공 · 10% 기 모으기만 · 10% 강공만 ──
  {
    file: 'game/battle.js',
    edits: [
      ["    queue[i] = rollIntent(i > 0 ? queue[i - 1] : null, rng, s.party, !!s.enemy?.boss)\n",
       "    queue[i] = rollIntent(null, rng, s.party, !!s.enemy?.boss)\n    if (queue[i] === 'charge') {\n      const x = rng()\n      if (x < 0.1) { /* 기 모으기만 — 다음 턴은 그대로 */ } else if (x < 0.2) queue[i] = 'smash'\n      else if (i + 1 < queue.length && !indices.includes(i + 1)) queue[i + 1] = 'smash'\n    }\n"],
    ],
  },
  // ── vD.02.1 단도: 상대 체력이 35% 미만일 때 기본 공격력 ×1.5 → ×1.7 ──
  {
    file: 'game/battle.js',
    edits: [
      ["  if (stats.fx === 'dagger' && ehp < enemyHp * 0.35) {\n    base = Math.floor(base * 1.5)\n    notes.push('단검 ×1.5')", "  if (stats.fx === 'dagger' && ehp < enemyHp * 0.35) {\n    base = Math.floor(base * 1.7)\n    notes.push('단도 ×1.7')"],
    ],
  },
  {
    file: 'game/items.js',
    edits: [
      ["    effectText: '상대의 체력이 35% 미만으로 떨어지면 기본 공격력이 1.5배(내림)가 된다.',", "    effectText: '상대의 체력이 35% 미만으로 떨어지면 기본 공격력이 1.7배(내림)가 된다.',"],
    ],
  },
  // ── vD.02.2 무구 다시 맞춤: 낫 보상 ×2 · 악기(보정은 모두에게 그대로, 든 사람의 기본 공격력은 75%) · 창 치명타 ×1.2~2 · 철퇴 받는 피해 ×2 · 활 일반 공격은 언제나 방어 무시 ──
  {
    file: 'game/progress.js',
    edits: [
      ["  let reward = weaponFx(player) === 'sickle' ? Math.ceil(reward0 * 1.5) : reward0 // 낫: 보상 1.5배(올림)", "  let reward = weaponFx(player) === 'sickle' ? reward0 * 2 : reward0 // vD.02.2 낫: 보상 2배"],
    ],
  },
  {
    file: 'game/battle.js',
    edits: [
      ["export const auraOf = (stats) => (stats.fx === 'instrument' ? Math.max(0, Math.floor(stats.comprehension || 0)) : 0)", "// V.01 악기 보정: [이해] 고정값은 너무 세다 → 쓸 때마다 1d(이해)를 굴린다\nexport const auraOf = (stats, rng = Math.random) => { const c = Math.max(0, Math.floor(stats.comprehension || 0)); return stats.fx === 'instrument' && c > 0 ? die(c, rng) : 0 }"],
      ["export const auraSelfOf = (stats) => Math.floor(auraOf(stats) * 0.75)", "export const auraSelfOf = (stats) => auraOf(stats) // vD.02.2 보정은 든 사람에게도 그대로(대신 든 사람의 기본 공격력이 75%)"],
      ["  const notes = []\n  if (aura > 0) {\n    base += aura", "  const notes = []\n  if (stats.fx === 'instrument') { base = Math.floor(base * 0.75); notes.push('악기 본인 ×0.75') } // vD.02.2\n  if (aura > 0) {\n    base += aura"],
      ["  if (roll <= chance) return { dmg: Math.floor(dmg * 1.5), note: ' 치명타! ×1.5' }", "  if (roll <= chance) { const m = Math.round((1.2 + rng() * 0.8) * 10) / 10; return { dmg: Math.floor(dmg * m), note: ` 치명타! ×${m}` } } // vD.02.2 ×1.2~2"],
      ["    let dmg = stats.fx === 'mace' ? Math.ceil(raw * 1.5) : raw // 철퇴: 받는 피해 ×1.5", "    let dmg = stats.fx === 'mace' ? raw * 2 : raw // vD.02.2 철퇴: 받는 피해 ×2"],
      ["      const ignoreChance = bowActive ? Math.max(0, Math.min(100, stats.aggression)) : 0\n      const ignoreRoll = ignoreChance > 0 ? die(100, rng) : 101\n      if (ignoreChance > 0 && ignoreRoll <= ignoreChance) {\n        note += ` (활이 방어 태세를 무시했다! 호전 ${ignoreChance}%, d100 = ${ignoreRoll})`",
       "      if (bowActive) { // vD.02.2 활: 일반 공격은 언제나 방어 태세를 무시한다\n        note += ' (활이 방어 태세를 무시했다!)'"],
    ],
  },
  // ── vD.02.2 여러 개 한 번에: 쌓이는 효과(체력 · 의지력 · 영력 …)가 하나라도 있고, 나머지가 한 번만 들어도 되는 효과(쇠약 줄이기 · 몸의 이상 풀기 등)면 여러 개를 쓴다. 시간 기운은 빼고 ──
  {
    file: 'ui/components/InventoryModal.jsx',
    edits: [
      ["export const multiUsable = (item) => !!item?.effect && !item.effect.hunt && Object.keys(item.effect).length > 0 && Object.keys(item.effect).every((k) => STACK_KEYS.has(k))",
       "const ONCE_KEYS = new Set(['weakCap', 'cureWeak', 'cureAil', 'shortenAil', 'ailGuard', 'hpFull', 'mpFull'])\nexport const multiUsable = (item) => !!item?.effect && !item.effect.hunt && Object.keys(item.effect).some((k) => STACK_KEYS.has(k) && k !== 'trainUnder10') && Object.keys(item.effect).every((k) => STACK_KEYS.has(k) || ONCE_KEYS.has(k))"],
    ],
  },
  // ── vD.02.2 상대가 한 턴 멈추는 칸(none) — 3장 「기다리는 것」에게 쪽지를 읽어 줄 때 · 난초 ──
  {
    file: 'game/battle.js',
    edits: [
      ["  group: { label: '단체 공격', note: '약공이 일행 전원에게 들어온다.' },\n}", "  group: { label: '단체 공격', note: '약공이 일행 전원에게 들어온다.' },\n  none: { label: '멈춤', note: '이번 턴은 움직이지 않는다.' },\n}"],
    ],
  },
  // ── vD.02.3 동아리 신청서의 학년은 프로필에서 고른 학년으로 고정(나이와 따로) ──
  {
    file: 'ui/components/ClubRoomPanel.jsx',
    edits: [
      ["  const [form, setForm] = useState({ name: '', grade: 1, age: 17, hope: '' })", "  const fixedGrade = globalThis.BiryeongPlayGrade?.() ?? null\n  const [form, setForm] = useState({ name: '', grade: fixedGrade ?? 1, age: 17, hope: '' })"],
      ["              onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}\n              className=\"h-8 rounded-lg", "              onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}\n              disabled={fixedGrade != null}\n              title={fixedGrade != null ? '학년은 내 프로필에서 고른 학년이다' : undefined}\n              className=\"h-8 rounded-lg disabled:opacity-70"],
    ],
  },
  // ── vD.02.3 요괴 영능력 · 전투 기록: 수치 · 핵심 낱말 · [상태]를 강조하고, 같은 효과 글이 두 번 나오지 않게 ──
  {
    file: 'ui/components/SpBanner.jsx',
    edits: [
      ["import { SPECIAL_PERCENT } from '../../game/battle'", "import { SPECIAL_PERCENT } from '../../game/battle'\nimport { Emph } from '@story/emph.jsx'"],
      ["      <p className=\"mt-1 text-sm text-paper/90\">{sp.note}</p>\n      {sp.detail && <p className=\"mt-2 text-xs leading-relaxed text-paper/75\">{sp.detail}</p>}", "      <p className=\"mt-1 text-sm text-paper/90\"><Emph text={sp.note} /></p>\n      {sp.detail && sp.detail !== (sp.effects ?? []).join(' · ') && <p className=\"mt-2 text-xs leading-relaxed text-paper/75\"><Emph text={sp.detail} /></p>}"],
      ["        <p data-sp-chance>\n          <b className=\"text-gold\">발동 확률 {sp.chance ?? SPECIAL_PERCENT}%</b> · 상대 턴마다 d10 을 굴려 10 이 나오면 (기 모은 직후 턴 제외)\n        </p>", "        <p data-sp-chance className=\"text-[10px] text-paper/45\">\n          발동 확률 {sp.chance ?? SPECIAL_PERCENT}% · 상대 턴마다 d10 이 10 이면 (기 모은 직후 턴 제외)\n        </p>"],
      ["          <p key={i}>· {l}</p>", "          <p key={i}>· <Emph text={l} /></p>"],
      ["            ▶ 이번 결과: {sp.result}", "            ▶ 이번 결과: <Emph text={sp.result} />"],
    ],
  },
  {
    file: 'ui/components/locations/Battle.jsx',
    edits: [
      ["import { MULTI_TAG, isMulti } from '../../../game/mbattle'", "import { MULTI_TAG, isMulti } from '../../../game/mbattle'\nimport { Emph } from '@story/emph.jsx'"],
      ["            className={l.kind === 'enemy' ? 'text-crimson' : l.kind === 'warn' || l.kind === 'end' || l.kind === 'rash' || l.kind === 'special' ? 'text-gold' : 'text-paper/80'}\n          >\n            {l.text}", "            className={l.kind === 'enemy' ? 'text-crimson' : l.kind === 'warn' || l.kind === 'end' || l.kind === 'rash' || l.kind === 'special' ? 'text-gold' : 'text-paper/80'}\n          >\n            <Emph text={l.text} />"],
    ],
  },
  {
    file: 'ui/components/locations/MultiBattle.jsx',
    edits: [
      ["import LanguageBarrierPicker from '../LanguageBarrierPicker'", "import LanguageBarrierPicker from '../LanguageBarrierPicker'\nimport { Emph } from '@story/emph.jsx'"],
      ["  const textOf = (l) => {\n    if (l.kind !== 'special') return l.text\n    return spText.current[l.id] ?? specialSummary(l)\n  }", "  const textOf0 = (l) => {\n    if (l.kind !== 'special') return l.text\n    return spText.current[l.id] ?? specialSummary(l)\n  }\n  const textOf = (l) => <Emph text={textOf0(l)} /> // vD.02.3 강조"],
    ],
  },
  // ── vD.02.3 일반 공격 주사위 최솟값: (안목 + 호전) 합이 20 → 최소 10 · 30 → 20 · 40 → 30 … (그 굴림의 최댓값을 넘지는 않는다) ──
  {
    file: 'game/battle.js',
    edits: [
      ["  const power = die(stats.aggression, rng)\n  return { hit: raw, power, dmg: power * 2 + hit, miss: false }\n}", "  const power = die(stats.aggression, rng)\n  const dmg0 = power * 2 + hit, floor = attackFloor(stats), top = Math.max(1, Math.floor(stats.aggression || 1)) * 2 + Math.max(1, Math.floor(stats.insight || 0) + 1)\n  if (floor > dmg0) return { hit: raw, power, dmg: Math.min(floor, top), miss: false, floored: Math.min(floor, top) }\n  return { hit: raw, power, dmg: dmg0, miss: false }\n}\n/** vD.02.3 일반 공격의 최솟값 — 안목 + 호전 합 20부터 10씩: 20 → 10, 30 → 20, 40 → 30 … */\nexport function attackFloor(stats) {\n  const t = Math.floor(stats?.insight || 0) + Math.floor(stats?.aggression || 0)\n  return t >= 20 ? (Math.floor(t / 10) - 1) * 10 : 0\n}"],
      ["    let note = r.miss ? '' : `${bn}${noteOf(fb.notes)}${cr.note}`\n    if (!r.miss && braced) {\n      if (bowActive) {", "    let note = r.miss ? '' : `${bn}${noteOf(fb.notes)}${cr.note}${r.floored ? ` (최솟값 ${r.floored})` : ''}`\n    if (!r.miss && braced) {\n      if (bowActive) {"],
    ],
  },
  // ── vD.02.3 도깨비 탈: 아군을 칠 확률 안에서 '나 자신'도 대상 — 인원수(나 포함)로 나눈다. 혼자면 그 확률 그대로 제 몸을 친다 ──
  {
    file: 'game/battle.js',
    edits: [
      ["/** 도깨비 탈: 단체 전투에서 일반 공격이 아군에게 갈 확률(%) = ⌊호전/3⌋ */", "/** 도깨비 탈: 일반 공격이 아군(나 자신 포함)에게 갈 확률(%) = ⌊호전/3⌋ — 대상은 나를 포함한 인원 가운데 무작위(혼자면 나) */"],
      ["    s.ehp = Math.max(0, s.ehp - dmg)\n    ev.push({ kind: 'player', roll: r.hit, dmg, text: `${buffed ? '효험! ' : ''}${strike(r)}${r.miss ? '' : ` ${dmg} 피해${note}`}${buffNote}` })\n    if (!r.miss && stats.special === 'black-wisteria') {",
       "    const ffP = !s.party && !r.miss && dmg > 0 ? maskFriendlyFirePercent(stats) : 0 // vD.02.3 혼자일 때: 그 확률이면 제 몸을 친다\n    if (ffP > 0 && 1 + Math.floor(rng() * 100) <= ffP) {\n      const hurt = Math.min(dmg, Math.max(0, (s.php ?? 100) - 1))\n      s.php = (s.php ?? 100) - hurt\n      ev.push({ kind: 'warn', text: `도깨비 탈에 홀려 제 몸을 쳤다! 상대 대신 내가 ${hurt} 피해를 받았다. (홀릴 확률 ${ffP}% · 체력은 1 아래로 내려가지 않는다)` })\n    } else {\n    s.ehp = Math.max(0, s.ehp - dmg)\n    ev.push({ kind: 'player', roll: r.hit, dmg, text: `${buffed ? '효험! ' : ''}${strike(r)}${r.miss ? '' : ` ${dmg} 피해${note}`}${buffNote}` })\n    }\n    if (!r.miss && stats.special === 'black-wisteria') {"],
    ],
  },
  {
    file: 'game/mbattle.js',
    edits: [
      ["    const others = aliveOf(mb).filter((x) => x.id !== m.id)\n    const roll = 1 + Math.floor(rng() * 100)\n    const dealt = Math.max(0, v.ehp - r.state.ehp)\n    if (others.length && roll <= ffPercent && dealt > 0) {\n      const victim = others[Math.floor(rng() * others.length)]\n      const hurt = Math.min(dealt, Math.max(0, victim.php - 1))\n      victim.php -= hurt",
       "    const others = aliveOf(mb) // vD.02.3 나 자신도 대상 — 인원수(나 포함)로 나눈다\n    const roll = 1 + Math.floor(rng() * 100)\n    const dealt = Math.max(0, v.ehp - r.state.ehp)\n    if (others.length && roll <= ffPercent && dealt > 0) {\n      const victim = others[Math.floor(rng() * others.length)]\n      const selfHit = victim.id === m.id\n      const hurt = Math.min(dealt, Math.max(0, (selfHit ? (r.state.php ?? m.php) : victim.php) - 1))\n      if (selfHit) r = { ...r, state: { ...r.state, php: (r.state.php ?? m.php) - hurt } }\n      else victim.php -= hurt"],
      ["{ kind: 'warn', text: `도깨비 탈에 홀려 ${victim.name}을(를) 공격했다! 상대 대신 ${victim.name}이(가) 맞았다.", "{ kind: 'warn', text: selfHit ? `도깨비 탈에 홀려 제 몸을 쳤다! 상대 대신 내가 맞았다.` : `도깨비 탈에 홀려 ${victim.name}을(를) 공격했다! 상대 대신 ${victim.name}이(가) 맞았다."],
    ],
  },
  // ── vD.02.3 숯: 제작 재료이면서 쓸 수도 있다 — 1개: 10 미만 스탯 하나 +1 · 체력 −30 / 99개 한 번에: 어떤 스탯이든 +1 · 체력 −90 ──
  {
    file: 'game/items.js',
    edits: [
      ["  if (isMaterial(item)) return { ok: false, why: '재료 아이템이다. 직접 쓰는 물건이 아니다' }", "  if (isMaterial(item) && !item.effect?.trainUnder10) return { ok: false, why: '재료 아이템이다. 직접 쓰는 물건이 아니다' }"],
    ],
  },
  {
    file: 'ui/components/InventoryModal.jsx',
    edits: [
      ["  const useN = picked && !inBattle && multiUsable(picked) ? Math.max(1, Math.min(pn ?? 1, discardQty)) : 1", "  const useN = picked?.effect?.trainUnder10 ? (discardQty >= 99 && (pn ?? 0) >= 99 ? 99 : 1) : picked && !inBattle && multiUsable(picked) ? Math.max(1, Math.min(pn ?? 1, discardQty)) : 1 // vD.02.3 숯은 1개 또는 99개"],
      ["                {picked && picked.id !== BAG_ID && !isMaterial(picked) && !isGear(picked) && (\n                  <button\n                    type=\"button\"\n                    disabled={!pu.ok || (picked.effect?.trainUnder10", "                {picked && picked.id !== BAG_ID && (!isMaterial(picked) || picked.effect?.trainUnder10) && !isGear(picked) && (\n                  <button\n                    type=\"button\"\n                    disabled={!pu.ok || (picked.effect?.trainUnder10"],
      ["                <p className=\"text-xs text-paper/70\">육조 중 하나를 선택해. 기본 수치 10 미만만 가능하며 체력 30이 소모돼.</p>", "                <p className=\"text-xs text-paper/70\">{useN >= 99 ? `숯 99개를 한 번에 — 기본 수치 20 미만인 육조 하나 +1, 체력 90이 소모돼. 계정당 10번까지 (남은 횟수 ${Math.max(0, 10 - (Number(player.charcoal99Used) || 0))}번)` : '육조 중 하나를 선택해. 기본 수치 10 미만만 가능하며 체력 30이 소모돼. (수량을 99로 맞추면 99개를 한 번에 써서 20 미만인 육조 +1 · 체력 90 · 계정당 10번)'}</p>"],
      ["                      disabled={(player.stats?.[stat] ?? 0) >= 10 || player.hp <= 30}", "                      disabled={useN >= 99 ? player.hp <= 90 || (player.stats?.[stat] ?? 0) >= 20 || (Number(player.charcoal99Used) || 0) >= 10 : (player.stats?.[stat] ?? 0) >= 10 || player.hp <= 30}"],
    ],
  },
  // ── vD.02.4 개척: 장애물 칸 덤이 자갈돌임을 보여 준다
  { file: 'ui/components/locations/HuntField.jsx', edits: [["{node.kind !== 'spirit' && <> · 보너스 {odds.bonus}%</>}", "{node.kind !== 'spirit' && <> · 보너스 {odds.bonus}%{node.kind === 'obstacle' && !node.bonus ? ' (자갈돌)' : ''}</>}"]] },
  // ── vD.03 피해 늘리기 아이템(초보용 고독 · 지네 독단지 · 봉인 고독함)의 기록에 그 아이템 이름을 쓴다 ──
  { file: 'game/mbattle.js', edits: [["text:`${m.name}의 초보용 고독! 적이", "text:`${m.name}의 ${item?.name || '고독'}! 적이"]] },
  // ── vD.04.1 처음 만든 캐릭터의 소지금 50 → 200냥 ──
  { file: 'game/items.js', edits: [['export const START_MONEY = 50', 'export const START_MONEY = 200']] },
  // ── vD.04 우정 편지: 선물용 도구 — [사용]을 누르면 쓰임새를 알려 준다 ──
  { file: 'game/items.js', edits: [["item.id === 'lost-key' ? '본관 3층의 다른 학년 물품보관소에서 [몰래 열어보기]를 하면 쓰인다(1회용)' :", "item.id === 'lost-key' ? '본관 3층의 다른 학년 물품보관소에서 [몰래 열어보기]를 하면 쓰인다(1회용)' : item.id === 'friendship-letter' ? '선물용 도구다. 접속자 목록에서 다른 학생에게 [선물]로 보내면 그 사람과 특별한 연을 맺게 된다.' :"]] },
  // ── vD.05 신수들의 터: '아직 만들어지지 않은 시스템' 자리에 아기 신수 돌보기(BeastCare.jsx) ──
  { file: 'game/hike.js', edits: [["choices: [{ id: 'beastKeep', name: '신수 맡기기', notice: '아직 만들어지지 않은 시스템' }],", "widget: 'beastCare',"]] },
  { file: 'ui/components/locations/Hike.jsx', edits: [
    ["import { GoblinToday, RicePouch } from '../ExploreWidgets'", "import { GoblinToday, RicePouch } from '../ExploreWidgets'\nimport BeastCare from '@story/BeastCare.jsx'"],
    ["    if (node.widget === 'goblinToday') return <GoblinToday player={player} />", "    if (node.widget === 'goblinToday') return <GoblinToday player={player} />\n    if (node.widget === 'beastCare') return <BeastCare />"],
  ] },
  // ── vD.06 신수들의 터: 이벤트 「학생 괴담 수칙」이 공개되기 전에는 「아직 공개되지 않았다」만 보인다(관리자 도구 › 스토리에서 공개 · 닫기) ──
  { file: 'ui/components/locations/Hike.jsx', edits: [
    ["<Scene key={`${spot.id}:${visit}`} root={spot} ctx={ctx} scope={hikeSpotKey(pathId, spot.id, branchId)} onHome={home} renderWidget={renderWidget} />",
     "{spot.id === 'beastGround' && globalThis.BiryeongBeastEvent && !globalThis.BiryeongBeastEvent.open() ? <p className=\"font-serif text-paper/70\" data-beast-locked=\"\">아직 공개되지 않았다.</p> : <Scene key={`${spot.id}:${visit}`} root={spot} ctx={ctx} scope={hikeSpotKey(pathId, spot.id, branchId)} onHome={home} renderWidget={renderWidget} />}"],
  ] },
  // ── vC.05 막기: 1d(호전)이 아니라 1d(인내)만큼 더 막는다. 반격(호전이 상대 공격력보다 높을 때 · 최대 굴림일 때)의 세기는 그대로 호전으로 굴린다 ──
  {
    file: 'game/battle.js',
    edits: [
      ["guard: { label: '막기', note: '약공 절반 · 강공 1/3만 받고, 1d(호전)만큼 더 막는다.' },", "guard: { label: '막기', note: '약공 절반 · 강공 1/3만 받고, 1d(인내)만큼 더 막는다. (호전이 상대 공격력보다 높거나 최대로 막으면 1d호전×2 반격)' },"],
      ["      const extraD = die(stats.aggression, rng)\n      dmg = Math.max(0, reduced - extraD)\n      const strong = stats.aggression > enemy.atk\n      const crit = extraD === stats.aggression",
       "      const blockD = die(Math.max(1, Math.floor(stats.endurance || 0)), rng) // vC.05 더 막는 양 = 1d(인내)\n      dmg = Math.max(0, reduced - blockD)\n      const strong = stats.aggression > enemy.atk\n      const crit = blockD === Math.max(1, Math.floor(stats.endurance || 0))\n      const extraD = die(stats.aggression, rng) // 반격의 세기는 호전"],
    ],
  },
  // ── vC.02 육조 스탯 만렙 40(무구 · 칭호 · 음식 보정은 따로 얹힌다). 이미 40을 넘긴 기록은 들어올 때 40으로 맞춰진다(progress.js). ──
  { file: 'game/constants.js', edits: [["export const STAT_MAX = 50 //", "export const STAT_MAX = 50 //"]] },
  // ── vB.04 하루 영력 전투 3번(모든 전투 통틀어) · 냥은 제한 없음 ──
  {
    file: 'game/progress.js',
    edits: [
      ["  if (g.wins >= GYM_DAILY_REWARDS) return { player: { ...player, gym: g }, granted: 0, lost: 0 }",
       "  if (g.wins >= GYM_DAILY_REWARDS) return { player: { ...player, money: player.money + reward, gym: g }, granted: 0, money: reward, lost: 0 } // vB.04: 영력은 하루 3번까지, 냥은 언제나"],
      ["    granted: reward,\n    lost: 0,", "    granted: reward,\n    money: reward,\n    lost: 0,"],
      ["${r.granted ? ` 영력 +${r.granted}, 돈 +${r.granted}냥.` : ' (오늘의 보상은 모두 받았다)'}`,", "${r.granted ? ` 영력 +${r.granted}, 돈 +${r.granted}냥.` : ` 돈 +${r.money || 0}냥. (오늘 전투로 얻는 영력 3번은 모두 받았다)`}`,"],
    ],
  },
  {
    file: 'game/huntField.js',
    edits: [
      ["import { SPIRIT_BASELINE_MAX } from './constants.js'", "import { SPIRIT_BASELINE_MAX } from './constants.js'\nimport { spiritWinsLeft as __left, countSpiritWin as __count } from '@story/spiritCap.js'"],
      ["  const gain = win ? Math.max(0, Math.min(s.encounter.rewardSpirit ?? 20, SPIRIT_BASELINE_MAX - player.spirit)) : 0",
       "  const __capped = win && __left(player, now) <= 0 // vB.04: 개척 중 조우도 하루 영력 3번에 함께 센다\n  const gain = win && !__capped ? Math.max(0, Math.min(s.encounter.rewardSpirit ?? 20, SPIRIT_BASELINE_MAX - player.spirit)) : 0"],
      ["`${enemyName}를 물리쳤다. 영력 +${gain}${itemList", "`${enemyName}를 물리쳤다. ${__capped ? '(오늘 전투로 얻는 영력 3번은 모두 받았다)' : `영력 +${gain}`}${itemList"],
      ["  let next = { ...player, spirit: player.spirit + gain,", "  let next = { ...(gain > 0 ? __count(player, now) : player), spirit: player.spirit + gain,"],
    ],
  },
  {
    file: 'game/hunt.js',
    edits: [
      ["// 수렵 시스템(산 탐사). 채집과 마찬가지로 20분을 기다리면 결과가 정해진다.", "import { spiritWinsLeft as __left, countSpiritWin as __count } from '@story/spiritCap.js'\n// 수렵 시스템(산 탐사). 채집과 마찬가지로 20분을 기다리면 결과가 정해진다."],
      ["  const spiritGain = enemy.reward.spirit ?? 0\n", "  const __capped = __left(rest, now) <= 0 // vB.04: 수렵 승리도 하루 영력 3번에 함께 센다\n  const spiritGain = __capped ? 0 : enemy.reward.spirit ?? 0\n  if (__capped && (enemy.reward.spirit ?? 0) > 0) gained.push('영력 없음(오늘 3번을 모두 받았다)')\n"],
      ["  return { player: { ...rest, inventory: inv, spirit }, logs: [text] }", "  return { player: { ...(spiritGain > 0 ? __count(rest, now) : rest), inventory: inv, spirit }, logs: [text] }"],
    ],
  },
  {
    file: 'ui/components/locations/Battle.jsx',
    edits: [
      ["쓰러진 {b.enemy.name}의 영력과 돈이 흘러든다. (영력 +{b.enemy.reward}, 돈 +{b.enemy.reward}냥) (하루 {rewardLeft <= 0 ? '보상 소진' : '보상 한도 내'})", "쓰러진 {b.enemy.name}의 돈이 흘러든다. (돈 +{b.enemy.reward}냥 · 영력 +{b.enemy.reward}은 하루 3번의 승리까지만 — 오늘 남은 횟수 {rewardLeft}번)"],
      ["오늘 영력을 얻는 승리는 <b className=\"text-gold\">{rewardLeft}회</b> 남았다.", "오늘 전투로 영력을 얻는 승리는 <b className=\"text-gold\">{rewardLeft}회</b> 남았다(퇴마 실습 · 추가전투를 통틀어 하루 3번 — 개척에서 만나는 요괴는 영력을 주지 않는다). 돈은 이길 때마다 받는다."],
    ],
  },
  {
    file: 'ui/components/locations/MultiBattle.jsx',
    edits: [
      ["(영력 +{enemy.reward}, 하루 보상 한도 안에서)", "(돈 +{enemy.reward}냥 · 영력 +{enemy.reward}은 하루 3번의 승리까지만)"],
    ],
  },
  // ── vB.03 적의 영능력 빼앗기: 빼앗은 영능력(steal-…)을 영능력 목록에 붙이고, 쓰면 stolenTurn 이 처리한다 ──
  {
    file: 'game/battle.js',
    edits: [
      ["import { BESTIARY } from './bestiary.js'", "import { BESTIARY } from './bestiary.js'\nimport { stolenPsychics, STEAL_PREFIX } from '@story/steal.js'\nimport { WORKBOOK_ENEMY_SKILL_NAMES as __USER_ENEMY_NAMES } from '@story/userWorkbookData.js'\nimport { stolenTurn as __stolenTurn, bryHead as __bryHead } from '@story/steal-turn.js'\nexport { __bryHead as bryHead }"],
      ["export const ALL_ENEMIES = [...ENEMIES, ...BESTIARY_ENEMIES]", "export const ALL_ENEMIES = [...ENEMIES, ...BESTIARY_ENEMIES]\nfor (const __e of ALL_ENEMIES) { const __n = __USER_ENEMY_NAMES[__e.id]; if(!__n) continue; for (const __k of ['special','special2']) if(__e[__k]?.label===__n.before) __e[__k]={...__e[__k],label:__n.after} }"],

      ["  special: { label: '영능력', note: '상대마다 다른 비기.' },", "  special: { label: '영능력', note: '상대마다 다른 비기.' },\n  stun: { label: '행동불능', note: '몸이 묶여 아무것도 하지 못한다.' },"],
      // 상대 차례의 머리(혼자 싸울 때): 스며드는 피해 · 행동불능 · 영능력 봉인
      ["  let intent0 = s.queue[0]\n", "  let intent0 = s.queue[0]\n  if (solo) { const __h = __bryHead(s.es, intent0, s.ehp, s.enemy.name); s.es = __h.es; s.ehp = __h.ehp; for (const __t of __h.notes) ev.push({ kind: 'warn', text: __t }); if (__h.intent !== intent0) { intent0 = __h.intent; s.queue[0] = intent0 } } else if (intent0 === 'stun') { intent0 = 'none'; s.queue[0] = 'none' }\n"],
      ["\n]\n\n/** 상시 발동(패시브) 영능력", "\n  ...stolenPsychics(ALL_ENEMIES),\n]\n\n/** 상시 발동(패시브) 영능력"],
      ["  // 언어장벽 2단계: 이미 20턴을 간파한 상태에서", "  if (String(id).startsWith(STEAL_PREFIX)) return __stolenTurn(state, s, id, ctx, rng, stats, mpNow0, { PSYCHICS, mpCostOf, maxHp, attackRoll, atkMult, STAT6, INTENTS, rollIntent, CHARMS })\n  // 언어장벽 2단계: 이미 20턴을 간파한 상태에서"],
    ],
  },
  {
    file: 'game/mbattle.js',
    edits: [
      ["import { enemyById, effectHitsAll,", "import { bryHead as __bryHead } from '@story/steal-turn.js'\nimport { enemyById, effectHitsAll,"],
      ["  const gim = bossGimmick(mb, mb.queue[0])\n  let intent = gim.intent\n", "  const gim = bossGimmick(mb, mb.queue[0])\n  let intent = gim.intent\n  { const __h = __bryHead(mb.es, intent, mb.ehp, mb.enemy.name); mb.es = __h.es; mb.ehp = __h.ehp; intent = __h.intent; for (const __t of __h.notes) evs.push(...addLog(mb, [{ kind: 'warn', text: __t }], 'enemy')) } // vC.01\n"],
      ["    if (r.earthReduction != null) mb.earthReduction", "    if (r.spiritSteal) m.spiritStolen = (m.spiritStolen || 0) + r.spiritSteal // vC.01 앗아온 영력은 사람마다 모았다가 끝날 때 준다\n    if (r.splash) for (const __o of mb.members) if (__o.id !== m.id && __o.status === 'alive' && __o.php > 1) __o.php = Math.max(1, __o.php - r.splash) // vC.01 화염파: 아군도 함께 맞는다\n    if (r.earthReduction != null) mb.earthReduction"],
      ["  m.mp = Math.max(0, m.mp - (r.mpCost || 0))\n  if (r.selfMpRestoration)", "  m.mp = Math.max(0, Math.min(m.mpMax, m.mp - (r.mpCost || 0))) // vB.03: 빼앗은 영능력은 의지력을 되찾기도 한다(최대치까지)\n  if (r.selfMpRestoration)"],
    ],
  },
  {
    file: 'game/progress.js',
    edits: [
      ["import { enemyById } from './battle.js'", "import { enemyById, PSYCHICS as __PSY } from './battle.js'\nimport { noteKill as __noteKill } from '@story/steal.js'"],
      ["  return { player: questEvent(r.player, { type: 'kill', id: enemy.id }, now), logs } // v-B.18", "  const __st = __noteKill(questEvent(r.player, { type: 'kill', id: enemy.id }, now), enemy, Math.random, __PSY) // vB.03 느린 싸움 승리도 빼앗기 횟수에 센다\n  return { player: __st.player, logs: [...logs, ...__st.logs] } // v-B.18"],
    ],
  },

  // ── vB.01 수업 랭킹: 서버(Supabase bry_rank)에 잇는다. 서버가 없으면 null 을 돌려 '연결되지 않음'을 보여 준다(예전엔 빈 화면으로 멈췄다) ──
  {
    file: 'ui/adapters/online.js',
    edits: [
      ['export const fetchRanking = notConnected()', "export const fetchRanking = async (course, pid, week) => (globalThis.__BRY_RANK ? globalThis.__BRY_RANK.fetch(course, pid, week) : null)"],
      ['export const startRankedSession = notConnected()', "export const startRankedSession = async () => (globalThis.__BRY_RANK?.live() ? { ok: true, sid: 'bry', seed: Math.floor(Math.random() * 2 ** 31) } : null)"],
      ['export const submitScore = notConnected()', "export const submitScore = async (course, _key, name, score) => (globalThis.__BRY_RANK ? globalThis.__BRY_RANK.submit(course, name, score) : NOT_CONNECTED)"],
    ],
  },
  {
    file: 'ui/components/RankingPanel.jsx',
    edits: [
      ["  if (data === null)\n", "  if (data === null || !Array.isArray(data?.top))\n"],
    ],
  },
  // ── v1.9.7 가방의 [중요한 아이템] 칸: 본편 이야기에서 받은 물건(태그 '중요한 아이템')만 따로 모은다.
  //    소지품 칸을 차지하지 않고, 버리거나 가방에 넣을 수 없다. 마우스를 올리면 획득처(도감 자료)를 보여 준다. ──
  {
    file: 'game/inventoryCapacity.js',
    edits: [
      ["  total + (Number.isFinite(quantity) && quantity > 0 ? Math.ceil(quantity / maxStack(id)) : 0), 0)", "  total + (Number.isFinite(quantity) && quantity > 0 && !itemOf(id)?.tags?.includes('중요한 아이템') ? Math.ceil(quantity / maxStack(id)) : 0), 0)"],
    ],
  },
  {
    file: 'ui/components/InventoryModal.jsx',
    edits: [
      ["  const allStacks = owned.flatMap(item =>", "  const keyItems = owned.filter((it) => it.tags?.includes('중요한 아이템'))\n  const allStacks = owned.filter((it) => !it.tags?.includes('중요한 아이템')).flatMap(item =>"],
      ["          </ul>\n          {trusted.mode === 'verified' &&", "          </ul>\n          <p className=\"mt-4 text-[11px] tracking-widest text-paper/55\" data-key-items-label>중요한 아이템 <span className=\"tracking-normal text-paper/40\">· 본편 이야기에서 받은 물건 — 칸을 차지하지 않는다</span></p>\n          {keyItems.length === 0 ? <p className=\"mt-2 text-xs text-paper/45\">아직 없다.</p> : <ul className=\"mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5\" aria-label=\"중요한 아이템\" data-key-items>\n            {keyItems.map((item) => (\n              <li key={`key:${item.id}`}>\n                <button type=\"button\" data-item={item.id} onMouseEnter={(event) => tipFor(item, event)} onMouseMove={(event) => tipFor(item, event)} onMouseLeave={() => setHover(null)}\n                  onClick={() => { setErr(''); setTargeting(false); setSel(item.id); setSelectedStack(null); setDiscardQty(1) }}\n                  aria-label={`${displayName(item)} ×${countOf(player, item.id)}`} className=\"tilt flex w-full flex-col items-center gap-1 rounded-xl border border-gold/35 bg-gold-fill/[0.06] p-2 hover:bg-gold-fill/15\">\n                  <ItemIcon item={item} size={40} className=\"shrink-0\" />\n                  <span className=\"w-full truncate text-center text-[11px] text-paper\">{displayName(item)}</span>\n                  <span className=\"text-[11px] text-gold\">×{countOf(player, item.id)}</span>\n                </button>\n              </li>\n            ))}\n          </ul>}\n          {trusted.mode === 'verified' &&"],
      ["                {picked && picked.id !== BAG_ID && bags > 0 && !inBattle && onBag && (", "                {picked && picked.id !== BAG_ID && !picked.tags?.includes('중요한 아이템') && bags > 0 && !inBattle && onBag && ("],
      ["                {picked && !inBattle && <button type=\"button\" onClick={() => setDiscardConfirm(true)}", "                {picked && !inBattle && !picked.tags?.includes('중요한 아이템') && <button type=\"button\" onClick={() => setDiscardConfirm(true)}"],
      ["<p>{hover.item.obtain || '취득 경로 미정'}</p>", "<p>{hover.item.obtain || globalThis.BIRYEONG_CODEX?.items?.find((x) => x.id === hover.item.id)?.from || '아직 알려진 곳이 없다'}</p>"],
    ],
  },
  // ── v1.9.5 본편 3인 전투: 도감에 없는 이야기 상대는 판(view.enemy)이 보내 준 상대를 쓴다 ──
  {
    file: 'ui/components/locations/MultiBattle.jsx',
    edits: [
      ["  const enemy = enemyById(view.enemyId)", "  const enemy = view.enemy ?? enemyById(view.enemyId)"],
      ["                  상대 고르기\n", "                  닫기\n"],
    ],
  },
  // ── v1.9.5 튜토리얼: 허수아비 체력을 크게 두고 누구도 1 밑으로 떨어지지 않게(되살리기 연출 없음). 마지막 한 방(finisher)에서만 쓰러진다. #3 소지품은 오른쪽 아래 [소지품] ──
  {
    file: 'game/battleTutorial2.js',
    edits: [
      ["  hp: 46,", "  hp: 9999,"],
      ["  hp: 70,", "  hp: 9999,"],
      ["  hp: 90,", "  hp: 9999,"],
    ],
  },
  {
    file: 'ui/components/BattleTutorial2.jsx',
    edits: [
      ["    if (st.ehp <= 0 || st.php <= 0 || st.over) {\n      const ehpFloor = Math.max(1, Math.ceil((st.enemy?.hp ?? 10) * 0.35))\n      const phpFloor = Math.max(1, Math.ceil((st.phpMax ?? 100) * 0.5))\n      return { ...st, ehp: Math.max(st.ehp, ehpFloor), php: Math.max(st.php, phpFloor), over: false }\n    }", "    if (st.ehp <= 0 || st.php <= 0 || st.over) {\n      // 비령: 되살리지 않는다 — 허수아비 체력이 아주 많고, 누구도 1 밑으로는 내려가지 않을 뿐이다.\n      return { ...st, ehp: Math.max(st.ehp, 1), php: Math.max(st.php, 1), over: false }\n    }"],
      ["      const r = fireTurn(bRef.current, { stats, mp: mpRef.current, boost: false }, Math.random)\n      const wasFinished = r.state?.over || r.state?.ehp <= 0 || r.state?.php <= 0\n      setB(clampAlive(r.state))\n      pushLog(filterEndLog(r.events, wasFinished))", "      const kill = !!step.finisher // 비령: 마지막 한 방에서는 허수아비를 정말 쓰러뜨린다\n      const r = fireTurn(kill ? { ...bRef.current, ehp: 1 } : bRef.current, { stats, mp: mpRef.current, boost: false }, Math.random)\n      const wasFinished = r.state?.over || r.state?.ehp <= 0 || r.state?.php <= 0\n      setB(kill && r.state?.ehp <= 0 ? { ...r.state, php: Math.max(1, r.state.php) } : clampAlive(r.state))\n      pushLog(kill ? r.events : filterEndLog(r.events, wasFinished))"],
      ["'모바일 기준 상단, PC/탭 기준 왼쪽 하단에 \\'내 소지품 확인하기\\' 버튼이 있어요. 지금 저기를 직접 한 번 눌러 보실래요?'", "'화면 오른쪽 아래(모바일은 아래쪽 상태 창)에 \\'소지품\\' 버튼이 있어요. 지금 저기를 직접 한 번 눌러 보실래요? 소지품 창이 열리면 닫고 돌아오세요.'"],
      ["    { auto: 'enemy' },\n    { auto: 'fire' },\n    { face: 'guide', lines: ['한 방이 묵직하고 좋죠?", "    { auto: 'enemy' },\n    { auto: 'fire', finisher: true },\n    { face: 'guide', lines: ['한 방이 묵직하고 좋죠?"],
      ["          m.pendingDeath = false\n          m.php = Math.max(1, Math.ceil(m.phpMax * 0.5))\n          m.status = 'alive'", "          m.pendingDeath = false\n          m.php = 1\n          m.status = 'alive'"],
      ["      if (m.php <= 0) m.php = Math.max(1, Math.ceil(m.phpMax * 0.5))", "      if (m.php <= 0) m.php = 1"],
      ["    if (mb.ehp <= 0 || mb.over || mb.ehp > mb.enemy.hp) {\n      mb.ehp = Math.max(1, Math.min(mb.enemy.hp, Math.ceil(mb.enemy.hp * 0.35)))", "    if (mb.killed) return // 비령: 마무리 한 방으로 정말 쓰러졌다\n    if (mb.ehp <= 0 || mb.over || mb.ehp > mb.enemy.hp) {\n      mb.ehp = Math.max(1, Math.min(mb.enemy.hp, mb.ehp))"],
      ["    if (mb) mb.ehp = Math.max(mb.ehp, 999_999)", "    if (mb) mb.ehpBefore = mb.ehp // 비령: 허수아비 체력이 넉넉해 덮어 둘 필요가 없다"],
      ["      preserveEnemyHp(mb)\n      const evs = resolveTurn(mb, Math.random)\n      clampMB(mb)\n      announceAllyPsychic(evs)", "      preserveEnemyHp(mb)\n      if (step.finisher) mb.ehp = 1 // 비령: 마지막 한 방에서는 정말 쓰러뜨린다\n      const evs = resolveTurn(mb, Math.random)\n      if (step.finisher && mb.ehp <= 0) { mb.killed = true; mb.ehp = 0; for (const m of mb.members) { if (m.php <= 0) m.php = 1; m.status = 'alive' } }\n      clampMB(mb)\n      announceAllyPsychic(evs)"],
      ["    { face: 'guide-surprise', lines: ['드디어 다 모았어요 — 터뜨려 볼게요!'], auto: 'guide' },", "    { face: 'guide-surprise', lines: ['드디어 다 모았어요 — 터뜨려 볼게요!'], auto: 'guide', finisher: true },"],
    ],
  },
  // ── v1.9.1 급식실 익명 사연: 서버(Supabase)에 잇는다(globalThis.__BRY_CAFE — auth.js). 투고하면 검토 없이 바로 실리고, 쓴 본인과 관리자가 뗄 수 있다 ──
  {
    file: 'ui/adapters/online.js',
    edits: [
      ['export const fetchNewspaper = notConnected()', "export const fetchNewspaper = async (date) => (globalThis.__BRY_CAFE ? globalThis.__BRY_CAFE.fetch(date) : { ok: false, error: 'not-connected' })"],
      ['export const submitStory = notConnected()', "export const submitStory = async (body) => (globalThis.__BRY_CAFE ? globalThis.__BRY_CAFE.submit(body) : { ok: false, error: 'not-connected' })"],
    ],
  },
  {
    file: 'ui/components/locations/Cafeteria.jsx',
    edits: [
      ["setNote({ ok: true, text: '투고함에 넣었어요. 관리자가 살펴보고 신문에 올릴지 정해요. (쓴 사람은 알려지지 않아요)' })\n      onSubmitted?.()", "setNote({ ok: true, text: '오늘 자 신문에 바로 실렸어요. (쓴 사람은 아무에게도 알려지지 않아요)' })\n      onSubmitted?.()\n      load()"],
      ["} else setNote({ ok: false, text: ERR[r.error] ?? '투고하지 못했어요.' })", "} else setNote({ ok: false, text: ERR[r.error] ?? r.message ?? '투고하지 못했어요.' })"],
      ['아무 이야기나 적어 넣어 보세요. 관리자가 확인해서 신문에 올려요. 쓴 사람은 알려지지 않고, #1, #2, #3 순서로만 실려요.', '아무 이야기나 적어 넣어 보세요. 투고하면 바로 오늘 자 신문에 실려요. 쓴 사람은 아무에게도 알려지지 않고, #1, #2, #3 순서로만 실려요.'],
      ["'slow-down': '잠시 후에 다시 투고해 주세요. (1시간에 5건까지)',", "'slow-down': '잠시 후에 다시 투고해 주세요. (하루 30건까지)',"],
      ['<p className="text-xs font-bold text-gold">{s.title || `#${s.no}`}</p>', '<p className="flex items-center justify-between text-xs font-bold text-gold"><span>{s.title || `#${s.no}`}{s.mine ? \' · 내가 쓴 사연\' : \'\'}</span>{(s.mine || globalThis.__BRY_CAFE?.admin()) && <button type="button" data-story-remove className="flat-btn-ghost text-[11px]" onClick={() => { if (window.confirm(\'이 사연을 신문에서 뗄까요?\')) globalThis.__BRY_CAFE.remove(s.id).then(load) }}>{s.mine ? \'떼기\' : \'떼기(관리자)\'}</button>}</p>'],
    ],
  },
  // ── v1.3 본편 새 아이템: 보관고 아이템 목록 뒤에 붙인다(story-items.txt → reskin.data.js) ──
  {
    file: 'game/items.js',
    edits: [
      ["import { V79_SHEET_DATA } from './v79SheetData.js'", "import { V79_SHEET_DATA } from './v79SheetData.js'\nimport '@story/story5.js'\nimport { STORY_ITEMS as __STORY_ITEMS, NEW_ITEMS as __NEW_ITEMS } from '@biryeong/reskin.data.js'\nimport { AIL_ITEMS as __AIL_ITEMS } from '@story/ailments.js'\nimport { NEW_SPIRIT_ITEMS as __SPIRIT_ITEMS } from '@story/newSpirits.js'"],
      ['export const ITEMS = RAW_ITEMS.map((original) => {', 'export const ITEMS = [...RAW_ITEMS, ...__STORY_ITEMS, ...__NEW_ITEMS, ...__AIL_ITEMS, ...__SPIRIT_ITEMS].map((original) => {'],
    ],
  },
  // ── v1.3 본편 제작법은 처음엔 잠겨 있다: 연 것(globalThis.__BRY_OPEN — usePlayHost 가 채운다)만 제작 칸 · 제작법 목록에 든다 ──
  {
    file: 'game/freeCraft.js',
    edits: [
      ['for (const r of PLACE_RECIPES[place] ?? []) {', 'for (const r of PLACE_RECIPES[place] ?? []) {\n    if (r.unlock && !globalThis.__BRY_OPEN?.has(r.id)) continue'],
    ],
  },
  {
    file: 'ui/components/locations/Workshop.jsx',
    edits: [['<RecipeBook listed={LISTED}', '<RecipeBook listed={withMeta(RECIPES).filter((x) => !x.r.unlock || globalThis.__BRY_OPEN?.has(x.r.id))}']],
  },
  {
    file: 'ui/components/locations/Cooking.jsx',
    edits: [['<RecipeBook listed={LISTED}', '<RecipeBook listed={withMeta(COOK_RECIPES).filter((x) => !x.r.unlock || globalThis.__BRY_OPEN?.has(x.r.id))}']],
  },
  // ── v1.3 본편 아이템의 수급처(제작법 목록의 '얻을 길 없음' 대신 '본편'으로 보인다) ──
  {
    file: 'game/materialLevels.js',
    edits: [
      ["import { LOST_THINGS } from './travelEvents.js'", "import { LOST_THINGS } from './travelEvents.js'\nimport { STORY_ITEMS as __SI } from '@biryeong/reskin.data.js'"],
      ["  add('charcoal', { type: '제작 실패', where: '조리실', what: '제작법에 없는 조합으로 만들면', level: 0 })", "  add('charcoal', { type: '제작 실패', where: '조리실', what: '제작법에 없는 조합으로 만들면', level: 0 })\n  for (const it of __SI) if (it.price == null) add(it.id, { type: '본편', where: '본편 퀘스트', what: it.tags?.includes('전리품') ? '이야기 전투에서 이기면' : '퀘스트가 준다', level: 0 })"],
    ],
  },
  // ── v1.8 본편: 소지품에서 [조사한다] — 본편이 '조사하라'고 한 물건에만 단추가 생긴다 ──
  {
    file: 'ui/components/InventoryModal.jsx',
    edits: [
      // (v1.9.7 묶음이 먼저 '버리기' 줄에 중요한 아이템 조건을 붙였으므로 그 줄 앞에 끼운다)
      ["                {picked && !inBattle && !picked.tags?.includes('중요한 아이템') && <button type=\"button\" onClick={() => setDiscardConfirm(true)}",
       "                {picked && !inBattle && globalThis.__BRY_INSPECT?.can(picked.id) && <button type=\"button\" data-inspect onClick={() => { const id = picked.id; closeAll(); globalThis.__BRY_INSPECT.run(id) }} className=\"flat-btn !py-1 text-xs\">조사한다</button>}\n                {picked && !inBattle && !picked.tags?.includes('중요한 아이템') && <button type=\"button\" onClick={() => setDiscardConfirm(true)}"],
    ],
  },
  // ── v1.6 붉은여우 부적: 다인 전투에서 다른 일행이 가진 영능력을 한 번 빌려 쓴다(의지력은 똑같이 든다) ──
  {
    file: 'game/mbattle.js',
    edits: [
      ["  // 초보용 고독: 앞으로 3라운드 적이 받는 피해 +20% (보스 포함).\n  if (e.enemyVulnerability) {",
       "  if (e.borrowPsychic) {\n    if (!mb.members.some((x) => x.id !== m.id && x.status === 'alive' && x.psychics?.length)) return { error: '영능력을 빌릴 일행이 없다.' }\n    m.borrowPsychic = (m.borrowPsychic || 0) + e.borrowPsychic\n    addLog(mb, [{ kind: 'info', text: `${m.name}의 붉은여우 부적! 이번 전투에서 일행의 영능력을 한 번 빌려 쓸 수 있다.` }], m.id)\n    return { ok: true }\n  }\n  // 초보용 고독: 앞으로 3라운드 적이 받는 피해 +20% (보스 포함).\n  if (e.enemyVulnerability) {"],
      ["  if (a === 'psychic' && mb.enemy.boss && Array.isArray(m.psychicBring) && !m.psychicBring.includes(act.psychic) && m.borrowedPsychic !== act.psychic) return { error: 'not-brought' }",
       "  const __borrow = a === 'psychic' && (m.borrowPsychic || 0) > 0 && !(m.psychics || []).includes(act.psychic) && mb.members.some((x) => x.id !== m.id && x.status === 'alive' && (x.psychics || []).includes(act.psychic))\n  if (a === 'psychic' && !__borrow && mb.enemy.boss && Array.isArray(m.psychicBring) && !m.psychicBring.includes(act.psychic) && m.borrowedPsychic !== act.psychic) return { error: 'not-brought' }"],
    ],
  },
  // ── v1.3 보스 고유 패턴: 단독 전투 화면에 이야기 전투 훅(systems/play/src/storyBoss.js)을 끼운다 ──
  {
    file: 'ui/components/locations/Battle.jsx',
    edits: [
      ["import { useCallback, useEffect, useRef, useState } from 'react'", "import { useCallback, useEffect, useRef, useState } from 'react'\nimport * as __SB from '@story/storyBoss.js'"],
      // 내 행동 직후(일반 행동 · 영능력)
      ['if (!r.invalid) r = afterPlayer(cur, r, { action, mp: mpRef.current })', 'if (!r.invalid) r = __SB.afterPlayer(cur, afterPlayer(cur, r, { action, mp: mpRef.current }), action)'],
      ["r = afterPlayer(cur, r, { action: 'psychic', mp: mpRef.current })", "r = __SB.afterPlayer(cur, afterPlayer(cur, r, { action: 'psychic', mp: mpRef.current }), 'psychic')"],
      // 상대 턴
      ['const r = enemyTurn(state0, { stats, mp: mpRef.current, reduction: state.earthReduction || 0 })', 'const r = __SB.enemyTurn(state0, enemyTurn, { stats, mp: mpRef.current, reduction: state.earthReduction || 0 })'],
      // 이야기 행동(이름 부르기 · 이름 묻기 · 금줄 끊기 …) — 턴을 쓰면 상대 턴으로 넘어간다
      ['  // 효험(모두가 가진 영능력): 켜 두면 턴을 쓰지 않는다.', `  const storyAct = (id, arg) => {
    const cur = bRef.current
    if (!cur || cur.over || cur.pendingDeath || busy || phase !== 'fight') return
    const r = __SB.act(cur, id, arg, { stats, mp: mpRef.current })
    if (!r) return
    if (r.invalid) { push(r.events || []); return }
    setPsyOpen(false)
    setScanOpen(false)
    if (r.mpCost) spend(-r.mpCost)
    setB(r.state)
    push(r.events || [])
    if (r.state.over) finish(r.state)
    else if (!r.free) runEnemy(r.state)
  }

  // 효험(모두가 가진 영능력): 켜 두면 턴을 쓰지 않는다.`],
      ['{buffArmed && !b.over && (', '<__SB.Panel b={b} myTurn={myTurn} onAct={storyAct} />\n\n      {buffArmed && !b.over && ('],
      ['<p className="mt-2 text-sm text-paper/80">수렵은 잠시 멈춥니다. 승리하면 영력 20을 얻습니다.</p>', '{encounter.story ? <__SB.Intro e={encounter} /> : <p className="mt-2 text-sm text-paper/80">수렵은 잠시 멈춥니다. 승리하면 영력 20을 얻습니다.</p>}'],
    ],
  },
]

/** 한 파일의 원문에 조각을 적용한다. relPath: systems/vault/modules 기준 경로 */
SOURCE_PATCHES.unshift(...VAULT_EDITS_D06) // 보관고 원본 위에 가장 먼저 끼운다(그때 고친 글이 원본 기준이라)
// V.01 영능력 얻는 방법 세기: 일행 전투 화면값(viewOfMember)에도 한 판의 기록을 싣는다 — 다른 조각이 칸을 다 붙인 뒤에 끼운다
// V.01 개척에서 만나는 요괴 · 수렵은 영력을 주지 않는다 — 하루 3번 영력은 퇴마 실습 · 추가전투에서만
SOURCE_PATCHES.push({ file: 'game/huntField.js', edits: [
  ["  const gain = win && !__capped ? Math.max(0, Math.min(s.encounter.rewardSpirit ?? 20, SPIRIT_BASELINE_MAX - player.spirit)) : 0", "  const gain = 0 // V.01 개척에서 만나는 요괴는 영력을 주지 않는다(하루 3번 영력은 퇴마 실습 · 추가전투에서만)"],
  ["${__capped ? '(오늘 전투로 얻는 영력 3번은 모두 받았다)' : `영력 +${gain}`}", "${itemList ? '' : '(개척 요괴는 영력을 주지 않는다)'}"],
] })
SOURCE_PATCHES.push({ file: 'game/hunt.js', edits: [
  ["  const spiritGain = __capped ? 0 : enemy.reward.spirit ?? 0\n", "  const spiritGain = 0 // V.01 수렵도 영력을 주지 않는다(하루 3번 영력은 퇴마 실습 · 추가전투에서만)\n"],
] })
SOURCE_PATCHES.push({ file: 'game/mbattle.js', edits: [["  dmgCut: m.dmgCut || 0,\n})", "  dmgCut: m.dmgCut || 0,\n  bryStat: m.bryStat || {},\n})"]] })

export function applyPatches(relPath, text) {
  // 같은 파일에 묶음이 여럿이면 적힌 차례대로 모두 끼운다(앞 묶음만 쓰고 뒤를 건너뛰지 않는다).
  for (const p of SOURCE_PATCHES.filter((x) => relPath.replace(/\\/g, '/').endsWith(x.file))) {
    for (const [find, put] of p.edits) {
      const n = text.split(find).length - 1
      if (n !== 1) throw new Error(`보관고 조각을 끼울 자리를 찾지 못했다 (${p.file}, ${n}곳): ${find.slice(0, 60)}`)
      text = text.replace(find, () => put)
    }
  }
  if (relPath.replace(/\\/g, '/').endsWith('ui/components/BattleTutorial2.jsx')) text = tutorVoice(text)
  if (relPath.replace(/\\/g, '/').endsWith('game/explore.js')) text = awardText(text)
  return text
}

/**
 * vD.04.4 본관 1층 상장 거치대 [상장을 열람한다]: 보관고에 남은 옛 헌정 문구를 묶음에 싣지 않는다.
 * 화면에는 조사 시트 글(josa-overrides.json)이 덮어 보이지만, 묶음 파일 안에도 옛 글이 남지 않게 같은 글로 바꿔 둔다.
 */
function awardText(text) {
  const J = JSON.parse(readFileSync(new URL('../biryeong/josa-overrides.json', import.meta.url), 'utf8'))
  const find = (o) => (Array.isArray(o) ? o.map(find).find(Boolean) : o && typeof o === 'object' ? (o.path?.join('/') === 'f1/awards/awardOpen' ? o.texts?.[0] : Object.values(o).map(find).find(Boolean)) : null)
  const put = find(J)
  if (!put) throw new Error('상장 글을 조사 시트에서 찾지 못했다 (josa-overrides.json f1/awards/awardOpen)')
  const re = /'안녕하세요! 저는 게임의 제작자(?:[^'\\]|\\.)*'/g
  const n = (text.match(re) || []).length
  if (n !== 1) throw new Error(`상장 글 자리를 찾지 못했다 (explore.js, ${n}곳)`)
  return text.replace(re, () => JSON.stringify(put))
}

/**
 * vC.01 튜토리얼 진행자를 「훈련관」으로: 이름 · 얼굴(단색 원) · 말투.
 * 말은 내용은 그대로 두고 본편의 훈련관 말투로 다시 쓴 것(systems/biryeong/tutor-lines.json, 원문과 같은 차례 88줄)으로 한 줄씩 바꾼다.
 */
function tutorVoice(text) {
  const lines = JSON.parse(readFileSync(new URL('../biryeong/tutor-lines.json', import.meta.url), 'utf8'))
  let i = 0
  text = text.replace(/lines:\s*\[([\s\S]*?)\](?=\s*[,}])/g, (whole, body) => whole.replace(body, () => body.replace(/'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g, () => {
    const t = lines[i++]
    if (t == null) throw new Error('튜토리얼 대사 수가 원문보다 적다 (tutor-lines.json)')
    return t.includes('${') ? '`' + t.replace(/`/g, '\\`') + '`' : JSON.stringify(t)
  })))
  if (i !== lines.length) throw new Error(`튜토리얼 대사 수가 맞지 않는다: 원문 ${i}줄 · 새 글 ${lines.length}줄`)
  const img = '<img src={FACE_SRC[face] ?? FACE_SRC.guide ?? undefined} alt={npcName(GUIDE)} className="npc-portrait size-14 shrink-0 rounded-xl bg-edge/10 object-cover object-top sm:size-16" draggable={false} />'
  if (text.split(img).length !== 2) throw new Error('튜토리얼 얼굴 자리를 찾지 못했다')
  text = text.replace(img, () => '<span data-tutor-face aria-hidden="true" className="size-14 shrink-0 rounded-full sm:size-16" style={{ background: \'#b8643c\', borderRadius: \'50%\', boxShadow: \'0 0 0 2px #0b1522, 0 0 0 3px #c9a961\' }} />')
  if (!text.includes('npcName(GUIDE)')) throw new Error('튜토리얼 진행자 이름 자리를 찾지 못했다')
  text = text.split("{npcName(GUIDE)}이(가) 직접 플레이로").join("훈련관이 직접 플레이로").split('npcName(GUIDE)').join("'훈련관'")
  return text
}
// ── V.01 소지품: 칸 옮기기(드래그 · 두 번 누르기) · 가방 이름(#태그) — 다른 소지품 조각이 모두 끼워진 뒤에 ──
SOURCE_PATCHES.push({ file: 'ui/components/InventoryModal.jsx', edits: [["import { INVENTORY_SLOTS, countSlots, inventoryStacks, maxStack, capacityFor } from '../../game/inventoryCapacity'", "import { INVENTORY_SLOTS, countSlots, inventoryStacks, maxStack, capacityFor } from '../../game/inventoryCapacity'\nimport { arrange, swapAt } from '@story/slotOrder.js'\nimport { useDragSwap } from '@story/slotDrag.js'\nimport { bagName } from '../../game/bag'"], ["onClaimPending, onBag, ", "onClaimPending, onBag, onReorder, onNameBag, "], ["  const [bagQuery, setBagQuery] = useState('') // v-B.18 가방 속 검색\n", "  const [bagQuery, setBagQuery] = useState('') // v-B.18 가방 속 검색\n  const [bagNameIn, setBagNameIn] = useState('') // V.01 가방 이름\n"], ["  const stacks = searching ? allStacks.filter(({ item }) => itemMatches(item, query) || itemMatches({ name: `${specialTitleOf(player, item.id)}${item.name}` }, query)) : allStacks\n", "  const stacks = searching ? allStacks.filter(({ item }) => itemMatches(item, query) || itemMatches({ name: `${specialTitleOf(player, item.id)}${item.name}` }, query)) : allStacks\n  // V.01 소지품 칸 옮기기(드래그 · 휴대폰은 [칸 옮기기]를 켜고 두 칸을 차례로 누른다)\n  const slotDrag = useDragSwap((a, b) => { onReorder?.('inv', swapAt(arrange(allStacks.map((s) => `${s.item.id}:${s.index}`), player.invOrder, INVENTORY_SLOTS), a, b)) })\n"], ["              {stacks.map(({ item, ...stack }) => (\n                <li key={`${item.id}:${stack.index}`}>\n                  <button\n                    type=\"button\"\n                    data-item={item.id}\n                    onMouseEnter={(event) => tipFor(item, event)}\n                    onMouseMove={(event) => tipFor(item, event)}\n                    onMouseLeave={() => setHover(null)}\n                    data-bag-picked={bagPickMode && bagSel[item.id] ? '1' : undefined}\n                    onClick={() => {\n                      if (bagPickMode) { if (item.id === BAG_ID || item.tags?.includes('중요한 아이템')) return; setBagSel((m) => { const n = { ...m }; if (n[item.id]) delete n[item.id]; else n[item.id] = countOf(player, item.id); return n }); return }\n                      setErr('')\n                      setTargeting(false)\n                      setSel(item.id)\n                      setSelectedStack(stack)\n                      setDiscardQty(1)\n                    }}\n                    aria-label={item.slot === 'weapon' ? `${displayName(item)}${enhTotal(player, item.id) > 0 ? ` +${enhTotal(player, item.id)}` : ''}` : `${displayName(item)} ×${stack.quantity}`}\n                    className=\"tilt flex w-full flex-col items-center gap-1 rounded-xl bg-edge/[0.07] p-2 hover:bg-gold-fill/15\"\n                  >\n                    <ItemIcon item={item} size={40} className=\"shrink-0\" />\n                    <span className=\"w-full truncate text-center text-[11px] text-paper\">{displayName(item)}</span>\n                    <span className=\"text-[11px] text-gold\">{item.slot === 'weapon' ? (enhTotal(player, item.id) > 0 ? `+${enhTotal(player, item.id)}` : '') : `×${stack.quantity}`}</span>\n                  </button>\n                </li>\n              ))}\n              {!searching && Array.from({ length: Math.max(0, INVENTORY_SLOTS - stacks.length) }, (_, i) => (\n                <li key={`empty:${i}`} aria-hidden=\"true\" className=\"flex min-h-24 flex-col items-center justify-center rounded-xl border border-dashed border-edge/15 bg-shade/10 text-xs text-paper/20\">—</li>\n              ))}\n", "              {(searching ? stacks.map((s) => `${s.item.id}:${s.index}`) : arrange(allStacks.map((s) => `${s.item.id}:${s.index}`), player.invOrder, INVENTORY_SLOTS)).map((key, pos) => {\n                const s0 = key ? allStacks.find((x) => `${x.item.id}:${x.index}` === key) : null\n                if (!s0) return <li key={`empty:${pos}`} {...(searching ? {} : slotDrag.props(pos, false))} onClick={() => !searching && slotDrag.tap(pos, false)} data-empty-slot className={`flex min-h-24 flex-col items-center justify-center rounded-xl border border-dashed border-edge/15 bg-shade/10 text-xs text-paper/20${slotDrag.ring(pos)}`}>—</li>\n                const { item, ...stack } = s0\n                return (\n                <li key={key} {...(searching || bagPickMode ? {} : slotDrag.props(pos))} className={`rounded-xl${slotDrag.ring(pos)}`}>\n                  <button\n                    type=\"button\"\n                    data-item={item.id}\n                    onMouseEnter={(event) => tipFor(item, event)}\n                    onMouseMove={(event) => tipFor(item, event)}\n                    onMouseLeave={() => setHover(null)}\n                    data-bag-picked={bagPickMode && bagSel[item.id] ? '1' : undefined}\n                    onClick={() => {\n                      if (!searching && !bagPickMode && slotDrag.tap(pos)) return // V.01 칸 옮기기 모드\n                      if (bagPickMode) { if (item.id === BAG_ID || item.tags?.includes('중요한 아이템')) return; setBagSel((m) => { const n = { ...m }; if (n[item.id]) delete n[item.id]; else n[item.id] = countOf(player, item.id); return n }); return }\n                      setErr('')\n                      setTargeting(false)\n                      setSel(item.id)\n                      setSelectedStack(stack)\n                      setDiscardQty(1)\n                    }}\n                    aria-label={item.slot === 'weapon' ? `${displayName(item)}${enhTotal(player, item.id) > 0 ? ` +${enhTotal(player, item.id)}` : ''}` : `${displayName(item)} ×${stack.quantity}`}\n                    className={`tilt flex w-full flex-col items-center gap-1 rounded-xl bg-edge/[0.07] p-2 hover:bg-gold-fill/15${slotDrag.tapMode ? ' cursor-move' : ''}`}\n                  >\n                    <ItemIcon item={item} size={40} className=\"shrink-0\" />\n                    <span className=\"w-full truncate text-center text-[11px] text-paper\">{displayName(item)}</span>\n                    <span className=\"text-[11px] text-gold\">{item.slot === 'weapon' ? (enhTotal(player, item.id) > 0 ? `+${enhTotal(player, item.id)}` : '') : `×${stack.quantity}`}</span>\n                  </button>\n                </li>\n                )\n              })}\n"], ["          {owned.length > 0 && <ItemSearchBox className=\"mt-2\" label=\"소지품 검색\" value={query} onChange={setQuery} count={stacks.length} total={allStacks.length} />}\n", "          {owned.length > 0 && <ItemSearchBox className=\"mt-2\" label=\"소지품 검색\" value={query} onChange={setQuery} count={stacks.length} total={allStacks.length} />}\n          {onReorder && !searching && owned.length > 0 && <div className=\"mt-2 flex flex-wrap items-center gap-2 text-xs\" data-slot-bar><button type=\"button\" data-slot-mode aria-pressed={slotDrag.tapMode} onClick={() => { closeAll(); slotDrag.setTapMode(!slotDrag.tapMode) }} className={slotDrag.tapMode ? 'flat-btn !py-1 text-xs' : 'flat-btn-ghost !py-1 text-xs'}>{slotDrag.tapMode ? '칸 옮기기 끝내기' : '칸 옮기기'}</button>{slotDrag.tapMode ? <span className=\"text-gold\" data-slot-hint>옮길 칸을 누른 뒤 놓을 칸(빈 칸도 된다)을 누르세요.</span> : <span className=\"text-paper/45\">컴퓨터에서는 칸을 끌어다 놓아도 된다.</span>}</div>}\n"], ["<button key={i} type=\"button\" role=\"tab\" aria-selected={bagOpen === i} onClick={() => { setBagOpen(i); setBagPick(null) }} className={`rounded-full px-3 py-0.5 text-xs ${bagOpen === i ? 'bg-gold/15 text-gold' : 'text-paper/60'}`}>가방 {i + 1}</button>", "<button key={i} type=\"button\" role=\"tab\" aria-selected={bagOpen === i} onClick={() => { setBagOpen(i); setBagPick(null); setBagNameIn('') }} className={`rounded-full px-3 py-0.5 text-xs ${bagOpen === i ? 'bg-gold/15 text-gold' : 'text-paper/60'}`}>{bagName(player, i) ? `#${bagName(player, i)}` : `가방 ${i + 1}`}</button>"], ["                {all.length > 0 && <ItemSearchBox className=\"mb-3\" label=\"가방 속 검색\"", "                {bagName(player, i) ? <p className=\"mb-3 text-xs text-gold\" data-bag-name={i}>#{bagName(player, i)}</p> : onNameBag && <div className=\"mb-3 flex items-center gap-2\" data-bag-name-form><input aria-label=\"가방 이름\" maxLength={12} value={bagNameIn} onChange={(e) => setBagNameIn(e.target.value)} placeholder=\"가방 이름 (한 번 붙이면 못 바꾼다)\" className=\"h-7 min-w-0 flex-1 rounded border border-edge/30 bg-shade px-2 text-xs text-paper\" /><button type=\"button\" className=\"flat-btn !py-1 text-xs\" disabled={!bagNameIn.trim()} onClick={() => { const nm = bagNameIn.trim(); if (!nm || !window.confirm(`이 가방에 「#${nm}」 이름을 붙일까요? 한 번 붙이면 바꿀 수 없다.`)) return; const r = onNameBag(i, nm); if (r?.error) setErr(r.error); else setBagNameIn('') }}>이름 붙이기</button></div>}\n                {all.length > 0 && <ItemSearchBox className=\"mb-3\" label=\"가방 속 검색\""]] })
// ── V.01 물품보관함: 칸 옮기기 ──
SOURCE_PATCHES.push({ file: 'ui/components/Locker.jsx', edits: [["import ItemIcon from './ItemIcon'\n", "import ItemIcon from './ItemIcon'\nimport { sortIds, swapAt } from '@story/slotOrder.js'\nimport { useDragSwap } from '@story/slotDrag.js'\n"], ["function Tile({ item, count, slots, onOpen }) {\n  return (\n    <li>", "function Tile({ item, count, slots, onOpen, liProps, ring = '' }) {\n  return (\n    <li {...(liProps ?? {})} className={`rounded-xl${ring}`}>"], ["  const inBoxAll = ITEMS.filter((i) => (box[i.id] || 0) > 0)\n", "  // V.01 보관함 안 칸 순서를 직접 정한다(드래그 · 휴대폰은 [칸 옮기기]를 켜고 두 칸을 차례로)\n  const inBoxIds = sortIds(ITEMS.filter((i) => (box[i.id] || 0) > 0).map((i) => i.id), player.lockerOrder?.[grade])\n  const inBoxAll = inBoxIds.map((id) => ITEMS.find((i) => i.id === id))\n  const drag = useDragSwap((a, b) => globalThis.BiryeongReorder?.('locker', swapAt(inBoxIds, a, b), grade))\n"], ["      <p className=\"mt-4 text-[11px] tracking-widest text-paper/55\">보관함 안</p>\n", "      <div className=\"mt-4 flex items-center justify-between gap-2\"><p className=\"text-[11px] tracking-widest text-paper/55\">보관함 안</p>{!query && inBoxAll.length > 1 && <button type=\"button\" data-locker-slot-mode aria-pressed={drag.tapMode} onClick={() => drag.setTapMode(!drag.tapMode)} className={`rounded-full px-2 py-0.5 text-[10px] ${drag.tapMode ? 'bg-gold/20 text-gold' : 'bg-edge/10 text-paper/60'}`}>{drag.tapMode ? '칸 옮기기 끝내기' : '칸 옮기기'}</button>}</div>\n      {drag.tapMode && <p className=\"mt-1 text-[10px] text-gold/80\">옮길 칸을 누른 뒤 바꿀 칸을 누르세요. 컴퓨터에서는 끌어다 놓아도 된다.</p>}\n"], ["          {inBox.map((item) => (\n            <Tile key={item.id} item={item} count={box[item.id]} slots={slotsFor(item.id, box[item.id])} onOpen={(id) => setSel({ id, mode: 'out' })} />\n          ))}", "          {inBox.map((item, pos) => (\n            <Tile key={item.id} item={item} count={box[item.id]} slots={slotsFor(item.id, box[item.id])} liProps={query ? undefined : drag.props(pos)} ring={query ? '' : drag.ring(pos)} onOpen={(id) => { if (!query && drag.tap(pos)) return; setSel({ id, mode: 'out' }) }} />\n          ))}"]] })
// V.01 가방 속 칸 옮기기 · 자동 정렬(분류순 · 가나다순) — 소지품 · 가방 · 물품보관함
SOURCE_PATCHES.push({"file": "ui/components/InventoryModal.jsx", "edits": [["import { arrange, swapAt } from '@story/slotOrder.js'", "import { arrange, swapAt, sortKeys } from '@story/slotOrder.js'"], ["  const slotDrag = useDragSwap((a, b) => { onReorder?.('inv', swapAt(arrange(allStacks.map((s) => `${s.item.id}:${s.index}`), player.invOrder, INVENTORY_SLOTS), a, b)) })\n", "  const slotDrag = useDragSwap((a, b) => { onReorder?.('inv', swapAt(arrange(allStacks.map((s) => `${s.item.id}:${s.index}`), player.invOrder, INVENTORY_SLOTS), a, b)) })\n  // V.01 가방 속 칸 옮기기 + 자동 정렬([분류순] · [가나다순])\n  const [sortMode, setSortMode] = useState('cat')\n  const bagI = bagOpen == null ? 0 : Math.min(bagOpen, Math.max(0, bagCount(player) - 1))\n  const bagKeys = inventoryStacks(bagContents(player, bagI)).map((st) => `${st.id}:${st.index}`)\n  const bagDrag = useDragSwap((a, b) => { onReorder?.('bag', swapAt(arrange(bagKeys, player.bagOrder?.[bagI], BAG_SLOTS), a, b), bagI) })\n  const sortBar = (onSort, attr) => <span className=\"inline-flex items-center gap-1\" {...{ [attr]: '' }}><span className=\"text-paper/45\">정렬</span>{[['cat', '분류순'], ['name', '가나다순']].map(([m, l]) => <button key={m} type=\"button\" data-sort={m} aria-pressed={sortMode === m} onClick={() => { setSortMode(m); onSort(m) }} className={sortMode === m ? 'flat-btn !py-1 text-xs' : 'flat-btn-ghost !py-1 text-xs'}>{l}</button>)}</span>\n"], ["<span className=\"text-paper/45\">컴퓨터에서는 칸을 끌어다 놓아도 된다.</span>}</div>}", "<span className=\"text-paper/45\">컴퓨터에서는 칸을 끌어다 놓아도 된다.</span>}{sortBar((m) => onReorder('inv', sortKeys(allStacks.map((s) => `${s.item.id}:${s.index}`), m, itemOf)), 'data-inv-sort')}</div>}"], ["                <ul className=\"grid grid-cols-4 gap-2 sm:grid-cols-5\" aria-label=\"가방 속 물건\">\n                  {list.map((st) => { const it = itemOf(st.id); return <li key={`${st.id}:${st.index}`}><button type=\"button\" data-bag-item={st.id} aria-pressed={bagPick?.id === st.id} onClick={() => { setErr(''); setBagPick({ id: st.id, n: st.quantity }) }} className={`flex w-full flex-col items-center gap-1 rounded-xl p-2 ${bagPick?.id === st.id ? 'bg-gold-fill/20' : 'bg-edge/[0.07] hover:bg-gold-fill/15'}`}><ItemIcon item={it} size={36} /><span className=\"w-full truncate text-center text-[11px] text-paper\">{it?.name}</span><span className=\"text-[11px] text-gold\">×{st.quantity}</span></button></li> })}\n", "                {all.length > 0 && onReorder && !bagQuery.trim() && <div className=\"mb-2 flex flex-wrap items-center gap-2 text-xs\" data-bag-slot-bar><button type=\"button\" data-bag-slot-mode aria-pressed={bagDrag.tapMode} onClick={() => bagDrag.setTapMode(!bagDrag.tapMode)} className={bagDrag.tapMode ? 'flat-btn !py-1 text-xs' : 'flat-btn-ghost !py-1 text-xs'}>{bagDrag.tapMode ? '칸 옮기기 끝내기' : '칸 옮기기'}</button>{sortBar((m) => onReorder('bag', sortKeys(all.map((st) => `${st.id}:${st.index}`), m, itemOf), i), 'data-bag-sort')}{bagDrag.tapMode && <span className=\"text-gold\">옮길 칸을 누른 뒤 놓을 칸을 누르세요.</span>}</div>}\n                <ul className=\"grid grid-cols-4 gap-2 sm:grid-cols-5\" aria-label=\"가방 속 물건\">\n                  {(bagQuery.trim() ? list.map((st) => `${st.id}:${st.index}`) : all.length ? arrange(all.map((st) => `${st.id}:${st.index}`), player.bagOrder?.[i], BAG_SLOTS) : []).map((key, pos) => { const st = all.find((x) => `${x.id}:${x.index}` === key); const dragOk = !bagQuery.trim(); if (!st) return <li key={`e:${pos}`} {...bagDrag.props(pos, false)} onClick={() => bagDrag.tap(pos, false)} data-bag-empty-slot className={`min-h-20 rounded-xl border border-dashed border-edge/15${bagDrag.ring(pos)}`} />; const it = itemOf(st.id); return <li key={key} {...(dragOk ? bagDrag.props(pos) : {})} className={`rounded-xl${bagDrag.ring(pos)}`}><button type=\"button\" data-bag-item={st.id} aria-pressed={bagPick?.id === st.id} onClick={() => { if (dragOk && bagDrag.tap(pos)) return; setErr(''); setBagPick({ id: st.id, n: st.quantity }) }} className={`flex w-full flex-col items-center gap-1 rounded-xl p-2 ${bagPick?.id === st.id ? 'bg-gold-fill/20' : 'bg-edge/[0.07] hover:bg-gold-fill/15'}`}><ItemIcon item={it} size={36} /><span className=\"w-full truncate text-center text-[11px] text-paper\">{it?.name}</span><span className=\"text-[11px] text-gold\">×{st.quantity}</span></button></li> })}\n"]]})
SOURCE_PATCHES.push({"file": "ui/components/Locker.jsx", "edits": [["import { sortIds, swapAt } from '@story/slotOrder.js'", "import { sortIds, swapAt, sortKeys } from '@story/slotOrder.js'"], ["{drag.tapMode ? '칸 옮기기 끝내기' : '칸 옮기기'}</button>}</div>", "{drag.tapMode ? '칸 옮기기 끝내기' : '칸 옮기기'}</button>}</div>\n      {!query && inBoxAll.length > 1 && <div className=\"mt-1 flex items-center justify-end gap-1 text-[10px]\" data-locker-sort><span className=\"text-paper/45\">정렬</span>{[['cat', '분류순'], ['name', '가나다순']].map(([m, l]) => <button key={m} type=\"button\" data-sort={m} onClick={() => globalThis.BiryeongReorder?.('locker', sortKeys(inBoxIds, m, (id) => ITEMS.find((x) => x.id === id)), grade)} className=\"rounded-full bg-edge/10 px-2 py-0.5 text-paper/70 hover:text-gold\">{l}</button>)}</div>}"]]})
// V.01 가방에 넣기: 가방이 2개 이상이면 어느 가방에 넣을지 묻는다 · 같은 물건이 든 가방을 먼저
SOURCE_PATCHES.push({"file": "ui/components/InventoryModal.jsx", "edits": [["  const bagDo = (action) => { const r = onBag?.(action); if (r?.error) setErr(r.error); return r }\n", "  const bagDo = (action) => { const r = onBag?.(action); if (r?.error) setErr(r.error); return r }\n  // V.01 가방이 2개 이상이면 어느 가방에 넣을지 묻는다(이미 같은 물건이 든 가방을 먼저 보여 준다)\n  const [bagAsk, setBagAsk] = useState(null) // { items: [[id, n]], after }\n  const bagPut = (items, after) => { if (bags < 2) { if (!bagDo({ type: 'putSmart', items })?.error) after?.(); return } setErr(''); setBagAsk({ items, after }) }\n"], ["onClick={() => { const r = bagDo({ type: 'putSmart', items: Object.entries(bagSel) }); if (!r?.error) { setBagSel({}); setBagPickMode(false) } }}", "onClick={() => bagPut(Object.entries(bagSel), () => { setBagSel({}); setBagPickMode(false) })}"], ["onClick={() => { const n = Math.min(pn, discardQty); if (!bagDo({ type: 'putSmart', items: [[picked.id, n]] })?.error) closeAll() }}", "onClick={() => { const n = Math.min(pn, discardQty); bagPut([[picked.id, n]], closeAll) }}"], ["onClick={() => { const n = countOf(player, picked.id); if (!bagDo({ type: 'putSmart', items: [[picked.id, n]] })?.error) closeAll() }}", "onClick={() => { const n = countOf(player, picked.id); bagPut([[picked.id, n]], closeAll) }}"], ["    )}\n    </>\n  )\n}", "    )}\n    {bagAsk && createPortal(\n      <div className=\"fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4\" data-bag-ask onClick={() => setBagAsk(null)}>\n        <div className=\"w-full max-w-sm rounded-2xl border border-edge/30 bg-ink p-4 text-sm text-paper shadow-xl\" onClick={(e) => e.stopPropagation()}>\n          <h3 className=\"font-serif text-base text-gold\">어느 가방에 넣을까요?</h3>\n          <p className=\"mt-1 text-xs text-paper/60\">{bagAsk.items.map(([id, n]) => `${itemOf(id)?.name ?? id} ${n}개`).join(', ')}</p>\n          <div className=\"mt-3 flex flex-col gap-2\">\n            {Array.from({ length: bags }, (_, i) => {\n              const c = bagContents(player, i), has = bagAsk.items.reduce((s, [id]) => s + (c[id] || 0), 0)\n              const room = bagAsk.items.some(([id]) => bagRoom(c, id) > 0)\n              return <button key={i} type=\"button\" data-bag-ask-pick={i} disabled={!room} onClick={() => { const r = bagDo({ type: 'putSmart', items: bagAsk.items, bag: i }); const after = bagAsk.after; setBagAsk(null); if (!r?.error) after?.() }} className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left disabled:opacity-40 ${has ? 'border-gold/70 bg-gold/10' : 'border-edge/25 hover:border-gold/50'}`}>\n                <span>가방 {i + 1}{bagName(player, i) ? <span className=\"ml-1 text-gold\">#{bagName(player, i)}</span> : null}{has ? <span className=\"ml-2 text-[11px] text-gold\" data-bag-ask-has>같은 물건 {has}개 들어 있음 · 합쳐짐</span> : null}</span>\n                <span className=\"text-[11px] text-paper/55\">{room ? `${bagSlotsUsed(c)}/${BAG_SLOTS}칸` : '칸 없음'}</span>\n              </button>\n            })}\n          </div>\n          <div className=\"mt-3 flex justify-end gap-2\">\n            <button type=\"button\" data-bag-ask-auto className=\"flat-btn-ghost !py-1 text-xs\" onClick={() => { const r = bagDo({ type: 'putSmart', items: bagAsk.items }); const after = bagAsk.after; setBagAsk(null); if (!r?.error) after?.() }}>알아서(같은 물건 든 가방부터)</button>\n            <button type=\"button\" className=\"flat-btn-ghost !py-1 text-xs\" onClick={() => setBagAsk(null)}>취소</button>\n          </div>\n        </div>\n      </div>, document.body\n    )}\n    </>\n  )\n}"]]})
// V.01-22 본관 지하 2층: 본편에서 길이 열린 뒤부터 층 단추가 보인다
SOURCE_PATCHES.push({"file": "ui/components/locations/Explore.jsx", "edits": [["{FLOORS.map((f) => (", "{FLOORS.filter((f) => !f.gate || globalThis.BiryeongStoryGate?.(f.gate)).map((f) => ("]]})
// V.01-23 보스전 가져갈 아이템: 가방 속 물건도 고르고, 모자란 만큼 가방에서 저절로 꺼낸다
SOURCE_PATCHES.push({"file": "ui/components/BringPicker.jsx", "edits": [["import { ownedPsychics } from '../../game/battle'", "import { ownedPsychics } from '../../game/battle'\nimport { bagsOf } from '../../game/bag' // V.01-23 가방 속 물건도 고른다"], ["  const list = ITEMS.filter((i) => i.battle && countOf(player, i.id) > 0)", "  // V.01-23 가방 속 물건도 센다 — 고른 만큼 소지품에 모자라면 [이대로 간다]를 누를 때 가방에서 저절로 꺼낸다\n  const inBags = (id) => bagsOf(player).reduce((a, c) => a + (Number(c?.[id]) || 0), 0)\n  const haveOf = (id) => countOf(player, id) + inBags(id)\n  const list = ITEMS.filter((i) => i.battle && haveOf(i.id) > 0)"], ["    const n = Math.max(0, Math.min(countOf(player, id), (s[id] || 0) + d))", "    const n = Math.max(0, Math.min(haveOf(id), (s[id] || 0) + d))"], ["(보유 {countOf(player, i.id)})</span>", "(보유 {countOf(player, i.id)}{inBags(i.id) > 0 ? ` · 가방 ${inBags(i.id)}` : ''})</span>"], ["(sel[i.id] || 0) >= countOf(player, i.id)}", "(sel[i.id] || 0) >= haveOf(i.id)}"], ["onClick={() => onConfirm(sel, psySel)}", "onClick={() => { const r = globalThis.BiryeongBagPull?.(sel); if (r?.error) { setSlotMsg({ text: r.error, error: true }); return } onConfirm(sel, psySel) }}"]]})
SOURCE_PATCHES.push({"file": "game/bossSlots.js", "edits": [["const countIn = (player, id) => Math.max(0, Math.floor(Number(player?.inventory?.[id]) || 0))", "const countIn = (player, id) => Math.max(0, Math.floor(Number(player?.inventory?.[id]) || 0)) + (player?.bags ?? []).reduce((a, c) => a + Math.max(0, Math.floor(Number(c?.[id]) || 0)), 0) // V.01-23 가방 속 물건도 센다"]]})
// V.01-24 패 놀이터 단체 게임(오목 · 윷놀이 · 루미큐브 · 요트 다이스): 일행을 알아보고 서버로 판을 주고받는다
SOURCE_PATCHES.push({"file": "ui/adapters/online.js", "edits": [["import { useSyncExternalStore } from 'react'", "import { useSyncExternalStore } from 'react'\nimport * as __BN from '@story/boardNet.js' // V.01-24 패 놀이터 단체 게임을 비령 서버에 잇는다"], ["  return useSyncExternalStore(subscribe, () => OFFLINE_STATE)", "  return useSyncExternalStore(__BN.subscribe, __BN.getState)"], ["export const closeOmok = noop", "export const closeOmok = __BN.closeOmok"], ["export const closeYut = noop", "export const closeYut = __BN.closeYut"], ["export const closeRummi = noop", "export const closeRummi = __BN.closeRummi"], ["export const closeYacht = noop", "export const closeYacht = __BN.closeYacht"], ["export const inviteOmok = notConnected()", "export const inviteOmok = __BN.inviteOmok"], ["export const respondOmok = notConnected()", "export const respondOmok = __BN.respondOmok"], ["export const moveOmok = notConnected()", "export const moveOmok = __BN.moveOmok"], ["export const resignOmok = notConnected()", "export const resignOmok = __BN.resignOmok"], ["export const inviteYut = notConnected()", "export const inviteYut = __BN.inviteYut"], ["export const respondYut = notConnected()", "export const respondYut = __BN.respondYut"], ["export const rollYutDice = notConnected()", "export const rollYutDice = __BN.rollYutDice"], ["export const applyYutThrow = notConnected()", "export const applyYutThrow = __BN.applyYutThrow"], ["export const chooseYutBranch = notConnected()", "export const chooseYutBranch = __BN.chooseYutBranch"], ["export const resignYut = notConnected()", "export const resignYut = __BN.resignYut"], ["export const inviteRummi = notConnected()", "export const inviteRummi = __BN.inviteRummi"], ["export const respondRummi = notConnected()", "export const respondRummi = __BN.respondRummi"], ["export const commitRummi = notConnected()", "export const commitRummi = __BN.commitRummi"], ["export const endRummiTurn = notConnected()", "export const endRummiTurn = __BN.endRummiTurn"], ["export const resignRummi = notConnected()", "export const resignRummi = __BN.resignRummi"], ["export const inviteYacht = notConnected()", "export const inviteYacht = __BN.inviteYacht"], ["export const respondYacht = notConnected()", "export const respondYacht = __BN.respondYacht"], ["export const rollYacht = notConnected()", "export const rollYacht = __BN.rollYacht"], ["export const scoreYacht = notConnected()", "export const scoreYacht = __BN.scoreYacht"], ["export const resignYacht = notConnected()", "export const resignYacht = __BN.resignYacht"]]})
// V.01-27 급식실 교내 신문: 관리자가 날짜별로 미리 써 둔 신문이 맨 위에 실리고, 학생 사연은 그 아래 달린다
SOURCE_PATCHES.push({"file": "ui/components/locations/Cafeteria.jsx", "edits": [["import { fetchNewspaper, submitStory } from '../../adapters/online'", "import { fetchNewspaper, submitStory } from '../../adapters/online'\nimport { PaperArticle, PaperEditor } from '@story/CafePaper.jsx' // V.01-27 관리자가 미리 써 둔 교내 신문"], ["setPaper(r.ok ? { stories: r.stories } : { stories: [], error: true })", "setPaper(r.ok ? { stories: r.stories, paper: r.paper } : { stories: [], error: true })"], ["result.ok ? result.stories.map(s => ({ ...s, date: d })) : []", "result.ok ? [...(result.paper && (result.paper.title || result.paper.body) ? [{ no: 0, title: `[신문] ${result.paper.title || '교내 신문'}`, text: result.paper.body, date: d }] : []), ...result.stories.map(s => ({ ...s, date: d, title: s.title || `사연 #${s.no}` }))] : []"], ["최근 일주일 신문 보기</button></div>", "최근 일주일 신문 보기</button></div>\n          <PaperEditor onSaved={load} />\n          <PaperArticle paper={paper.paper} />\n          {paper.paper && (paper.paper.title || paper.paper.body) && <p className=\"mt-3 text-xs font-bold text-paper/60\">이 신문에 달린 사연</p>}"], ["{paper.loading ? '신문을 가져오는 중…' : '아직 실린 이야기가 없다.'}", "{paper.loading ? '신문을 가져오는 중…' : '아직 달린 사연이 없다.'}"], ["투고하면 바로 오늘 자 신문에 실려요.", "투고하면 바로 오늘 자 신문 아래에 사연으로 달려요."]]})
// V.01-28 영능력 얻는 방법 점검: 솜구름 안개(지팡이 할인), 혼자 싸울 때 강공 · 피격 세기(원숭이 손 · 영력결계), 일행 전투에서 쓰러짐(생존본능)
SOURCE_PATCHES.push({"file": "game/battle.js", "edits": [["bryStatAdd(s, 'sc', mpCost, true)", "bryStatAdd(s, 'sc', Math.max(mpCost, amount), true) // V.01-28 지팡이로 깎인 값이 아니라 고른 만큼(솜구름 안개)"]]})
SOURCE_PATCHES.push({"file": "ui/components/locations/Battle.jsx", "edits": [["        let st = r.state\n", "        let st = r.state\n        // V.01-28 혼자 싸울 때도 적에게 다친 횟수 · 막지 않고 맞은 강공을 센다(원숭이 손 · 영력결계)\n        if ((r.state.php ?? 0) < (state.php ?? 0)) { const b = { ...(st.bryStat || {}) }; b.hit = (b.hit || 0) + 1; if (state0.queue?.[0] === 'smash' && !state.guard) b.smash = (b.smash || 0) + 1; st = { ...st, bryStat: b } }\n"]]})
SOURCE_PATCHES.push({"file": "ui/components/locations/MultiBattle.jsx", "edits": [["  const psyNoted = useRef(false)\n", "  const psyNoted = useRef(false)\n  // V.01-28 일행 전투에서 쓰러져도 생존본능을 얻는다\n  const downNoted = useRef(false)\n  useEffect(() => { if (!me || downNoted.current || !(me.pendingDeath || me.status === 'down')) return; downNoted.current = true; globalThis.__BRY_PSY_DOWN?.() }, [me?.pendingDeath, me?.status])\n"]]})
// V.01-28 도깨비불: 원래 3인용인 보스(본편 보스 포함)를 둘이서 이기면 얻는다
SOURCE_PATCHES.push({"file": "game/mbattle.js", "edits": [["    partySize: mb.enemy.partySize || 1, // V.01 3인용 보스를 2인으로(도깨비불)\n", "    partySize: mb.enemy.partySize || 1, // V.01 3인용 보스를 2인으로(도깨비불)\n    designParty: mb.enemy.designParty || mb.enemy.partySize || 1, psyBoss: !!(mb.enemy.boss || mb.enemy.psyBoss), // V.01-28 원래 몇 명용 · 본편 보스 포함\n"]]})
SOURCE_PATCHES.push({"file": "ui/components/locations/MultiBattle.jsx", "edits": [["boss: !!view.boss, partySize: view.partySize })\n  }, [view.over, me, view.members.length, view.boss, view.partySize])", "boss: !!(view.psyBoss ?? view.boss), partySize: view.designParty ?? view.partySize })\n  }, [view.over, me, view.members.length, view.boss, view.partySize, view.psyBoss, view.designParty])"]]})
// V.01-31 점복학 보너스: 보정(장비 · 기운)을 뺀 원래 스탯을 보고 1 올린다 — 보정으로 40이 넘어도 막히지 않게
SOURCE_PATCHES.push({"file": "ui/components/GameModal.jsx", "edits": [["                    disabled={stats[key] >= STAT_MAX}", "                    disabled={(player?.stats ?? stats)[key] >= STAT_MAX} // V.01-31 보정을 뺀 원래 스탯으로"], ["                      {stats[key] >= STAT_MAX ? '최대' : `${stats[key]} → ${stats[key] + 1}`}", "                      {(player?.stats ?? stats)[key] >= STAT_MAX ? '최대' : `${(player?.stats ?? stats)[key]} → ${(player?.stats ?? stats)[key] + 1}`}"]]})
// V.01-31 외발 뛰기: 늘어난 차례 칸이 화면에 남던 것(같은 key)
SOURCE_PATCHES.push({"file": "ui/components/locations/MultiBattle.jsx", "edits": [["            {(view.order?.length ? view.order.map(id => view.members.find(m => m.id === id)).filter(Boolean) : orderedMates).filter((m) => m.status === 'alive').map((m, i, arr) => <span key={m.id} className=\"contents\"><b className={m.id === view.turn ? 'rounded bg-gold px-1.5 py-0.5 text-ink' : 'rounded bg-edge/10 px-1.5 py-0.5'}>{m.name}</b><span className=\"text-gold/60\">›</span></span>)}", "            {/* V.01-31 외발 뛰기처럼 한 사람이 순서에 여러 번 들어가도 칸이 따로 그려지고, 쓴 차례는 흐려진다(같은 key 로 남아 있던 문제) */}\n            {(view.order?.length ? view.order.map((id, k) => ({ m: view.members.find(x => x.id === id), k })) : orderedMates.map((m, k) => ({ m, k: -1 - k }))).filter(({ m }) => m && m.status === 'alive').map(({ m, k }) => { const cur = view.order?.length && Number.isFinite(view.turnIdx) ? k === view.turnIdx && view.phase === 'input' : m.id === view.turn; const past = Number.isFinite(view.turnIdx) && k >= 0 && k < view.turnIdx; return <span key={`${m.id}:${k}`} className=\"contents\"><b className={cur ? 'rounded bg-gold px-1.5 py-0.5 text-ink' : `rounded bg-edge/10 px-1.5 py-0.5${past ? ' opacity-40' : ''}`}>{m.name}</b><span className=\"text-gold/60\">›</span></span> })}"]]})
SOURCE_PATCHES.push({"file": "game/mbattle.js", "edits": [["    order: mb.order,\n", "    order: mb.order,\n    turnIdx: mb.turnIdx, // V.01-31 행동 순서 표시(외발 뛰기로 늘어난 차례)\n"]]})
// V.01-31 빼앗은 공격 영능력에도 무구 효과(악기 · 단도 · 둔기 · 치명) · 마이쭈(공격 2배)가 붙게 — 엔진 도우미를 넘긴다
SOURCE_PATCHES.push({"file": "game/battle.js", "edits": [["\nfunction fxBase(base, stats, ehp, enemyHp, aura, rng) {", "\nexport function fxBase(base, stats, ehp, enemyHp, aura, rng) {"], ["\nfunction fxCrit(dmg, stats, rng) {", "\nexport function fxCrit(dmg, stats, rng) {"], ["{ PSYCHICS, mpCostOf, maxHp, attackRoll, atkMult, STAT6, INTENTS, rollIntent, CHARMS })", "{ PSYCHICS, mpCostOf, maxHp, attackRoll, atkMult, STAT6, INTENTS, rollIntent, CHARMS, fxBase, fxCrit, auraSelfOf })"]]})
// V.01-31 윷놀이 빽도: 0에서 빽도는 완주, 지름길 · 중앙의 말도 빽도
SOURCE_PATCHES.push({"file": "game/yut.js", "edits": [["  if (n === START) return 1 // 대기 중인 말의 첫 발은 0(완주점)이 아닌 1번 칸\n", "  if (n === START) return 1 // 대기 중인 말의 첫 발은 0(완주점)이 아닌 1번 칸\n  if (n === 0) return DONE // V.01-31 빽도로 0(참먹이)에 선 말은 다음 걸음에 완주\n"], ["function walkBack(pos) {\n  let p\n  if (pos === START) p = null\n  else if (pos === 0) p = START\n  else if (pos >= 1 && pos <= 19) p = pos - 1\n  else p = null // 지름길·중앙 위의 말은 빽도를 쓸 수 없다(단순화)\n", "// V.01-31 지름길 · 중앙 위의 한 칸 뒤(중앙 22는 5번 지름길 쪽 21로)\nconst BACK = { 20: 5, 21: 20, 22: 21, 23: 22, 24: 23, 25: 10, 26: 25, 27: 22, 28: 27 }\nfunction walkBack(pos) {\n  let p\n  if (pos === START) p = null\n  else if (pos === 0) return { done: true, finished: true } // V.01-31 0(참먹이)에서 빽도는 완주(예전엔 대기 자리로 돌아가 대기 중인 상대 말을 '잡았다')\n  else if (pos >= 1 && pos <= 19) p = pos - 1\n  else p = BACK[pos] ?? null // V.01-31 지름길 · 중앙 위의 말도 빽도를 쓴다(업힌 말 포함)\n"]]})
// V.01-31 영능력 · 아이템이 많아져서: 전투 화면(혼자 · 일행)과 보스 가져가기 고르기에 찾기 칸
SOURCE_PATCHES.push({"file": "ui/components/locations/Battle.jsx", "edits": [["import PsychicDetails from '../PsychicDetails'\n", "import PsychicDetails from '../PsychicDetails'\nimport { useFind, matchQ } from '@story/PsySearch.jsx' // V.01-31 영능력 찾기\n"], ["  const list = roster ?? ENEMIES\n", "  const list = roster ?? ENEMIES\n  const [__psyQ, __psyFindBox] = useFind(ownedPsychics(psychics || []).length, '영능력 이름이나 효과로 찾기') // V.01-31\n"], ["          <p className=\"font-serif text-base text-gold\">영능력</p>\n          {b.psySeal > 0 &&", "          <p className=\"font-serif text-base text-gold\">영능력</p>\n          {__psyFindBox}\n          {b.psySeal > 0 &&"], ["{mine.map((s) => (", "{mine.filter((s) => matchQ(s, __psyQ)).map((s) => ("]]})
SOURCE_PATCHES.push({"file": "ui/components/locations/MultiBattle.jsx", "edits": [["import { useEffect, useRef, useState } from 'react'\n", "import { useEffect, useRef, useState } from 'react'\nimport { useFind, matchQ } from '@story/PsySearch.jsx' // V.01-31 영능력 찾기\n"], ["  const [fleeAsk, setFleeAsk] = useState(false) // v-B.17 [전투 이탈] 확인\n", "  const [fleeAsk, setFleeAsk] = useState(false) // v-B.17 [전투 이탈] 확인\n  const [__psyQ, __psyFindBox] = useFind((psychics || []).length, '영능력 이름이나 효과로 찾기') // V.01-31\n"], ["          <p className=\"font-serif text-base text-gold\">영능력</p>\n          {(() => {\n            // 보스 전투에서는", "          <p className=\"font-serif text-base text-gold\">영능력</p>\n          {__psyFindBox}\n          {(() => {\n            // 보스 전투에서는"], ["{mine.map((s) => (", "{mine.filter((s) => matchQ(s, __psyQ)).map((s) => ("]]})
SOURCE_PATCHES.push({"file": "ui/components/BringPicker.jsx", "edits": [["import { useState } from 'react'\n", "import { useState } from 'react'\nimport { useFind, matchQ } from '@story/PsySearch.jsx' // V.01-31 찾기\n"], ["  const [psySel, setPsySel] = useState([])\n", "  const [psySel, setPsySel] = useState([])\n  const [__itemQ, __itemFindBox] = useFind(list.length, '아이템 이름이나 효과로 찾기') // V.01-31\n  const [__psyQ, __psyFindBox] = useFind(psyList.length, '영능력 이름이나 효과로 찾기')\n"], ["        {list.length === 0 ? (", "        {__itemFindBox}\n        {list.length === 0 ? ("], ["            {list.map((i) => (", "            {list.filter((i) => matchQ(i, __itemQ)).map((i) => ("], ["        {psyList.length === 0 ? (", "        {__psyFindBox}\n        {psyList.length === 0 ? ("], ["            {psyList.map((p) => {", "            {psyList.filter((p) => matchQ(p, __psyQ)).map((p) => {"]]})
// V.01-31 아는 제작법대로 만들기: 즐겨찾기(★ 먼저) · 찾기 칸
SOURCE_PATCHES.push({"file": "ui/components/CraftBench.jsx", "edits": [["import { useState } from 'react'\n", "import { useState } from 'react'\nimport { useFind, matchQ, useRecipeFav } from '@story/PsySearch.jsx' // V.01-31 제작법 찾기 · 즐겨찾기\n"], ["  const list = knownMakeable(player, place)\n  const [pick, setPick] = useState(null)\n", "  const list0 = knownMakeable(player, place)\n  const [fav, toggleFav] = useRecipeFav(player)\n  const [findQ, findBox] = useFind(list0.length, `${place === 'kitchen' ? '요리' : '제작'} 이름이나 재료로 찾기`)\n  const list = list0.filter((x) => { const it = itemOf(x.result); return matchQ({ name: it?.name, effectText: it?.effectText, tags: x.inputs.map(([id]) => itemOf(id)?.name) }, findQ) })\n    .sort((a, b) => (fav.has(b.id) ? 1 : 0) - (fav.has(a.id) ? 1 : 0))\n  const [pick, setPick] = useState(null)\n"], ["        {list.length === 0 ? (\n          <p className=\"mt-4 text-sm text-paper/70\" data-known-empty>", "        {findBox}\n        {list.length === 0 ? (\n          <p className=\"mt-4 text-sm text-paper/70\" data-known-empty>"], ["                <li key={x.id}>\n                  <button type=\"button\" data-known-pick={x.id}", "                <li key={x.id} className=\"flex items-center gap-1\">\n                  <button type=\"button\" aria-label={fav.has(x.id) ? '즐겨찾기 빼기' : '즐겨찾기'} aria-pressed={fav.has(x.id)} data-recipe-fav={x.id} onClick={() => toggleFav(x.id)} className={`shrink-0 px-1 text-base leading-none ${fav.has(x.id) ? 'text-gold' : 'text-paper/30 hover:text-gold/70'}`}>{fav.has(x.id) ? '★' : '☆'}</button>\n                  <button type=\"button\" data-known-pick={x.id}"]]})
// V.01-32 [가방에 넣기] 가방 고르기 창: 가방이 많으면 화면 밖으로 넘쳐 스크롤이 안 되던 것
SOURCE_PATCHES.push({"file": "ui/components/InventoryModal.jsx", "edits": [["        <div className=\"w-full max-w-sm rounded-2xl border border-edge/30 bg-ink p-4 text-sm text-paper shadow-xl\" onClick={(e) => e.stopPropagation()}>\n          <h3 className=\"font-serif text-base text-gold\">어느 가방에 넣을까요?</h3>", "        <div className=\"flex max-h-[85vh] w-full max-w-sm flex-col rounded-2xl border border-edge/30 bg-ink p-4 text-sm text-paper shadow-xl\" onClick={(e) => e.stopPropagation()}>\n          <h3 className=\"font-serif text-base text-gold\">어느 가방에 넣을까요?</h3>"], ["          <div className=\"mt-3 flex flex-col gap-2\">\n            {Array.from({ length: bags }, (_, i) => {\n              const c = bagContents(player, i), has", "          <div className=\"mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain pr-1\" data-bag-ask-list>{/* V.01-32 가방이 많으면 목록만 스크롤 */}\n            {Array.from({ length: bags }, (_, i) => {\n              const c = bagContents(player, i), has"]]})
// V.01-32 텃밭 [한 번에 심기]
SOURCE_PATCHES.push({"file": "ui/components/locations/Garden.jsx", "edits": [["      <div className=\"mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5\" data-greenhouse-plots>", "      {/* V.01-32 한 번에 심기 */}\n      <div className=\"mt-3 flex flex-wrap items-center gap-2\">\n        <button type=\"button\" data-plant-all disabled={countOf(player, seedId) < 1 || plots.every(Boolean)} onClick={() => action('plantAll', { seedId })} className=\"flat-btn !py-1 text-xs disabled:opacity-40\">한 번에 심기</button>\n        <span className=\"text-[11px] text-paper/55\">고른 씨앗을 빈 밭 {plots.filter((x) => !x).length}곳에 가진 만큼 심는다.</span>\n      </div>\n      <div className=\"mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5\" data-greenhouse-plots>"]]})
// V.01-33 텃밭 [한 번에 수확]
SOURCE_PATCHES.push({"file": "ui/components/locations/Garden.jsx", "edits": [["        <span className=\"text-[11px] text-paper/55\">고른 씨앗을 빈 밭 {plots.filter((x) => !x).length}곳에 가진 만큼 심는다.</span>\n", "        <span className=\"text-[11px] text-paper/55\">고른 씨앗을 빈 밭 {plots.filter((x) => !x).length}곳에 가진 만큼 심는다.</span>\n        <button type=\"button\" data-harvest-all disabled={!plots.some((x) => x && harvestReady(x, now))} onClick={() => action('harvestAll', {})} className=\"flat-btn !py-1 text-xs disabled:opacity-40\">한 번에 수확 ({plots.filter((x) => x && harvestReady(x, now)).length})</button>\n"]]})
// V.01-33 텃밭 10칸
SOURCE_PATCHES.push({"file": "game/garden.js", "edits": [["export const GARDEN_SLOTS = 5\n", "export const GARDEN_SLOTS = 10 // V.01-33 5칸 → 10칸\n"]]})
SOURCE_PATCHES.push({"file": "ui/components/locations/Garden.jsx", "edits": [["      <p className=\"mt-2 text-sm text-paper/70\">5칸 중 <b className=\"text-gold\">{filled}</b>칸에서", "      <p className=\"mt-2 text-sm text-paper/70\">{plots.length}칸 중 <b className=\"text-gold\">{filled}</b>칸에서"]]})
// V.01-34 제작대: 가방 속 재료도 보이고, 누르면 꺼낸다
SOURCE_PATCHES.push({"file": "ui/components/CraftBench.jsx", "edits": [["          })}\n        </div>\n      )}\n    </div>\n  )\n}\n\n/**\n * v-B.18", "          })}\n        </div>\n      )}\n      {/* V.01-34 가방 속 재료도 여기서 본다 — 누르면 그 물건을 가방에서 모두 꺼내 소지품으로 */}\n      {(() => {\n        const inBag = {}\n        for (const c of (player.bags ?? []).slice(0, Math.max(0, Math.floor(Number(player.inventory?.bag) || 0)))) for (const [id, n] of Object.entries(c && typeof c === 'object' ? c : {})) if (n > 0 && itemOf(id)) inBag[id] = (inBag[id] || 0) + n\n        const ids = Object.keys(inBag)\n        if (!ids.length) return null\n        return <>\n          <p className=\"mt-4 text-[10px] tracking-[0.25em] text-paper/50\">가방 속 <span className=\"tracking-normal text-paper/40\">— 누르면 소지품으로 꺼낸다</span></p>\n          <div className=\"mt-2 grid grid-cols-5 gap-2 sm:grid-cols-6\" role=\"list\" aria-label=\"가방 속 물건\" data-bench-bag>\n            {ids.map((id) => { const it = itemOf(id); return (\n              <button key={id} type=\"button\" role=\"listitem\" data-bench-bag-item={id} title={`${it.name} ${inBag[id]}개 — 누르면 가방에서 꺼낸다`}\n                onClick={() => { const r = globalThis.BiryeongBagPull?.({ [id]: (player.inventory?.[id] || 0) + inBag[id] }, '제작하려고'); if (r?.error) setMsg({ error: true, text: r.error }) }}\n                className=\"relative flex aspect-square flex-col items-center justify-center rounded-xl border border-dashed border-edge/25 bg-edge/[0.03] hover:border-gold/50\">\n                <ItemIcon item={it} size={28} />\n                <span className=\"mt-0.5 max-w-full truncate px-1 text-[10px] text-paper/60\">{it.name}</span>\n                <span className=\"absolute top-1 right-1.5 text-[10px] text-paper/55\">{inBag[id]}</span>\n              </button>) })}\n          </div>\n        </>\n      })()}\n    </div>\n  )\n}\n\n/**\n * v-B.18"]]})
// V.01-35 가방 속에서 바로 쓰기
SOURCE_PATCHES.push({"file": "ui/components/InventoryModal.jsx", "edits": [["                  <button type=\"button\" className=\"flat-btn !py-1 text-xs\" onClick={() => { const r = bagDo({ type: 'take', bag: i, id: bagPick.id, n: Math.min(bagPick.n, contents[bagPick.id]) }); if (!r?.error) setBagPick(null) }}>꺼내기</button>", "                  <button type=\"button\" className=\"flat-btn !py-1 text-xs\" onClick={() => { const r = bagDo({ type: 'take', bag: i, id: bagPick.id, n: Math.min(bagPick.n, contents[bagPick.id]) }); if (!r?.error) setBagPick(null) }}>꺼내기</button>\n                  {/* V.01-35 가방 속에서 바로 쓰기: 하나를 꺼내 곧바로 쓴다 */}\n                  {onUse && !isMaterial(itemOf(bagPick.id)) && canUseItem(itemOf(bagPick.id), { inBattle: false, countNow: 1 })?.ok && <button type=\"button\" data-bag-use={bagPick.id} className=\"flat-btn !py-1 text-xs\" onClick={() => { const id = bagPick.id, left = contents[id] - 1; const r = bagDo({ type: 'take', bag: i, id, n: 1 }); if (r?.error) return; onUse(id); if (left <= 0) setBagPick(null) }}>바로 쓰기</button>}"], ["<p className=\"mt-3 text-[10px] text-paper/45\">가방 속 물건은 바로 쓸 수 없다. 꺼낸 뒤에 쓴다. 물건이 든 가방은 버리거나 팔 수 없다.</p>", "<p className=\"mt-3 text-[10px] text-paper/45\">가방 속 물건을 누르고 [바로 쓰기]를 누르면 하나를 꺼내 곧바로 쓴다. 물건이 든 가방은 버리거나 팔 수 없다.</p>"]]})
// V.01-38 화투패(특수 강화) 설명대로: 홍싸리 돌발 공격 유지 · 오동 주는 피해도 -10% · 오동/국화 상태 이상 피해에도 · 공산 앞으로 5턴 · 매화 전투 의지력 따로 150
SOURCE_PATCHES.push({ file: 'game/battle.js', edits: [
  ["if (act === 'attack' && stats.special === 'red-wisteria') return", "if (act === 'attack' && stats.special === 'red-wisteria' && !ctx.forced) return"],
  ["export const atkMult = (stats) => (stats.special === 'maple' ? 1.1 : 1)", "export const atkMult = (stats) => (stats.special === 'maple' ? 1.1 : stats.special === 'paulownia' ? 0.9 : 1)"],
  ["for (let i = 1; i < Math.min(s.queue.length, 6); i++)", "while (s.queue.length < 6) s.queue.push(rollIntent(s.queue[s.queue.length - 1], rng, s.party, !!s.enemy.boss))\n        for (let i = 1; i < 6; i++)"],
  ["d > 0) d -= Math.floor(d * Math.min(1, ctx.reduction))\n", "d > 0) d -= Math.floor(d * Math.min(1, ctx.reduction))\n    if (stats.special === 'paulownia' && d > 0) d = Math.max(0, d - Math.ceil(d * 0.1))\n    if (s.php - d <= 0 && stats.special === 'chrysanthemum' && !s.specialSaved) { s.specialSaved = true; ev.push({ kind: 'warn', text: `국화의 효과! 전투당 최초로 전투불능이 될 피해(${text})를 무효화했다.` }); return }\n"],
] })
SOURCE_PATCHES.push({ file: 'ui/components/locations/Battle.jsx', edits: [
  ["  mpRef.current = mp // 의지력은 항상 바깥(게임)의 값을 따른다. 아이템으로 바뀔 수 있다.", "  if (!(stats.special === 'plum' && fightingRef.current)) mpRef.current = mp // 의지력은 항상 바깥(게임)의 값을 따른다. 아이템으로 바뀔 수 있다. (V.01-38 매화: 전투 중엔 따로 센 150)"],
  ["      mpRef.current = Math.max(0, mpRef.current + delta)\n      onMp?.(delta)\n    },\n    [onMp],", "      mpRef.current = Math.max(0, mpRef.current + delta)\n      if (!(stats.special === 'plum' && fightingRef.current)) onMp?.(delta)\n    },\n    [onMp, stats],"],
] })
// V.01-39 벚꽃(일행 전투): 일행이 움직일 때마다가 아니라 한 라운드에 한 번만 회복
SOURCE_PATCHES.push({ file: 'game/mbattle.js', edits: [
  ["  if (cherryBearer) {\n    const heal = Math.max(0, Math.floor(cherryBearer.stats.comprehension / 3))\n    if (heal) for (const ally of aliveOf(mb)) if (ally.php < ally.phpMax * 0.3 && !((ally.ps?.healBlock || 0) > 0)) ally.php = Math.min(ally.phpMax, ally.php + heal)\n  }",
   "  if (cherryBearer && mb.cherryRound !== mb.round) {\n    const heal = Math.max(0, Math.floor(cherryBearer.stats.comprehension / 3))\n    const healed = []\n    if (heal) for (const ally of aliveOf(mb)) if (ally.php < ally.phpMax * 0.3 && !((ally.ps?.healBlock || 0) > 0)) { const before = ally.php; ally.php = Math.min(ally.phpMax, ally.php + heal); if (ally.php > before) healed.push(`${ally.name} +${ally.php - before}`) }\n    if (healed.length) { mb.cherryRound = mb.round; evs.push(...addLog(mb, [{ kind: 'warn', text: `[${cherryBearer.name}] 벚꽃의 효과! 체력 회복 — ${healed.join(' · ')}` }], cherryBearer.id)) }\n  }"],
] })

// V.01-40 추가전투 天外天(11단계): 모든 스탯 70 기준 보스 다섯 · 새 영능력 칸(mountain · charmDrop · bet · karma · storm · parity)
SOURCE_PATCHES.push({ file: "game/bestiary.js", edits: [["  },\n]\n", "  },\n  // ───────── 天外天 · 모든 스탯 70 (V.01-40) ─────────\n  // 十단계 너머의 하드 콘텐츠. 보스 다섯뿐이다. 모두 새로 고안한 영능력(산 빚기 · 내기 · 업경대 · 천둥 셈 · 음양 뒤집기)을 쓴다.\n  {\n    id: 'mago', name: '마고할미', tier: 11, rec: '70', role: '보스',\n    partySize: 3, boss: true, tags: ['다인 전투', '보스', '天外天'],\n    blurb: '치마폭에 흙을 날라 산을 빚고, 오줌 줄기로 강을 냈다는 거인 할미. 하늘 바깥에서 아직도 무언가를 빚고 있다.',\n    hp: 2320, atk: 40, act: 72, spirit: 35,\n    special: { label: '산 빚기', note: '흙을 퍼 올려 제 몸에 산을 네 겹 두른다. 산이 남아 있는 동안 어떤 공격이든 한 번마다 한 겹이 무너지며 피해가 1로 줄어든다.', effect: { mountain: 4 } },\n    special2: { label: '치마 털기', note: '치마폭을 털어 흙비를 뿌린다. 일행 전원이 맞고, 간파해 둔 앞날이 묻히며, 부적이 한 장씩 흙에 묻힌다.', effect: { target: 'all', dmg: { add: 'atk/2' }, blockable: true, wipeIntel: true, charmDrop: 1 } },\n    grows: { trigger: 'scan', atkPerStage: 3, max: 5, label: '흙더미', hint: '앞날을 엿볼수록 흙이 쌓인다', msg: '{who}이(가) 앞을 엿보자 {boss}의 치마폭에 흙이 쌓인다.' },\n    rage: { stage1: '마고할미가 허리를 편다! (3라운드마다 반드시 영능력을 쓴다)', stage2: '마고할미가 산을 통째로 던진다! (약공이 모두 단체 공격으로 바뀐다)' },\n    regen: { pct: 0.015, from: 1, text: '마고할미가 흙을 다져 몸을 메운다.' },\n    gimmicks: ['간파할 때마다 흙더미가 쌓여 공격력 +3 (최대 5단계).', '산 빚기: 산이 남은 동안 공격 한 번마다 한 겹이 무너지고 피해가 1이 된다 — 약한 공격 · 여러 번 치는 공격으로 먼저 무너뜨릴 것.', '체력 50% 미만: 3라운드마다 반드시 영능력을 쓰고, 라운드가 끝날 때마다 체력 1.5%를 회복한다.', '체력 25% 미만: 약공이 모두 단체 공격으로 바뀐다.'],\n  },\n  {\n    id: 'byeolwang', name: '대별왕 · 소별왕', tier: 11, rec: '70', role: '보스',\n    partySize: 3, boss: true, tags: ['다인 전투', '보스', '天外天'],\n    blurb: '이승과 저승을 두고 꽃 피우기 내기를 했던 쌍둥이 왕. 속임수로 이긴 쪽과 진 쪽이, 이제는 둘이 한 몸이 되어 다시 내기를 건다.',\n    hp: 3400, atk: 38, act: 70, spirit: 36,\n    special: { label: '꽃 피우기 내기', note: '내기를 건다. 세 차례 안에 최대 체력의 6%만큼 때리면 왕이 판돈을 토해 내 그만큼 더 다친다. 못 때리면 왕이 꽃을 피워 체력 8%를 되찾는다.', effect: { bet: { turns: 3, pct: 0.06, heal: 0.08 } } },\n    special2: { label: '해와 달 쏘기', note: '두 개씩 떠 있던 해와 달을 쏘아 떨어뜨린다. 일행 전원이 두 번 맞고, 눈이 부셔 한동안 안목이 절반이 된다.', effect: { target: 'all', dmg: { hits: 2, add: 'atk/3' }, blockable: true, blind: 2 } },\n    grows: { trigger: 'charm', atkPerStage: 3, max: 5, label: '판돈', hint: '부적을 쓸수록 판돈이 오른다', msg: '{who}이(가) 부적을 걸자 {boss}이(가) 판돈을 올린다.' },\n    rage: { stage1: '두 왕이 동시에 웃는다! (3라운드마다 반드시 영능력을 쓴다)', stage2: '두 왕이 서로의 몫까지 쏜다! (약공이 모두 단체 공격으로 바뀐다)' },\n    regen: { pct: 0.015, from: 1, text: '두 왕이 서로의 상처를 꽃으로 덮는다.' },\n    gimmicks: ['부적을 쓸 때마다 판돈이 올라 공격력 +3 (최대 5단계).', '꽃 피우기 내기: 세 차례 안에 최대 체력의 6%를 때리면 이기고(왕이 그만큼 더 다친다), 못 때리면 왕이 체력 8%를 되찾는다 — 내기가 걸리면 몰아칠 것.', '체력 50% 미만: 3라운드마다 반드시 영능력을 쓰고, 라운드가 끝날 때마다 체력 1.5%를 회복한다.', '체력 25% 미만: 약공이 모두 단체 공격으로 바뀐다.'],\n  },\n  {\n    id: 'siwang', name: '시왕(十王)', tier: 11, rec: '70', role: '보스',\n    partySize: 3, boss: true, tags: ['다인 전투', '보스', '天外天'],\n    blurb: '죽은 이를 열 번 심판한다는 저승의 열 왕. 하늘 바깥까지 쫓아와 산 자의 업을 미리 셈한다.',\n    hp: 2400, atk: 37, act: 74, spirit: 34,\n    special: { label: '업경대', note: '업경대에 지은 업을 비춘다. 지난 업경대 이후 일행이 왕에게 준 피해의 30%를 한 사람이 막을 수 없는 피해로 돌려받는다(공격력의 5배까지). 그 뒤 업은 다시 센다.', effect: { karma: { pct: 0.3, cap: 5 } } },\n    special2: { label: '십전 심판', note: '열 왕이 차례로 판결을 내린다. 일행 전원이 맞고, 두 라운드 동안 영능력 · 효험을 쓸 수 없다.', effect: { target: 'all', dmg: { add: 'atk/2' }, blockable: true, seal: 2 } },\n    grows: { trigger: 'psychic', atkPerStage: 3, max: 5, label: '죄목', hint: '영능력을 쓸수록 죄목이 늘어난다', msg: '{who}의 영능력이 {boss}의 장부에 죄목으로 적힌다.' },\n    rage: { stage1: '시왕이 장부를 펼친다! (3라운드마다 반드시 영능력을 쓴다)', stage2: '시왕이 판결을 서두른다! (약공이 모두 단체 공격으로 바뀐다)' },\n    regen: { pct: 0.015, from: 1, text: '시왕이 장부를 넘겨 상처를 지운다.' },\n    gimmicks: ['영능력을 쓸 때마다 죄목이 늘어 공격력 +3 (최대 5단계).', '업경대: 지난번 이후 일행이 준 피해의 30%를 한 사람에게 돌려준다 — 업이 많이 쌓였으면 체력이 넉넉한 사람이 받아 낼 것.', '체력 50% 미만: 3라운드마다 반드시 영능력을 쓰고, 라운드가 끝날 때마다 체력 1.5%를 회복한다.', '체력 25% 미만: 약공이 모두 단체 공격으로 바뀐다.'],\n  },\n  {\n    id: 'noegong', name: '뇌공(雷公)', tier: 11, rec: '70', role: '보스',\n    partySize: 3, boss: true, tags: ['다인 전투', '보스', '天外天'],\n    blurb: '북을 둘러메고 하늘을 치는 천둥의 장수. 쇠붙이를 든 자를 먼저 찾는다.',\n    hp: 2380, atk: 43, act: 76, spirit: 35,\n    special: { label: '천둥 셈', note: '먹구름을 한 사람 위에 건다. 세 턴 동안 일반 공격을 할 때마다 무구에 벼락이 떨어져 1d(공격력)의 피해를 입는다. 부적 · 영능력 · 막기는 괜찮다.', effect: { storm: 3, dmg: { add: 'atk/3' } } },\n    special2: { label: '벼락 비', note: '하늘 북을 두드려 벼락을 쏟는다. 일행 전원이 두 배로 맞고, 두 턴 동안 30% 확률로 몸이 저려 말을 듣지 않는다.', effect: { target: 'all', dmg: { mult: 2 }, blockable: true, paralyze: { turns: 2, chance: 30 } } },\n    grows: { trigger: 'attack', atkPerStage: 2, max: 6, label: '먹구름', hint: '쇠붙이를 휘두를수록 구름이 몰린다', msg: '{who}의 무구에 {boss}의 먹구름이 몰려든다.' },\n    rage: { stage1: '뇌공이 북을 두 개 꺼낸다! (3라운드마다 반드시 영능력을 쓴다)', stage2: '하늘이 찢어진다! (약공이 모두 단체 공격으로 바뀐다)' },\n    regen: { pct: 0.015, from: 1, text: '뇌공이 번개로 몸을 다시 꿰맨다.' },\n    gimmicks: ['일반 공격을 할 때마다 먹구름이 몰려 공격력 +2 (최대 6단계).', '천둥 셈: 걸린 사람이 일반 공격을 하면 벼락을 맞는다 — 그동안은 부적 · 영능력 · 막기로 버틸 것.', '체력 50% 미만: 3라운드마다 반드시 영능력을 쓰고, 라운드가 끝날 때마다 체력 1.5%를 회복한다.', '체력 25% 미만: 약공이 모두 단체 공격으로 바뀐다.'],\n  },\n  {\n    id: 'honwon', name: '혼원(混元)', tier: 11, rec: '70', role: '보스',\n    partySize: 3, boss: true, tags: ['다인 전투', '보스', '天外天'],\n    blurb: '하늘 바깥의 하늘, 그 끝에서 기다리는 것. 음과 양이 갈라지기 전의 한 덩어리로, 모든 것을 다시 하나로 섞으려 한다.',\n    hp: 2650, atk: 40, act: 78, spirit: 38,\n    special: { label: '음양 뒤집기', note: '음과 양을 뒤집는다. 세 차례 동안 혼원은 홀수 피해(양)만 받고, 짝수 피해(음)는 모두 제 체력으로 삼킨다.', effect: { parity: 3 } },\n    special2: { label: '태초의 숨', note: '태초의 숨을 내쉰다. 일행 전원이 맞고, 최대 체력이 10% 깎이며, 간파해 둔 앞날이 흩어진다.', effect: { target: 'all', dmg: { add: 'atk/2' }, blockable: true, maxHpCut: 0.1, wipeIntel: true } },\n    grows: { trigger: ['charm', 'psychic'], atkPerStage: 2, max: 6, label: '혼돈', hint: '기운을 쓸수록 하나로 섞여 든다', msg: '{who}이(가) 쓴 기운이 {boss}에게 섞여 든다.' },\n    rage: { stage1: '혼원이 갈라진다! (3라운드마다 반드시 영능력을 쓴다)', stage2: '혼원이 모든 것을 다시 섞는다! (약공이 모두 단체 공격으로 바뀐다)' },\n    regen: { pct: 0.02, from: 1, text: '혼원이 흩어진 것을 다시 하나로 모은다.' },\n    gimmicks: ['부적이나 영능력을 쓸 때마다 공격력 +2 (최대 6단계).', '음양 뒤집기: 세 차례 동안 짝수 피해는 회복이 된다 — 그동안은 막기 · 간파로 버티거나 운에 맡길 것.', '체력 50% 미만: 3라운드마다 반드시 영능력을 쓰고, 라운드가 끝날 때마다 체력 2%를 회복한다.', '체력 25% 미만: 약공이 모두 단체 공격으로 바뀐다.'],\n  },\n]\n\n"]] })
SOURCE_PATCHES.push({ file: "game/battle.js", edits: [["      if (eff.charmEat) {", "      if (eff.mountain && first) { s.es.mountain = (s.es.mountain || 0) + eff.mountain; parts.push(`산 ${s.es.mountain}겹`); warn(`${enemy.name}이(가) 흙을 퍼 올려 산을 두른다! (산 ${s.es.mountain}겹 — 공격 한 번마다 한 겹이 무너지며 피해가 1로 줄어든다)`) }\n      if (eff.charmDrop) { const n = Math.min(s.charms || 0, eff.charmDrop); if (n > 0) { s.charms -= n; parts.push(`부적 ${n}장 묻힘`); warn(`부적 ${n}장이 흙에 묻혔다! (남은 부적 ${s.charms}장)`) } }\n      if (eff.bet && first) { s.es.bet = { left: eff.bet.turns, need: Math.max(1, Math.ceil(enemy.hp * eff.bet.pct)), dealt: 0, heal: eff.bet.heal }; parts.push(`내기 ${eff.bet.turns}차례`); warn(`${enemy.name}이(가) 내기를 건다! ${eff.bet.turns}차례 안에 ${s.es.bet.need} 피해를 주면 이기고, 못 주면 ${enemy.name}이(가) 체력을 되찾는다.`) }\n      if (eff.karma) { if (first) { s.es.karmaNow = s.es.karma || 0; s.es.karma = 0 } const d = Math.min(Math.ceil((s.es.karmaNow || 0) * eff.karma.pct), enemy.atk * eff.karma.cap); if (d > 0) { total += hitOnce(d, unb, `${label} — 업보`); parts.push(`업보 ${d} (막기 불가)`) } else { parts.push('비칠 업이 없었다'); warn('업경대에 비칠 업이 없다.') } }\n      if (eff.storm) { s.ps.storm = Math.max(s.ps.storm || 0, eff.storm); s.ps.stormDie = enemy.atk; parts.push(`천둥 셈 ${eff.storm}${s.party ? '라운드' : '턴'}`); warn(`머리 위에 먹구름이 걸렸다! ${eff.storm}${s.party ? '라운드' : '턴'} 동안 일반 공격을 하면 무구에 벼락이 떨어진다.`) }\n      if (eff.parity && first) { s.es.parity = eff.parity; parts.push(`음양 뒤집기 ${eff.parity}차례`); warn(`음과 양이 뒤집혔다! ${eff.parity}차례 동안 짝수 피해는 ${enemy.name}의 체력이 된다.`) }\n      if (eff.charmEat) {"], ["  if (dealt > 0 && es.shield > 0) {", "  if (dealt > 0 && es.parity > 0 && dealt % 2 === 0) { const d = dealt; restore(d); const before = s.ehp; s.ehp = Math.min(s.enemy?.hp ?? (s.ehp + d), s.ehp + d); ev.push({ kind: 'warn', text: `음의 기운! 짝수 피해 ${d}이(가) ${s.enemy?.name ?? '상대'}에게 스며들어 체력 +${s.ehp - before}.` }) }\n  if (dealt > 0 && es.mountain > 0) { restore(dealt - 1); es.mountain -= 1; ev.push({ kind: 'warn', text: es.mountain > 0 ? `산이 한 겹 무너지며 피해를 받아 냈다! 1 피해만 들어갔다. (남은 산 ${es.mountain}겹)` : '마지막 산이 무너졌다! 이번엔 1 피해만 들어갔다.' }); if (!es.mountain) delete es.mountain }\n  if (act === 'attack' && ps.storm > 0) selfHurt(s, die(ps.stormDie || 10, rng), ev, (d) => `무구에 벼락이 떨어졌다! 체력 ${d} 감소.`)\n  if (dealt > 0 && es.shield > 0) {"], ["    es.takenNow = (es.takenNow || 0) + dealt", "    es.takenNow = (es.takenNow || 0) + dealt\n    if (s.enemy?.special?.effect?.karma || s.enemy?.special2?.effect?.karma) es.karma = (es.karma || 0) + dealt\n    if (es.bet) { es.bet = { ...es.bet, dealt: (es.bet.dealt || 0) + dealt }; if (es.bet.dealt >= es.bet.need) { const pay = es.bet.need; delete es.bet; s.ehp = Math.max(0, s.ehp - pay); ev.push({ kind: 'warn', text: `내기에서 이겼다! ${s.enemy?.name ?? '상대'}이(가) 판돈을 토해 내 ${pay} 더 다쳤다.` }); if (s.ehp <= 0 && s.over !== 'win') { s.over = 'win'; ev.push({ kind: 'end', text: `${s.enemy?.name ?? '상대'}이(가) 쓰러졌다.` }) } } }"], ["  let intent0 = s.queue[0]", "  if (ctx.firstTarget !== false) { // V.01-40 天外天: 내기 · 음양 뒤집기는 상대 차례마다 하나씩 센다\n    if (s.es.bet) { const b = { ...s.es.bet, left: s.es.bet.left - 1 }; if (b.left <= 0) { delete s.es.bet; const before = s.ehp; s.ehp = Math.min(base.hp, s.ehp + Math.ceil(base.hp * (b.heal || 0))); ev.push({ kind: 'warn', text: `내기에서 졌다… ${base.name}이(가) 꽃을 피워 체력 +${s.ehp - before}.` }) } else s.es.bet = b }\n    if (s.es.parity > 0) { s.es.parity -= 1; if (!s.es.parity) { delete s.es.parity; ev.push({ kind: 'info', text: '뒤집혔던 음양이 제자리로 돌아왔다.' }) } }\n  }\n  let intent0 = s.queue[0]"], ["  if (es.smashMult) out.push", "  if (es.mountain > 0) out.push({ key: 'mountain', label: `산 ${es.mountain}겹`, desc: '공격 한 번마다 한 겹이 무너지며 피해를 1로 줄인다.' })\n  if (es.bet) out.push({ key: 'bet', label: `내기 ${es.bet.left}차례`, desc: `${Math.max(0, es.bet.need - (es.bet.dealt || 0))} 더 때리면 이긴다.` })\n  if (es.parity > 0) out.push({ key: 'parity', label: `음양 뒤집기 ${es.parity}`, desc: '짝수 피해는 회복이 된다.' })\n  if (es.karma > 0) out.push({ key: 'karma', label: `업 ${es.karma}`, desc: '업경대에 비칠 피해(30%가 돌아온다).' })\n  if (es.smashMult) out.push"], ["  poison: { label: '독'", "  storm: { label: '천둥 셈', desc: '일반 공격을 하면 무구에 벼락이 떨어진다.' },\n  poison: { label: '독'"]] })
SOURCE_PATCHES.push({ file: "game/constants.js", edits: [["'九', '十']", "'九', '十', '天外天']"]] })
// V.01-42 전투 · 개척 겸용 육조 아이템(dualStat.js): 평소(전투도 개척도 아닐 때)엔 쓰지 않는다
SOURCE_PATCHES.push({ file: 'game/items.js', edits: [["  if (item.only === 'battle' && !inBattle) return { ok: false, why: '전투 중에만 쓸 수 있다' }", "  if (item.dualStat && !inBattle) return { ok: false, why: '전투 중에 쓰면 전투용, 개척 중(개척 아이템 칸)에 쓰면 개척용 스탯이 오른다. 평소에는 쓰지 않는다' }\n  if (item.only === 'battle' && !inBattle) return { ok: false, why: '전투 중에만 쓸 수 있다' }"]] })
// V.01-45 도깨비 탈: 아군(나 포함)을 칠 확률을 ⌊호전/3⌋% → ⌊호전/2⌋%
SOURCE_PATCHES.push({ file: 'game/battle.js', edits: [
  ["/** 도깨비 탈: 일반 공격이 아군(나 자신 포함)에게 갈 확률(%) = ⌊호전/3⌋ — 대상은 나를 포함한 인원 가운데 무작위(혼자면 나) */\nexport const maskFriendlyFirePercent = (stats) => (stats.trinket === 'goblin-mask' ? Math.max(0, Math.floor((stats.aggression || 0) / 3)) : 0)",
   "/** 도깨비 탈: 일반 공격이 아군(나 자신 포함)에게 갈 확률(%) = ⌊호전/2⌋ (V.01-45) — 대상은 나를 포함한 인원 가운데 무작위(혼자면 나) */\nexport const maskFriendlyFirePercent = (stats) => (stats.trinket === 'goblin-mask' ? Math.max(0, Math.floor((stats.aggression || 0) / 2)) : 0)"],
] })
// V.01-47 텃밭 거름(도구 종류)을 쓸 수 있게 · 텃밭 화면에 [거름 주기] 버튼
SOURCE_PATCHES.push({ file: 'game/items.js', edits: [["  if (item.kind === 'tool') return { ok: false, why: item.id === 'goblin-token'", "  if (item.kind === 'tool' && !item.effect?.gardenSpeed) return { ok: false, why: item.id === 'goblin-token'"]] })
SOURCE_PATCHES.push({ file: 'ui/components/locations/Garden.jsx', edits: [["onClick={() => action('harvestAll', {})} className=\"flat-btn !py-1 text-xs disabled:opacity-40\">한 번에 수확 ({plots.filter((x) => x && harvestReady(x, now)).length})</button>",
  "onClick={() => action('harvestAll', {})} className=\"flat-btn !py-1 text-xs disabled:opacity-40\">한 번에 수확 ({plots.filter((x) => x && harvestReady(x, now)).length})</button>\n        <button type=\"button\" data-garden-compost disabled={countOf(player, 'nw-garden-compost') < 1 || !plots.some((x) => x && !harvestReady(x, now))} onClick={() => action('compost', { id: 'nw-garden-compost' })} className=\"flat-btn !py-1 text-xs disabled:opacity-40\" title=\"자라는 중인 밭을 모두 30분 당긴다\">거름 주기 (텃밭 거름 {countOf(player, 'nw-garden-compost')})</button>"]] })
// V.01-47 전투 · 개척 겸용 육조 아이템(dualStat)은 #개척 태그가 있어도 전투 중에 쓴다
SOURCE_PATCHES.push({ file: 'game/items.js', edits: [["  if (isHuntItem(item)) {\n    if (inBattle) return { ok: false, why: '개척 아이템은 전투 중에는 쓸 수 없다' }", "  if (isHuntItem(item) && !(item.dualStat && inBattle)) {\n    if (inBattle) return { ok: false, why: '개척 아이템은 전투 중에는 쓸 수 없다' }"]] })
// V.01-48 고급진 거름(gardenTo): 쓸 수 있게 · 텃밭 화면에 [고급진 거름] 버튼
SOURCE_PATCHES.push({ file: 'game/items.js', edits: [["  if (item.kind === 'tool' && !item.effect?.gardenSpeed) return", "  if (item.kind === 'tool' && !item.effect?.gardenSpeed && !item.effect?.gardenTo) return"]] })
SOURCE_PATCHES.push({ file: 'ui/components/locations/Garden.jsx', edits: [["거름 주기 (텃밭 거름 {countOf(player, 'nw-garden-compost')})</button>",
  "거름 주기 (텃밭 거름 {countOf(player, 'nw-garden-compost')})</button>\n        <button type=\"button\" data-garden-fine-compost disabled={countOf(player, 'nw-fine-compost') < 1 || !plots.some((x) => x && !harvestReady(x, now))} onClick={() => action('compost', { id: 'nw-fine-compost' })} className=\"flat-btn !py-1 text-xs disabled:opacity-40\" title=\"자라는 중인 밭이 모두 심은 지 10분 만에 여문다\">고급진 거름 ({countOf(player, 'nw-fine-compost')})</button>"]] })
// V.01-48.1 소지품 태그 「#텃밭」: 씨앗 · 거름 · 텃밭 작물을 한 번에 찾는다
SOURCE_PATCHES.push({ file: 'game/itemSearch.js', edits: [
  ["  if (e.hunt) out.add('#개척')\n", "  if (e.hunt) out.add('#개척')\n  if (e.gardenSpeed || e.gardenTo || (item?.tags ?? []).includes('텃밭') || /^seed-|-seed$/.test(item?.id ?? '')) out.add('#텃밭')\n"],
  ["'#개척', '#음식',", "'#개척', '#텃밭', '#음식',"],
] })
// V.01-53 적힌 효과는 혼자든 일행이든 똑같이:
//   · 「일행 전원」 아이템(과자 · 케이크 · 축귀문 · 오복 부적 · 꽃물 떡 · 빙수 · 화채 · 전골 · 봉인첩)은 혼자일 땐 나에게 — 남에게만 듣는 폭죽 · 붉은여우 부적만 일행 전용
//   · 고독 · 초보용 고독 · 지네 독단지 · 봉인 고독함도 혼자 쓸 수 있다(고독은 추가전투에서만, 일행 전투와 같은 규칙)
SOURCE_PATCHES.push({ file: 'game/items.js', edits: [
  ["  if ((item.effect?.enemyVulnerability || item.effect?.instantKill) && !isParty) return {ok:false, why:'현재 단체 전투에서만 사용할 수 있다'}\n", "  if (item.effect?.instantKill && inBattle && !isParty && !globalThis.__BRY_EXTRA_FIGHT) return { ok: false, why: '추가전투에서만 쓸 수 있다' }\n"],
  ["  if (item.party && !isParty) return { ok: false, why: '일행(파티) 상태에서만 쓸 수 있다' }", "  if (item.party && !isParty && (item.effect?.partyBoost || item.effect?.borrowPsychic)) return { ok: false, why: '일행의 다른 사람에게만 듣는 물건이라 일행 전투에서만 쓸 수 있다' }"],
] })
SOURCE_PATCHES.push({ file: 'game/battleItems.js', edits: [
  ["  if (effect.charms) {", "  if (effect.enemyVulnerability) { s.es = { ...(s.es ?? {}), vuln: Math.max(s.es?.vuln || 0, effect.enemyVulnerability) }; parts.push(`${s.enemy?.name ?? '적'}이(가) ${effect.enemyVulnerability}턴 동안 피해를 20% 더 받는다`) }\n  if (effect.instantKill) { s.ehp = 0; s.over = 'win'; s.godok = true; parts.push(`${s.enemy?.name ?? '적'}이(가) 즉시 쓰러졌다`) }\n  if (effect.charms) {"],
] })
SOURCE_PATCHES.push({ file: 'game/battle.js', edits: [
  ["    es.takenNow = (es.takenNow || 0) + dealt\n", "    if (es.vuln > 0 && !s.party) { const add = Math.ceil(dealt * 0.2); s.ehp = Math.max(0, s.ehp - add); dealt += add; ev.push({ kind: 'warn', text: `고독의 독! 피해 +${add} (20%)` }); if (s.ehp <= 0 && s.over !== 'win') s.over = 'win' } // V.01-53 혼자 쓴 고독류\n    es.takenNow = (es.takenNow || 0) + dealt\n"],
  ["  if (ctx.firstTarget !== false) { // V.01-40 天外天", "  if (!s.party && s.es.vuln > 0) { s.es.vuln -= 1; if (!s.es.vuln) delete s.es.vuln } // V.01-53\n  if (ctx.firstTarget !== false) { // V.01-40 天外天"],
] })
SOURCE_PATCHES.push({ file: 'ui/components/locations/Battle.jsx', edits: [
  ["      onFinish({ win: state.over === 'win', fled: state.over === 'fled', enemy: state.enemy, hp: state.php, mp: mpRef.current, log: fullLogRef.current })", "      onFinish({ win: state.over === 'win', fled: state.over === 'fled', enemy: state.enemy, hp: state.php, mp: mpRef.current, log: fullLogRef.current, godok: !!state.godok })"],
] })
SOURCE_PATCHES.push({ file: 'ui/components/locations/Battle.jsx', edits: [
  ["    const r = applyItemToBattle(cur, itemFx.effect, { name: itemFx.name })\n    setB(r.state)\n    if (r.events.length) push(r.events)\n", "    const r = applyItemToBattle(cur, itemFx.effect, { name: itemFx.name })\n    setB(r.state)\n    if (r.events.length) push(r.events)\n    if (r.state.over) finish(r.state) // V.01-53 혼자 쓴 고독\n"],
] })
// V.01-54 육조가 전부 만렙(40)이어도 점복학(운세) 수업은 하루 한 번 마칠 수 있어야 한다.
//   예전엔 올릴 스탯을 못 골라 「보너스 고르기」가 영영 남아 다음 날 수업이 새로 열리지 않았다(일·주간 수업 횟수가 막힘).
SOURCE_PATCHES.push({ file: 'game/progress.js', edits: [
  ["/** 오늘 기준의 수업 상태.", "/** V.01-54 올릴 수 있는 육조가 하나도 없으면 운세 보너스는 고를 것이 없다 → 남아 있어도 없는 셈 */\nconst fortunePending = (player, st) => !!st?.pendingStat && STAT_KEYS.some((k) => (player.stats?.[k] ?? 0) < STAT_MAX)\n\n/** 오늘 기준의 수업 상태."],
  ["  if (st.day !== today && !st.waitUntil && !st.pendingStat) {\n    return", "  if (st.day !== today && !st.waitUntil && !fortunePending(player, st)) {\n    return"],
  ["    } else if (st.day !== today && !st.waitUntil && !st.pendingStat) {", "    } else if (st.day !== today && !st.waitUntil && !fortunePending(p, st)) {"],
  ["      player: bumpDaily(bumpWeekly(setLesson(player, courseId, { ...st, done: true, waitUntil: null, pendingStat: true }), 'lesson', 1, now), 'lesson', 1, now),\n      logs: [`${name}: 운세를 뽑았다. 올릴 스탯을 하나 고를 수 있다.`],",
   "      player: bumpDaily(bumpWeekly(setLesson(player, courseId, { ...st, done: true, waitUntil: null, pendingStat: fortunePending(player, { pendingStat: true }) }), 'lesson', 1, now), 'lesson', 1, now),\n      logs: [fortunePending(player, { pendingStat: true }) ? `${name}: 운세를 뽑았다. 올릴 스탯을 하나 고를 수 있다.` : `${name}: 운세를 뽑았다. 육조가 모두 최대라 올릴 스탯은 없지만 수업은 마쳤다.`],"],
] })
SOURCE_PATCHES.push({ file: 'ui/components/GameModal.jsx', edits: [
  ["        {lesson.pendingStat && (", "        {lesson.pendingStat && STAT_KEYS.some((k) => ((player?.stats ?? stats)[k] ?? 0) < STAT_MAX) && ( /* V.01-54 올릴 것이 없으면 숨김 */"],
] })
// V.01-54 보스 전투 슬롯을 담은 뒤 긴 목록을 내려가지 않고 바로 출발: 슬롯 아래에도 [이대로 간다]
SOURCE_PATCHES.push({ file: 'ui/components/BringPicker.jsx', edits: [
  ["        {slotMsg && <p role=", "        {(total > 0 || psySel.length > 0) && <div className=\"mt-2 flex gap-2\" data-bring-go-top><button type=\"button\" onClick={() => onConfirm(sel, psySel)} className=\"flex-1 rounded border border-gold bg-gold px-4 py-1.5 text-sm font-medium text-ink hover:brightness-110\">이대로 간다</button><span className=\"self-center text-[11px] text-paper/55\">아이템 {total} · 영능력 {psySel.length}</span></div>}\n        {slotMsg && <p role="],
] })
// V.01-57 낚시 괴이 넷(물여우 · 수살귀의 손 · 물귀신 · 이무기): 낚시터에서 [끌어올린다]를 고르면 싸운다. 추가전투 목록에는 나오지 않는다(fishing: true).
SOURCE_PATCHES.push({ file: 'game/bestiary.js', edits: [["  },\n]\n", `  },
  // ───────── 낚시 괴이 (V.01-57) — 추가전투에는 나오지 않고, 낚시터에서 끌어올렸을 때만 싸운다 ─────────
  {
    id: 'fish-mulyeou', name: '물여우', tier: 2, rec: '6~8', role: '단독', difficulty: '보통', fishing: true,
    partySize: 1, tags: ['낚시 괴이'],
    blurb: '청화계곡 여울에 숨어 사는 작은 물짐승. 물가에 비친 그림자에 모래를 쏘아, 그림자를 맞은 사람을 앓게 한다.',
    hp: 116, atk: 12, act: 10, spirit: 9,
    special: { label: '그림자 쏘기', note: '물가에 비친 그림자에 모래를 쏜다. 막을 수 없다.', effect: { dmg: { add: 'spirit/2' } } },
  },
  {
    id: 'fish-susalgwi', name: '수살귀의 손', tier: 4, rec: '15', role: '단독', difficulty: '보통', fishing: true,
    partySize: 1, tags: ['낚시 괴이'],
    blurb: '청화강에 빠져 죽은 이가 물 밖으로 내미는 손. 발목을 잡으면 놓지 않는다.',
    hp: 214, atk: 25, act: 22, spirit: 18,
    special: { label: '발목 잡기', note: '물 밑으로 끌어당긴다. 약해진 사람일수록 더 깊이 끌려간다.', effect: { dmg: { add: 'spirit/2' }, execute: true } },
  },
  {
    id: 'fish-mulgwisin', name: '물귀신', tier: 6, rec: '29~30', role: '단독', difficulty: '보통', fishing: true,
    partySize: 1, tags: ['낚시 괴이'],
    blurb: '청화호수의 수면에 비친 얼굴. 보는 사람을 따라 웃다가, 어느 순간 먼저 웃기 시작한다.',
    hp: 430, atk: 38, act: 33, spirit: 38,
    special: { label: '수면의 웃음', note: '수면의 얼굴이 크게 웃는다. 그 웃음에 휩쓸리면 두 배로 다친다.', effect: { dmg: { mult: 2 }, blockable: true } },
  },
  {
    id: 'fish-imugi', name: '이무기', tier: 9, rec: '50', role: '단독', difficulty: '어려움', fishing: true,
    partySize: 1, tags: ['낚시 괴이'],
    blurb: '폭포 아래 소에서 천 년을 기다린 이무기. 여의주를 얻지 못한 채 물 밖의 것을 노려본다.',
    hp: 820, atk: 88, act: 58, spirit: 58,
    special: { label: '소용돌이', note: '소를 휘저어 소용돌이를 일으킨다. 약해진 사람일수록 깊이 빨려 든다.', effect: { dmg: { add: 'spirit/2' }, execute: true } },
  },
]
`]] })
SOURCE_PATCHES.push({ file: 'ui/components/locations/Hike.jsx', edits: [["  const roster = BESTIARY_ENEMIES.filter((e) => e.tier === tier)", "  const roster = BESTIARY_ENEMIES.filter((e) => e.tier === tier && !e.fishing)"]] })
// V.01-57 낚시터: 뒷산 오른길에 청화계곡(상류) · 폭포 아래 소를 더하고, 청화강 · 청화호수에 [낚싯대를 드리운다]
SOURCE_PATCHES.push({ file: 'game/hike.js', edits: [
  ["      {\n        id: 'river',\n        name: '청화강',\n", "      {\n        id: 'valley',\n        name: '청화계곡',\n        text: ['청화강 상류, 바위 사이로 물이 희게 부서지며 내려오는 계곡. 물이 차고 맑아 바닥의 조약돌까지 셀 수 있다. 여울목마다 버들치 떼가 은빛으로 뒤집힌다.', '가끔 물가에 비친 그림자에 무언가 모래를 쏘아 댄다는 이야기가 있다. 그림자를 물에 너무 오래 비추지 않는 편이 좋다.'],\n        choices: [{ id: 'fishing', name: '낚싯대를 드리운다', widget: 'fishing', fishSpot: 'valley' }],\n      },\n      {\n        id: 'river',\n        name: '청화강',\n        choices: [{ id: 'fishing', name: '낚싯대를 드리운다', widget: 'fishing', fishSpot: 'river' }],\n"],
  ["        id: 'lake',\n        name: '청화호수',\n", "        id: 'lake',\n        name: '청화호수',\n        choices: [{ id: 'fishing', name: '낚싯대를 드리운다', widget: 'fishing', fishSpot: 'lake' }],\n"],
  ["      {\n        id: 'campsite',", "      {\n        id: 'falls',\n        name: '폭포 아래 소',\n        text: ['오른길 끝, 금역 깊은 곳에서 떨어지는 폭포 아래의 깊은 소(沼). 물보라가 늘 안개처럼 피어오르고, 소의 가운데는 바닥이 보이지 않을 만큼 검푸르다.', '무엇이 천 년을 기다리고 있다는 소문이 있다. 본편 7장을 마친 학생들만 이곳까지 내려올 수 있다.'],\n        choices: [{ id: 'fishing', name: '낚싯대를 드리운다', widget: 'fishing', fishSpot: 'falls' }],\n      },\n      {\n        id: 'campsite',"],
] })
SOURCE_PATCHES.push({ file: 'ui/components/locations/Hike.jsx', edits: [
  ["import BeastCare from '@story/BeastCare.jsx'", "import BeastCare from '@story/BeastCare.jsx'\nimport Fishing from '@story/Fishing.jsx'"],
  ["    if (node.widget === 'beastCare') return <BeastCare />", "    if (node.widget === 'beastCare') return <BeastCare />\n    if (node.widget === 'fishing') return <Fishing spot={node.fishSpot} />"],
] })
// V.01-61 두 번째 수정 시트 — 지귀심화 · 등잔 밑 · 천상의 날개 · 금강불괴 · 발치에 감긴 한 · 진형 형성 · 여우구슬 · 목구멍의 거미
SOURCE_PATCHES.push({ file: "game/battle.js", edits: [
  ["ps.statSwap > 0 || ps.bryBuff > 0)) return stats", "ps.statSwap > 0 || ps.bryBuff > 0 || ps.bryAtkUp > 0)) return stats"],
  ["  if(ps.bryBuff > 0 && STAT6.includes(ps.bryBuffStat)) out[ps.bryBuffStat] = (out[ps.bryBuffStat]||0) + Math.max(0,Math.floor(ps.bryBuffAmount||0))\n", "  if(ps.bryBuff > 0 && STAT6.includes(ps.bryBuffStat)) out[ps.bryBuffStat] = (out[ps.bryBuffStat]||0) + Math.max(0,Math.floor(ps.bryBuffAmount||0))\n  if (ps.bryAtkUp > 0) Object.defineProperty(out, 'bryAtkUp', { value: ps.bryAtkUp, enumerable: false }) // V.01-61 지귀심화\n"],
  ["export const atkMult = (stats) => (stats.special === 'maple' ? 1.1 : stats.special === 'paulownia' ? 0.9 : 1) * (stats.trinket === 'goblin-mask' ? 3 : 1)", "export const atkMult = (stats) => (stats.special === 'maple' ? 1.1 : stats.special === 'paulownia' ? 0.9 : 1) * (stats.trinket === 'goblin-mask' ? 3 : 1) * (1 + (stats.bryAtkUp || 0))"],
  ["  const s = { ...state, guard: false, myTurns: (state.myTurns || 0) + 1, choseTurns: (state.choseTurns || 0) + (ctx.forced ? 0 : 1) }\n", "  const s = { ...state, guard: false, myTurns: (state.myTurns || 0) + 1, choseTurns: (state.choseTurns || 0) + (ctx.forced ? 0 : 1) }\n  if (s.ps?.bryAbsorb) { s.ps = { ...s.ps }; delete s.ps.bryAbsorb } // V.01-61 금강불괴는 바로 다음 적 행동까지만\n"],
  ["      r = attackRoll(stats, rng, bowActive)\n    }\n    const fb = r.miss ?", "      r = attackRoll(stats, rng, bowActive)\n    }\n    if (s.es?.bryFixMiss && !bowActive) { const __m = rng() * 100 < s.es.bryFixMiss; if (__m && !r.miss) r = { ...r, miss: true, dmg: 0 }; else if (!__m && r.miss) r = attackRoll(stats, rng, true) } // V.01-61 천상의 날개: 빗나갈 확률 고정(활 보정이 먼저)\n    const fb = r.miss ?"],
  ["  } else if (act === 'guard') {\n    if (s.bound) {", "  } else if (act === 'guard') {\n    if (s.es?.bryNoGuard && s.es?.bryDodge > 0) {\n      // V.01-61 등잔 밑: 그림자에 숨어 있는 동안은 막기를 할 수 없다(혼자 전투는 다시 고르고, 일행 전투의 시간 초과는 숨만 고른다)\n      if (!s.party) return { state, events: [{ kind: 'warn', text: '그림자에 숨어 있는 동안은 막기를 할 수 없다.' }], mpCost: 0, invalid: true }\n      ev.push({ kind: 'player', text: '그림자 속에서 숨을 고른다. (막기 불가)' })\n    } else if (s.bound) {"],
  ["export function psychicTurn(state, id, ctx, rng = Math.random) {\n", "// V.01-61 목구멍의 거미: 켜 두면 모자란 의지력을 체력으로 대신 낸다(체력은 1 아래로 내려가지 않는다). 혼자 · 일행 전투 공통.\nconst __NO_BORROW = new Set(['steal-hanbal', 'steal-hanbal-2', 'steal-geuseundae-2'])\nexport function psychicTurn(state, id, ctx = {}, rng = Math.random) {\n  if (!state?.ps?.bryBorrow || __NO_BORROW.has(id)) return __psychicTurnCore(state, id, ctx, rng)\n  const mp0 = Math.max(0, Math.floor(ctx.mp ?? 0)), spare = Math.max(0, Math.floor(state.php) - 1)\n  const r = __psychicTurnCore(state, id, { ...ctx, mp: mp0 + spare }, rng)\n  if (!r || r.invalid || !(r.mpCost > mp0)) return r\n  const pay = Math.min(spare, r.mpCost - mp0)\n  return { ...r, state: { ...r.state, php: Math.max(1, Math.floor(r.state.php) - pay) }, mpCost: mp0, events: [...(r.events || []), { kind: 'warn', text: `목구멍의 거미 — 모자란 의지력 ${pay}을(를) 체력으로 냈다.` }] }\n}\nfunction __psychicTurnCore(state, id, ctx, rng = Math.random) {\n"],
  ["if (solo) { const __h = __bryHead(s.es, intent0, s.ehp, s.enemy.name); s.es = __h.es; s.ehp = __h.ehp;", "if (solo) { const __h = __bryHead(s.es, intent0, s.ehp, s.enemy.name, s.enemy); s.es = __h.es; s.ehp = __h.ehp; for (const __g of __h.gains || []) { const __b = Math.floor(s.php); if (!((s.ps?.healBlock || 0) > 0)) s.php = Math.min(s.phpMax || s.php, __b + Math.ceil((s.phpMax || 0) * __g.hp)); mpDrain -= __g.mp; ev.push({ kind: 'warn', text: `여우구슬! 의지력 +${__g.mp} · 체력 +${Math.floor(s.php) - __b}.` }) }"],
  ["  const hurt = (raw, label, { blockable = true, kind } = {}) => {\n", "  // V.01-61 발치에 감긴 한: 받은 피해(막아서 줄어든 만큼은 빼고, 스며드는 피해 포함)를 9번 모은다\n  const __grudge = (d) => { const g = s.ps?.bryGrudge; if (!g || !(d > 0) || g.n >= g.need) return; s.ps = { ...s.ps, bryGrudge: { ...g, n: g.n + 1, sum: g.sum + d } }; if (g.n + 1 >= g.need) ev.push({ kind: 'warn', text: `발치에 감긴 한이 ${g.need}번 차올랐다(${g.sum + d}). 다음 내 차례에 모두 되돌린다.` }) }\n  const hurt = (raw, label, { blockable = true, kind } = {}) => {\n"],
  ["    let countered = false\n", "    let countered = false\n    const __pre = dmg, __absorb = !!s.ps?.bryAbsorb && blockable && s.guard // V.01-61 금강불괴\n"],
  ["    // 지신밟기: 받는 피해를 줄인다.", "    if (__absorb) { const __a = Math.max(0, __pre - dmg); s.ps = { ...s.ps }; delete s.ps.bryAbsorb; const __b = Math.floor(s.php); s.php = Math.min(s.phpMax || s.php, __b + __a); ev.push({ kind: 'warn', text: `금강불괴! 막아 낸 ${__a}만큼 체력을 회복하고, 이 공격으로는 피해를 받지 않았다. (체력 +${Math.floor(s.php) - __b})` }); return }\n    // 지신밟기: 받는 피해를 줄인다."],
  ["    s.php -= dmg\n    wake(dmg)\n  }\n", "    s.php -= dmg\n    __grudge(dmg)\n    if (s.es.bryRecoil && dmg > 0) { const __rc = Math.ceil(dmg * s.es.bryRecoil.p); s.ehp = Math.max(0, s.ehp - __rc); ev.push({ kind: 'warn', text: `백골 진형! ${enemy.name}이(가) 준 피해의 ${Math.round(s.es.bryRecoil.p * 100)}%인 ${__rc}을(를) 돌려받았다.` }) } // V.01-61 진형 형성\n    wake(dmg)\n  }\n"],
  ["    s.php -= d\n    ev.push({ kind: 'enemy', dmg: d, text: `${text} ${d} 피해!` })\n    wake(d)\n", "    s.php -= d\n    __grudge(d)\n    ev.push({ kind: 'enemy', dmg: d, text: `${text} ${d} 피해!` })\n    wake(d)\n"],
  ["      const r = die(enemy.spirit, rng)\n      if (r === 1) {\n        ev.push({ kind: 'enemy', roll: r, dmg: 0, text: `${enemy.name}의 약공이 빗나갔다!` })", "      const r = die(enemy.spirit, rng)\n      if (s.es?.bryFixMiss ? rng() * 100 < s.es.bryFixMiss : r === 1) {\n        ev.push({ kind: 'enemy', roll: r, dmg: 0, text: `${enemy.name}의 약공이 빗나갔다!` })"],
  ["      const r = d10(rng)\n      if (r <= 2) {\n        ev.push({ kind: 'enemy', roll: r, dmg: 0, text: `${enemy.name}의 강공이 빗나갔다!` })", "      const r = d10(rng)\n      if (s.es?.bryFixMiss ? rng() * 100 < s.es.bryFixMiss : r <= 2) {\n        ev.push({ kind: 'enemy', roll: r, dmg: 0, text: `${enemy.name}의 강공이 빗나갔다!` })"],
  ["  return { state: s, events: ev, mpDrain, sealed }\n}\n", "  if (solo && s.ehp <= 0 && !s.over && !s.pendingDeath && !reviveCheck(s, ev)) { s.over = 'win'; ev.push({ kind: 'end', text: `${enemy.name}이(가) 쓰러졌다!` }) } // V.01-61 적 차례에 쓰러져도(되받아침 · 진형 · 바람) 바로 끝난다\n  return { state: s, events: ev, mpDrain, sealed }\n}\n"],
  ["  if (s.ps.sleep && !(s.pstun > 0)) delete s.ps.sleep\n  return { state: s, events: ev, skip: false }", "  if (s.ps.sleep && !(s.pstun > 0)) delete s.ps.sleep\n  const __g = s.ps.bryGrudge\n  if (__g && __g.n >= __g.need) {\n    // V.01-61 발치에 감긴 한: 모은 피해를 한꺼번에 되돌리고 이번 차례는 움직이지 못한다\n    delete s.ps.bryGrudge\n    const d = Math.max(0, Math.floor(__g.sum))\n    s.ehp = Math.max(0, s.ehp - d)\n    s.pstun = Math.max(s.pstun || 0, 1)\n    ev.push({ kind: 'player', dmg: d, text: `✦ 발치에 감긴 한! 모아 둔 원한 ${d}을(를) 모두 쏟아붓는다. (이번 차례는 움직이지 못한다)` })\n    if (s.ehp <= 0 && !reviveCheck(s, ev)) { s.over = 'win'; ev.push({ kind: 'end', text: `${s.enemy?.name ?? '상대'}이(가) 쓰러졌다!` }) }\n  }\n  return { state: s, events: ev, skip: false }"]
] })
// V.01-61 두 번째 수정 시트 — 일행 전투 쪽: 숨기 · 회복 · 부활 대기 · 원한 · 여우구슬 · 추가 행동 3회
SOURCE_PATCHES.push({ file: "game/mbattle.js", edits: [
  ["import { enemyById, effectHitsAll,", "import { PSYCHICS as __PSY, enemyById, effectHitsAll,"],
  ["const clampNum = (v, lo, hi) =>", "// V.01-61 백귀야행에 숨은 사람이 못 하는 '적을 노리는' 영능력\nconst __OFFENSIVE = new Set(['monkey-paw', 'dokkaebi-fire', 'cotton-mist', 'language-barrier'])\nconst __offensive = (id) => { if (__OFFENSIVE.has(id)) return true; const k = __PSY.find((p) => p.id === id)?.k; return !!(k && (k.m || k.dot || k.sp || k.st || k.sil || k.dz || k.rat || k.psn || k.burn || k.sun || k.wk || k.han || k.gs || k.infight || k.delay || k.delayNuke || k.forceSmash || k.mirror || k.sleepR || k.plague2 || k.burnGuard || k.orb || k.recoil || k.fixMiss)) }\nconst clampNum = (v, lo, hi) =>"],
  ["export const BARRIER_ALLY_SKILLS = ['survival', ", "export const BARRIER_ALLY_SKILLS = ['steal-chokru-gwi', 'steal-hanbal', 'steal-hanbal-2', 'steal-mudu-gwi', 'steal-samdugumi', 'steal-samdugumi-2', 'steal-gumiho-2', 'steal-baekgwi', 'steal-yeoksin-2', 'survival', "],
  ["      m.php = ts.state.php\n      m.ps = ts.state.ps\n", "      m.php = ts.state.php\n      m.ps = ts.state.ps\n      // V.01-61 발치에 감긴 한: 모은 피해를 되돌리고 이번 차례는 행동불능\n      if (ts.state.ehp < mb.ehp) mb.ehp = Math.max(0, ts.state.ehp)\n      if ((ts.state.pstun || 0) > (m.stun || 0)) m.stun = ts.state.pstun\n      if (mb.ehp <= 0) {\n        const sv = { ehp: mb.ehp, enemy: mb.enemy, es: mb.es }, rl = []\n        if (reviveCheck(sv, rl)) { mb.ehp = sv.ehp; mb.es = sv.es; ts.events.push(...rl) }\n      }\n"],
  ["      evs.push(...addLog(mb, ts.events.map((e) => ({ ...e, text: `[${m.name}] ${e.text}` })), m.id))\n    }\n", "      evs.push(...addLog(mb, ts.events.map((e) => ({ ...e, text: `[${m.name}] ${e.text}` })), m.id))\n      if (mb.ehp <= 0) { mb.over = 'win'; mb.phase = 'over'; mb.turn = null; return evs }\n    }\n"],
  ["  if (a === 'guard' && m.bound) return { error: 'bound' }\n", "  if (a === 'guard' && m.bound) return { error: 'bound' }\n  if (a === 'guard' && mb.es?.bryNoGuard && mb.es?.bryDodge > 0) return { error: '그림자에 숨어 있는 동안은 막기를 할 수 없다.' } // V.01-61 등잔 밑\n  if ((m.bryShelter || 0) > 0 && (a === 'attack' || a === 'charm' || (a === 'psychic' && __offensive(act.psychic)))) return { error: '백귀의 행렬에 숨어 있는 동안은 아이템과 적을 노리지 않는 영능력만 쓸 수 있다.' }\n"],
  ["  m.act = {\n    action: a,\n", "  if (a === 'psychic' && act.psychic === 'steal-hanbal') {\n    // V.01-61 목구멍의 거미: 턴을 쓰지 않는 켜기/끄기\n    m.ps = { ...(m.ps || {}) }\n    if (m.ps.bryBorrow) delete m.ps.bryBorrow; else m.ps.bryBorrow = true\n    addLog(mb, [{ kind: 'player', text: `[${m.name}] ✦ 목구멍의 거미 ${m.ps.bryBorrow ? '켜짐 — 의지력이 모자라면 체력으로 대신 낸다.' : '꺼짐.'}` }], m.id)\n    return { ok: true, toggled: true }\n  }\n  m.act = {\n    action: a,\n"],
  ["    amount: a === 'psychic' && act.psychic === 'warding-scripture' ? Math.max(1, Math.floor(act.amount ?? 10)) : undefined,", "    amount: a === 'psychic' && act.psychic === 'warding-scripture' ? Math.max(1, Math.floor(act.amount ?? 10)) : a === 'psychic' && ['steal-gangcheol', 'steal-hanbal-2'].includes(act.psychic) ? Math.max(0, Math.floor(Number(act.amount) || 0)) : undefined,"],
  ["'steal-mangtae-halabeom','steal-jangsanbeom-2'].includes(act.psychic) && typeof act.target", "'steal-mangtae-halabeom','steal-jangsanbeom-2','steal-gumiho-2','steal-baekgwi'].includes(act.psychic) && typeof act.target"],
  ["  let act = m.act ?? { action: m.bound ? 'attack' : 'guard', forced: true } // 시간 초과로 넘어간 턴은 '직접 고른 턴'이 아니다\n", "  let act = m.act ?? { action: m.bound ? 'attack' : 'guard', forced: true } // 시간 초과로 넘어간 턴은 '직접 고른 턴'이 아니다\n  if ((m.bryShelter || 0) > 0 && (act.action === 'attack' || act.action === 'charm')) act = { action: 'guard', forced: true } // V.01-61 백귀야행: 숨은 동안은 적을 칠 수 없다\n"],
  ["Array(Math.min(2,r.extraTurns)).fill(m.id))", "Array(Math.min(3,r.extraTurns)).fill(m.id))\n    if (r.allyHeal) { const __t = mb.members.find((x) => x.id === r.allyHeal.target && x.status === 'alive'); if (__t) { const __b = __t.php; if (!((__t.ps?.healBlock || 0) > 0)) __t.php = Math.min(__t.phpMax, __t.php + Math.ceil(__t.phpMax * r.allyHeal.pct)); if (r.allyHeal.cleanse) { __t.ps = Object.fromEntries(Object.entries(__t.ps || {}).filter(([x]) => x.startsWith('bry'))); __t.curse = 0; __t.bound = false } evs.push(...addLog(mb, [{ kind: 'warn', text: `[${__t.name}] 환상수! 체력 +${__t.php - __b}${r.allyHeal.cleanse ? ' · 상태 이상을 털어 냈다' : ''}.` }], m.id)) } }\n    if (r.shelter) { const __t = mb.members.find((x) => x.id === r.shelter && x.status === 'alive'); if (__t) { __t.bryShelter = 3; evs.push(...addLog(mb, [{ kind: 'warn', text: `[${__t.name}] 백귀의 행렬 속에 숨었다. 3턴 동안 공격받지 않는다.` }], m.id)) } }"],
  ["  m.php = Math.max(0, Math.min(m.phpMax, r.state.php)) // 원숭이 손처럼", "  if (r.phpMax) m.phpMax = Math.max(1, Math.floor(r.phpMax)) // V.01-61 지귀심화: 이번 전투의 최대 체력\n  m.php = Math.max(0, Math.min(m.phpMax, r.state.php)) // 원숭이 손처럼"],
  ["function spendRevive(m) {\n", "function spendRevive(m) {\n  if (m.ps?.bryRevive) { m.ps = { ...m.ps }; delete m.ps.bryRevive; return `[${m.name}] 악심개화! 부활 대기가 풀리며 체력 1로 다시 일어섰다!` } // V.01-61 — 아이템 부활과 따로 센다\n"],
  ["  if (m.revive || m.headband) {\n    const text = spendRevive(m)", "  if (m.ps?.bryRevive || m.revive || m.headband) {\n    const text = spendRevive(m)"],
  ["    if (downed && (t.revive || t.headband)) {", "    if (downed && (t.ps?.bryRevive || t.revive || t.headband)) {"],
  ["  m.php = Math.max(0, m.php - d)\n  const lines = [{ kind: 'enemy', dmg: d, text: `[${m.name}] ${text} ${d} 피해!` }]\n", "  m.php = Math.max(0, m.php - d)\n  const lines = [{ kind: 'enemy', dmg: d, text: `[${m.name}] ${text} ${d} 피해!` }]\n  { const g = m.ps?.bryGrudge; if (g && d > 0 && g.n < g.need) { m.ps = { ...m.ps, bryGrudge: { ...g, n: g.n + 1, sum: g.sum + d } }; if (g.n + 1 >= g.need) lines.push({ kind: 'warn', text: `[${m.name}] 발치에 감긴 한이 ${g.need}번 차올랐다(${g.sum + d}). 다음 차례에 모두 되돌린다.` }) } } // V.01-61\n"],
  ["function enemyPhase(mb, rng) {\n  const evs = []\n", "function enemyPhase(mb, rng) {\n  const evs = []\n  if (mb.over) { mb.phase = 'over'; mb.turn = null; return evs } // V.01-61 내 차례 시작에 이미 끝났다(발치에 감긴 한)\n"],
  ["  const alive = aliveOf(mb).filter((m) => m.php > 0 && !(m.banished > 0))", "  const alive = aliveOf(mb).filter((m) => m.php > 0 && !(m.banished > 0) && !(m.bryShelter > 0)) // V.01-61 백귀야행에 숨은 사람도"],
  ["{ const __h = __bryHead(mb.es, intent, mb.ehp, mb.enemy.name); mb.es = __h.es; mb.ehp = __h.ehp; intent = __h.intent;", "{ const __h = __bryHead(mb.es, intent, mb.ehp, mb.enemy.name, mb.enemy); mb.es = __h.es; mb.ehp = __h.ehp; intent = __h.intent; for (const __g of __h.gains || []) { const __x = mb.members.find((y) => y.id === __g.by && y.status === 'alive'); if (__x) { const __b = __x.php; if (!((__x.ps?.healBlock || 0) > 0)) __x.php = Math.min(__x.phpMax, __x.php + Math.ceil(__x.phpMax * __g.hp)); __x.mp = Math.min(__x.mpMax || Infinity, __x.mp + __g.mp); evs.push(...addLog(mb, [{ kind: 'warn', text: `[${__x.name}] 여우구슬! 의지력 +${__g.mp} · 체력 +${__x.php - __b}.` }], __x.id)) } }"],
  ["  for (const m of mb.members) m.guard = false\n  // 뼈 맞추기", "  for (const m of mb.members) m.guard = false\n  for (const m of mb.members) if (m.bryShelter > 0) { m.bryShelter -= 1; if (!m.bryShelter) evs.push(...addLog(mb, [{ kind: 'info', text: `[${m.name}] 백귀의 행렬에서 빠져나왔다.` }], m.id)) } // V.01-61\n  // 뼈 맞추기"]
] })
// V.01-61 혼자 전투: 추가 행동 · 악심개화 부활 · 고를 값이 있는 영능력
SOURCE_PATCHES.push({ file: "ui/components/locations/Battle.jsx", edits: [
  ["import * as __SB from '@story/storyBoss.js'\n", "import * as __SB from '@story/storyBoss.js'\nimport StealExtra, { hasExtra as __hasExtra } from '@story/StealExtra.jsx' // V.01-61\n"],
  ["    if (barrierOn(cur.enemy) && !['survival', 'echo-form', ", "    if (barrierOn(cur.enemy) && !['steal-chokru-gwi','steal-hanbal','steal-hanbal-2','steal-mudu-gwi','steal-samdugumi','steal-samdugumi-2','steal-gumiho-2','steal-baekgwi','steal-yeoksin-2','survival', 'echo-form', "],
  ["    (state, delay = ENEMY_DELAY) => {\n      setBusy(true)\n", "    (state, delay = ENEMY_DELAY) => {\n      // V.01-61 추가 행동(외발 뛰기 · 셋이서 하나)은 공격 · 막기 · 부적 뒤에도 남은 만큼 이어진다\n      if ((state.bryExtraTurns || 0) > 0 && !state.over && !state.pendingDeath) { const nx = { ...state, bryExtraTurns: state.bryExtraTurns - 1 }; setB(nx); beginRef.current?.(nx); return }\n      setBusy(true)\n"],
  ["        // 에너지드링크: 전투불능이 되는 순간 1회 체력 1로 부활, 전투는 계속된다.\n", "        // V.01-61 악심개화: 영능력의 부활 대기가 먼저 풀린다(아이템 부활과 따로 센다)\n        if ((st.pendingDeath || st.over === 'lose') && st.ps?.bryRevive) { const __ps = { ...st.ps }; delete __ps.bryRevive; st = { ...st, ps: __ps, php: 1, pendingDeath: false, over: null }; evs = [...evs.filter((e) => e.kind !== 'end' && !/버티기를 쓸 수 있다/.test(e.text || '')), { kind: 'warn', text: '악심개화! 부활 대기가 풀리며 체력 1로 다시 일어섰다.' }] }\n        // 에너지드링크: 전투불능이 되는 순간 1회 체력 1로 부활, 전투는 계속된다.\n"],
  ["      const ts = playerTurnStart(state)\n      if (ts.events.length) {\n        state = ts.state\n        setB(state)\n        push(ts.events)\n      }\n", "      const ts = playerTurnStart(state)\n      if (ts.events.length) {\n        state = ts.state\n        setB(state)\n        push(ts.events)\n      }\n      if (state.over) { finish(state); return } // V.01-61 발치에 감긴 한으로 쓰러뜨렸다\n"],
  ["                    ) : s.id === 'language-barrier' ? (\n                      <LanguageBarrierPicker picking={!!b.lbPick}", "                    ) : __hasExtra(s.id) ? (\n                      <StealExtra s={s} disabled={!myTurn || b.psySeal > 0} me={{ php: b.php, phpMax: b.phpMax, mp, mpMax: globalThis.__BRY_MPMAX, ps: b.ps }} onUse={(x) => usePsychic(s.id, x)} />\n                    ) : s.id === 'language-barrier' ? (\n                      <LanguageBarrierPicker picking={!!b.lbPick}"]
] })
// V.01-61 일행 전투: 고를 값이 있는 영능력
SOURCE_PATCHES.push({ file: "ui/components/locations/MultiBattle.jsx", edits: [
  ["import LanguageBarrierPicker from '../LanguageBarrierPicker'\n", "import LanguageBarrierPicker from '../LanguageBarrierPicker'\nimport StealExtra, { hasExtra as __hasExtra } from '@story/StealExtra.jsx' // V.01-61\n"],
  ["                    ) : ['steal-agwi','steal-geumdwaeji','steal-songaksi','steal-mangtae-halabeom','steal-jangsanbeom-2','steal-jangsanbeom','steal-heokkaebi'].includes(s.id) ? (", "                    ) : __hasExtra(s.id) ? (\n                      <StealExtra s={s} disabled={!canAct} me={me} members={view.members} meId={meId} onUse={(x) => send({ action: 'psychic', psychic: s.id, ...x })} />\n                    ) : ['steal-agwi','steal-geumdwaeji','steal-songaksi','steal-mangtae-halabeom','steal-jangsanbeom-2','steal-jangsanbeom','steal-heokkaebi'].includes(s.id) ? ("]
] })
// V.01-61 손바닥놀이: 슬롯에도 영능력 3개
SOURCE_PATCHES.push({ file: "game/bossSlots.js", edits: [
  ["  const psychics = [...new Set((Array.isArray(raw.psychics) ? raw.psychics : []).filter((x) => typeof x === 'string'))].slice(0, SLOT_PSYCHIC_MAX)", "  const __all = [...new Set((Array.isArray(raw.psychics) ? raw.psychics : []).filter((x) => typeof x === 'string'))], __y = __all.includes('steal-yacha-nachal') // V.01-61 손바닥놀이를 켜면 하나 더\n  const psychics = [...(__y ? ['steal-yacha-nachal'] : []), ...__all.filter((x) => x !== 'steal-yacha-nachal').slice(0, SLOT_PSYCHIC_MAX + (__y ? 1 : 0))]"]
] })
// V.01-61 손바닥놀이 · 백귀야행 보기
SOURCE_PATCHES.push({ file: "game/mbattle.js", edits: [
  ["  const fxId = FX_IDS.includes(fx) ? fx : null\n", "  const fxId = FX_IDS.includes(fx) && !(Array.isArray(psychicBring) && psychicBring.includes('steal-yacha-nachal')) ? fx : null // V.01-61 손바닥놀이: 무구 고유 효과를 끈다(패 강화는 그대로)\n"],
  ["      stun: m.stun || 0,\n      ", "      stun: m.stun || 0,\n      bryShelter: m.bryShelter || 0, // V.01-61 백귀야행\n      "]
] })
// V.01-61 손바닥놀이
SOURCE_PATCHES.push({ file: "ui/components/BringPicker.jsx", edits: [
  ["export const PSYCHIC_BRING_MAX = 2 // 보스 전투에 1인당 가져갈 수 있는 영능력 수 (v71)\n", "export const PSYCHIC_BRING_MAX = 2 // 보스 전투에 1인당 가져갈 수 있는 영능력 수 (v71)\n// V.01-61 손바닥놀이(야차나찰): 켜면 무구 고유 효과가 꺼지는 대신 영능력을 3개 고른다. 손바닥놀이 자신은 세지 않는다.\nconst __Y = 'steal-yacha-nachal'\nconst __max = (s) => PSYCHIC_BRING_MAX + (s.includes(__Y) ? 1 : 0)\nconst __cnt = (s) => s.filter((x) => x !== __Y).length\n"],
  ["    if (s.includes(id)) return s.filter((x) => x !== id)\n    if (s.length >= PSYCHIC_BRING_MAX) return s\n", "    if (s.includes(id)) { const r = s.filter((x) => x !== id); return id === __Y ? r.slice(0, PSYCHIC_BRING_MAX) : r }\n    if (id !== __Y && __cnt(s) >= __max(s)) return s\n"],
  ["<p className=\"mt-2 text-sm text-paper\" data-psy-bring-total>{psySel.length} / {PSYCHIC_BRING_MAX}</p>", "<p className=\"mt-2 text-sm text-paper\" data-psy-bring-total>{__cnt(psySel)} / {__max(psySel)}{psySel.includes(__Y) ? ' · 손바닥놀이: 무구 고유 효과 꺼짐' : ''}</p>"],
  ["disabled={!checked && psySel.length >= PSYCHIC_BRING_MAX}", "disabled={!checked && p.id !== __Y && __cnt(psySel) >= __max(psySel)}"],
  ["                    <span className=\"text-paper/90\">{p.label}</span>", "                    <span className=\"text-paper/90\">{p.label}{p.id === __Y ? ' (켜면 영능력 3개 · 무구 고유 효과 꺼짐)' : ''}</span>"]
] })
// V.01-61 일행 전투 아이템: 혼자 쓸 때와 같은 효과
SOURCE_PATCHES.push({ file: "game/mbattle.js", edits: [
  ["  if (e.charms) { m.charms = (m.charms || 0) + e.charms; parts.push(`부적 +${e.charms}`) }\n  if (e.battleStat)", "  if (e.charms) { m.charms = (m.charms || 0) + e.charms; parts.push(`부적 +${e.charms}`) }\n  // V.01-61 혼자 쓸 때와 같게: 완전 회복 · 대가로 깎이는 체력 · 육조로 채우는 의지력 · 몇 시간짜리 육조 기운(이 전투에도 든다)\n  if (e.hpFull && !((m.ps?.healBlock || 0) > 0)) { m.php = m.phpMax; parts.push('체력 완전 회복') }\n  if (e.mpFull) { m.mp = m.mpMax; parts.push('의지력 완전 회복') }\n  if (e.mpStats) { const add = [].concat(e.mpStats).reduce((a, k) => a + Math.max(0, Math.floor(Number(m.stats?.[k]) || 0)), 0); if (add) { m.mp = Math.min(m.mpMax, m.mp + add); parts.push(`의지력 +${add}`) } }\n  if (e.hpCost) { m.php = Math.max(1, m.php - e.hpCost); parts.push(`체력 -${e.hpCost}`) }\n  { const bs = {}; if (e.buff) bs[e.buff.stat] = (bs[e.buff.stat] || 0) + e.buff.amount; for (const b of e.buffs ?? []) bs[b.stat] = (bs[b.stat] || 0) + b.amount; if (e.buffAll) for (const k of Object.keys(STAT)) bs[k] = (bs[k] || 0) + e.buffAll.amount; if (Object.keys(bs).length) { addStats(m, bs); parts.push(statLine(bs)) } }\n  if (e.battleStat)"]
] })
// V.01-61 매화의 특수 강화 + 의지력 아이템(혼자 전투)
SOURCE_PATCHES.push({ file: "ui/components/locations/Battle.jsx", edits: [
  ["    const r = applyItemToBattle(cur, itemFx.effect, { name: itemFx.name })\n", "    const r = applyItemToBattle(cur, itemFx.effect, { name: itemFx.name })\n    if (stats.special === 'plum' && (itemFx.effect?.plumMp > 0 || itemFx.effect?.plumMpFull)) { const __b = Math.floor(mpRef.current); mpRef.current = itemFx.effect.plumMpFull ? 150 : Math.min(150, mpRef.current + itemFx.effect.plumMp); r.events.push({ kind: 'info', text: `✦ ${itemFx.name}! 매화의 의지력 +${Math.floor(mpRef.current) - __b}.` }) } // V.01-61 매화: 아이템 의지력이 판 안으로\n"]
] })
// V.01-61 마주친 요괴와 싸운 뒤 [돌아가기]
SOURCE_PATCHES.push({ file: "ui/components/locations/Battle.jsx", edits: [
  ["          <button type=\"button\" onClick={() => setPhase('pick')} className=\"flat-btn mt-3 justify-center\">\n            상대 고르기\n          </button>", "          {encounter ? (\n            // V.01-61 마주친 요괴(낚시에 걸려 올라온 괴이 등)와 싸운 뒤에는 같은 상대의 [전투 시작]으로 되돌아가지 않고 원래 자리로 돌아간다\n            <button type=\"button\" data-battle-leave onClick={() => { const h = globalThis.__BRY_BATTLE_RETURN; globalThis.__BRY_BATTLE_RETURN = null; if (h && h !== location.hash) location.hash = h; else if (history.length > 1) history.back(); else location.hash = '#/' }} className=\"flat-btn mt-3 justify-center\">\n              돌아가기\n            </button>\n          ) : (\n            <button type=\"button\" onClick={() => setPhase('pick')} className=\"flat-btn mt-3 justify-center\">\n              상대 고르기\n            </button>\n          )}"]
] })
// V.01-62 장비 전투 효과(gfx)
SOURCE_PATCHES.push({ file: "game/statCalc.js", edits: [
  ["export function effectiveStats(player, now = Date.now()) {\n", "// V.01-62 장비의 전투 효과(gfx) — 착용한 몸 · 장신구의 gfx 를 더한다. { atk 공격력 비율, cut 받는 피해 비율, charm 시작 부적, leech 일반 공격 흡수 비율 }\nexport function gearFxOf(player) {\n  const out = {}\n  for (const id of Object.values(equipOf(player ?? {}))) { const g = id ? itemOf(id)?.gfx : null; if (g) for (const [k, v] of Object.entries(g)) out[k] = Math.round(((out[k] || 0) + (Number(v) || 0)) * 100) / 100 }\n  if (out.cut) out.cut = Math.min(0.5, out.cut)\n  return Object.keys(out).length ? out : null\n}\nexport function effectiveStats(player, now = Date.now()) {\n"],
  ["  if (!isWeak(player, now) && !hasBonus && !fx && !special && !tfx) return player.stats\n", "  const gfx = gearFxOf(player)\n  if (!isWeak(player, now) && !hasBonus && !fx && !special && !tfx && !gfx) return player.stats\n"],
  ["  if (tfx) Object.defineProperty(out, 'trinket', { value: tfx, enumerable: false })\n  return out\n", "  if (tfx) Object.defineProperty(out, 'trinket', { value: tfx, enumerable: false })\n  if (gfx) Object.defineProperty(out, 'gfx', { value: gfx, enumerable: false })\n  return out\n"]
] })
// V.01-62 장비 전투 효과 — 공격력 · 받는 피해 · 시작 부적 · 흡수
SOURCE_PATCHES.push({ file: "game/battle.js", edits: [
  ["  if (stats.trinket) Object.defineProperty(out, 'trinket', { value: stats.trinket, enumerable: false }) // v-B.08 장신구 효과는 무구 봉인과 상관없다\n", "  if (stats.trinket) Object.defineProperty(out, 'trinket', { value: stats.trinket, enumerable: false }) // v-B.08 장신구 효과는 무구 봉인과 상관없다\n  if (stats.gfx) Object.defineProperty(out, 'gfx', { value: stats.gfx, enumerable: false }) // V.01-62 장비 효과도\n"],
  ["* (1 + (stats.bryAtkUp || 0))", "* (1 + (stats.bryAtkUp || 0)) * (1 + (stats.gfx?.atk || 0))"],
  ["    charms: CHARMS,\n", "    charms: CHARMS + (Number(stats?.gfx?.charm) || 0), // V.01-62 장비: 시작 부적\n"],
  ["    if (s.dmgCut > 0 && s.dmgCut < 1 && dmg > 0) {", "    if (stats.gfx?.cut > 0 && dmg > 0) dmg -= Math.floor(dmg * stats.gfx.cut) // V.01-62 장비: 받는 피해 감소\n    if (s.dmgCut > 0 && s.dmgCut < 1 && dmg > 0) {"],
  ["    s.ehp = Math.max(0, s.ehp - dmg)\n    ev.push({ kind: 'player', roll: r.hit, dmg, text: `${buffed ? '효험! ' : ''}${strike(r)}${r.miss ? '' : ` ${dmg} 피해${note}`}${buffNote}` })\n    }\n", "    s.ehp = Math.max(0, s.ehp - dmg)\n    ev.push({ kind: 'player', roll: r.hit, dmg, text: `${buffed ? '효험! ' : ''}${strike(r)}${r.miss ? '' : ` ${dmg} 피해${note}`}${buffNote}` })\n    if (stats.gfx?.leech > 0 && dmg > 0 && !((s.ps?.healBlock || 0) > 0)) { const __b = Math.floor(s.php); s.php = Math.min(s.phpMax || s.php, __b + Math.ceil(dmg * stats.gfx.leech)); if (Math.floor(s.php) > __b) ev.push({ kind: 'player', text: `장비가 피를 머금는다 — 체력 +${Math.floor(s.php) - __b}` }) } // V.01-62 장비: 일반 공격 흡수\n    }\n"]
] })
// V.01-62 일행 전투에도 장비 효과
SOURCE_PATCHES.push({ file: "game/mbattle.js", edits: [
  ["export function makeMember({ id, name, stats, fx, trinket, special,", "export function makeMember({ id, name, stats, fx, trinket, gfx, special,"],
  ["  if (TRINKET_FX_IDS.includes(trinket)) Object.defineProperty(st, 'trinket', { value: trinket, enumerable: false })\n", "  if (TRINKET_FX_IDS.includes(trinket)) Object.defineProperty(st, 'trinket', { value: trinket, enumerable: false })\n  const __gfx = gfx && typeof gfx === 'object' ? Object.fromEntries(['atk', 'cut', 'charm', 'leech'].filter((k) => Number(gfx[k]) > 0).map((k) => [k, Math.min(k === 'charm' ? 3 : 0.5, Number(gfx[k]))])) : null\n  if (__gfx && Object.keys(__gfx).length) Object.defineProperty(st, 'gfx', { value: __gfx, enumerable: false }) // V.01-62 장비 효과\n"],
  ["    charms: 3,\n", "    charms: 3 + (Number(st.gfx?.charm) || 0), // V.01-62 장비: 시작 부적\n"]
] })
// V.01-62 장비 효과를 사본에도
SOURCE_PATCHES.push({ file: "ui/components/locations/Battle.jsx", edits: [
  ["for (const k of ['fx', 'special', 'trinket'])", "for (const k of ['fx', 'special', 'trinket', 'gfx'])"]
] })
// V.01-62 장비 효과를 읽는다
SOURCE_PATCHES.push({ file: "game/statCalc.js", edits: [
  ["import { equipOf, gearBonus, specialEnhOf, trinketFx, weaponFx } from './items.js'", "import { equipOf, gearBonus, itemOf, specialEnhOf, trinketFx, weaponFx } from './items.js'"]
] })
// V.01-65 4단계 장비는 누군가의 가방에서 빠진다
SOURCE_PATCHES.push({ file: "game/exploreActions.js", edits: [
  ["import { SOMEONES_BAG_ID } from './itemsB17.js'\n", "import { SOMEONES_BAG_ID } from './itemsB17.js'\nimport { SPIRIT_FORGE as __FORGE } from '@story/newSpirits.js' // V.01-65\n"],
  ["  const pool = SOMEONES_BAG_POOL()\n", "  const pool = SOMEONES_BAG_POOL().filter((id) => !__FORGE.has(id)) // V.01-65 4단계(영물 공정) 장비는 가방에서 나오지 않는다\n"]
] })
// V.01-71 물치항 구조 터: 개척 판 위에서 사람을 구한다(rescue.js · RescueField.jsx)
SOURCE_PATCHES.push({ file: "game/huntSites.js", edits: [
  ["__remapHunt(HUNT_SITES, HUNT_PATHS, HUNT_SPECIES) // vC.06", "__registerRescue(HUNT_SITES) // V.01-71 물치항 구조 터(목록에는 세지 않는다)\n__remapHunt(HUNT_SITES, HUNT_PATHS, HUNT_SPECIES) // vC.06"],
  ["import { TRAIL_SPECIES, TRAILS } from './huntTrails.js'", "import { TRAIL_SPECIES, TRAILS } from './huntTrails.js'\nimport { registerRescue as __registerRescue } from '@story/rescue.js'"],
  ["  if (!site) return ['장소 데이터']", "  if (!site) return ['장소 데이터']\n  if (site.region) return [] // V.01-71 구조 터는 재료가 없다"]
] })
SOURCE_PATCHES.push({ file: "game/huntField.js", edits: [
  ["import { equipOf, itemOf } from './items.js'", "import { equipOf, itemOf } from './items.js'\nimport { attemptRescue as __attemptRescue } from '@story/rescue.js'"],
  ["  if ((player.mp || 0) < 10) return { error: '개척에는 의지력 10이 필요하다.' }", "  const __cost = site.cost ?? 10 // V.01-71\n  if ((player.mp || 0) < __cost) return { error: `${site.region ? '구조' : '개척'}에는 의지력 ${__cost}이 필요하다.` }"],
  ["attemptsLeft: HUNT_ATTEMPTS })),", "attemptsLeft: node.tries ?? HUNT_ATTEMPTS })),"],
  ["이동과 채집·수렵 시도는 각각 1턴이다.", "이동과 ${site.region ? '구조' : '채집·수렵 시도'}는 각각 1턴이다."],
  ["mp: player.mp - 10, huntExpedition: session }, logs: [`개척: ${site.name}에 들어섰다. (의지력 -10)`]", "mp: player.mp - __cost, huntExpedition: session }, logs: [`${site.region ? '구조' : '개척'}: ${site.name}에 들어섰다. (의지력 -${__cost})`]"],
  ["  const odds = huntOddsNow(player, node.kind, node.level, stats)\n", "  if (node.rescue || node.boon) return __attemptRescue(player, node, { endTurn, addLog }, now, rng) // V.01-71\n  const odds = huntOddsNow(player, node.kind, node.level, stats)\n"]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/HuntField.jsx", edits: [
  ["useState(() => HUNT_SITES[expedition?.siteId] ?", "useState(() => HUNT_SITES[expedition?.siteId] && !HUNT_SITES[expedition.siteId].region ?"],
  ["    <section className=\"mt-4\" aria-label=\"타일 수렵\">\n", "    <section className=\"mt-4\" aria-label=\"타일 수렵\">\n      {running && HUNT_SITES[expedition.siteId]?.region && <p className=\"mb-3 text-sm text-paper\">물치항 골목에서 사람을 구하는 중이다. <button type=\"button\" className=\"flat-btn text-xs\" onClick={() => { location.hash = `#/go/pioneer/${expedition.siteId}` }}>골목으로 돌아간다</button></p>}\n"]
] })
// V.01-71 개척 조우 안내 문구: 받침 · 영력 없음
SOURCE_PATCHES.push({ file: "ui/components/locations/Battle.jsx", edits: [
  ["{encounter.name}과 마주쳤다</h3>", "{encounter.name}{((c) => c >= 0 && c < 11172 && c % 28 === 0)(String(encounter.name).charCodeAt(String(encounter.name).length - 1) - 0xac00) ? '와' : '과'} 마주쳤다</h3>"],
  ["수렵은 잠시 멈춥니다. 승리하면 영력 20을 얻습니다.</p>}", "{encounter.id === 'haepung' ? '짠바람이 형체를 이루어 길을 막는다. 물리치면 이어서 사람을 구할 수 있다.' : '수렵은 잠시 멈춥니다. 개척에서 만난 요괴는 영력을 주지 않습니다.'}</p>}"]
] })
SOURCE_PATCHES.push({ file: "game/huntField.js", edits: [
  ["finish(player, now, '개척을 종료했다.'), logs: ['개척을 종료했다.']", "finish(player, now, player.huntExpedition.siteId === 'mulchi-alley' ? '골목에서 나왔다.' : '개척을 종료했다.'), logs: [player.huntExpedition.siteId === 'mulchi-alley' ? '골목에서 나왔다.' : '개척을 종료했다.']"],
  ["'행동 가능한 턴을 소진했습니다. 개척을 종료합니다.'", "session.siteId === 'mulchi-alley' ? '물이 더 차오른다. 골목에서 물러났다.' : '행동 가능한 턴을 소진했습니다. 개척을 종료합니다.'"]
] })
// V.01-73 윷놀이: 0에서 빽도 → 19번
SOURCE_PATCHES.push({ file: "game/yut.js", edits: [
  ["else if (pos === 0) return { done: true, finished: true }", "else if (pos === 0) p = 19 // V.01-73 0에서 또 빽도면 19번으로 — 완주는 앞으로 가는 말만\n  else if (pos === '__old') return { done: true, finished: true }"]
] })
// V.01-73 윷놀이: 빽도는 판에 나온 말만 고르게 · 안 되는 까닭을 알림
SOURCE_PATCHES.push({ file: "ui/components/locations/YutGame.jsx", edits: [
  ["    if (startN) groups.push(", "    if (startN && selectedThrow !== -1) groups.push("],
  ["  }, [pieces, myIdx])\n\n  // 칸별로", "  }, [pieces, myIdx, selectedThrow])\n\n  // 칸별로"],
  ["  const apply = (target) => {\n    if (selectedThrow == null) return\n    applyYutThrow(selectedThrow, target === 'start' ? 'start' : Number(target))\n    setSelectedThrow(null)", "  const [note, setNote] = useState('')\n  const apply = async (target) => {\n    if (selectedThrow == null) return\n    const r = await applyYutThrow(selectedThrow, target === 'start' ? 'start' : Number(target))\n    setNote(r?.error ? (r.error === 'no-backdo' ? '대기 중인 말은 빽도로 움직일 수 없다. 판에 나온 말을 고른다.' : '지금은 그렇게 움직일 수 없다. 잠시 뒤 다시 눌러 본다.') : '')\n    setSelectedThrow(null)"],
  ["      {myTurn && phase === 'apply' && (\n        <div className=\"mt-3\">", "      {myTurn && phase === 'apply' && (\n        <div className=\"mt-3\">\n          {note && <p className=\"mb-1 text-xs text-gold\" role=\"alert\">{note}</p>}"],
  ["              <div className=\"mt-1.5 flex flex-wrap gap-1.5\">\n                {myGroups.map(", "              {!myGroups.length && <p className=\"mt-1 text-xs text-paper/60\">판에 나온 말이 없다. 다른 던지기를 먼저 쓴다.</p>}\n              <div className=\"mt-1.5 flex flex-wrap gap-1.5\">\n                {myGroups.map("]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/YutRules.jsx", edits: [
  ["이 판은 2가지를 단순화했다: 업기는 늘 자동이고(따로 고르지 않음), 빽도는 바깥 테두리 위의 말에만 쓸 수 있다(지름길·중앙 위에서는 쓸 수 없음).", "업기는 늘 자동이다(따로 고르지 않음). 빽도는 판에 나온 말이면 어디서든 쓸 수 있고, 업힌 말은 함께 물러난다. 1번에서 빽도면 출발점(0번)에 서고, 거기서 또 빽도가 나오면 19번으로 간다 — 빽도가 아닌 것이 나와야 완주한다. 아직 판에 나오지 않은 말은 잡히지 않는다."]
] })
// V.01-73 루미큐브: 조커는 저절로 자리를 찾는다
SOURCE_PATCHES.push({ file: "game/rummikub.js", edits: [
  ["export function validateMeld(tiles, assign = {}) {\n  const r = resolveTiles(tiles, assign)\n  if (r.some((t) => t.color == null || t.num == null)) return { error: 'need-joker-value' }\n  const g = validateGroup(r)\n  if (g.ok) return { ...g, tiles: r }\n  const run = validateRun(r)\n  if (run.ok) return { ...run, tiles: r }\n  return { error: r.length < 3 ? 'bad-size' : g.error === 'dup-color' || run.error === 'dup-number' ? 'dup' : 'not-a-meld' }\n}\n\n", "export function validateMeld(tiles) {\n  // V.01-73 조커는 무엇인지 고르지 않는다 — 함께 놓인 패를 보고 저절로 빈자리를 채운다(남는 조커는 큰 숫자 쪽부터 잇는다)\n  const jokers = tiles.filter((t) => t.joker), real = tiles.filter((t) => !t.joker)\n  if (!jokers.length) return validatePlain(resolveTiles(tiles))\n  if (tiles.length < 3) return { error: 'bad-size' }\n  if (!real.length) return { error: 'not-a-meld' }\n  const put = (vals) => { let k = 0; return tiles.map((t) => (t.joker ? { ...t, isJoker: true, ...vals[k++] } : { ...t, isJoker: false })) }\n  const tries = []\n  if (real.every((t) => t.num === real[0].num) && new Set(real.map((t) => t.color)).size === real.length && tiles.length <= 4) {\n    const free = COLORS.filter((c) => !real.some((t) => t.color === c))\n    tries.push(put(jokers.map((_, i) => ({ color: free[i], num: real[0].num }))))\n  }\n  if (real.every((t) => t.color === real[0].color) && new Set(real.map((t) => t.num)).size === real.length && tiles.length <= 13) {\n    const nums = real.map((t) => t.num); let lo = Math.min(...nums), hi = Math.max(...nums)\n    const vals = []; for (let n = lo; n <= hi; n++) if (!nums.includes(n)) vals.push(n)\n    if (vals.length <= jokers.length) {\n      while (vals.length < jokers.length) vals.push(hi < 13 ? ++hi : --lo)\n      tries.push(put(vals.map((num) => ({ color: real[0].color, num }))))\n    }\n  }\n  const ok = tries.map(validatePlain).filter((v) => v.ok).sort((a, b) => b.value - a.value)\n  return ok[0] ?? { error: 'not-a-meld' }\n}\nfunction validatePlain(r) {\n  const g = validateGroup(r)\n  if (g.ok) return { ...g, tiles: r }\n  const run = validateRun(r)\n  if (run.ok) return { ...run, tiles: r }\n  return { error: r.length < 3 ? 'bad-size' : g.error === 'dup-color' || run.error === 'dup-number' ? 'dup' : 'not-a-meld' }\n}\n\n"]
] })
// V.01-73 루미큐브: 조커 지정 칸을 없앤다
SOURCE_PATCHES.push({ file: "ui/components/locations/RummikubGame.jsx", edits: [
  ["  // 조커는 테이블에 낼 때 무엇을 대신하는지(색·숫자) 정해야 한다. 한 번 정했거나(이전 턴에 이미 쓰던 값)\n  // jokerAssign 에 골라 둔 값이 있으면 그 값을, 둘 다 없으면 \"아직 못 정함\"으로 본다.\n  const resolveTile = (t) => (t.joker ? { ...t, color: jokerAssign[t.id]?.color ?? t.color, num: jokerAssign[t.id]?.num ?? t.num } : t)\n  const meldUnassignedJokers = (m) => m.tiles.filter((t) => t.joker && resolveTile(t).color == null)\n\n", "  // V.01-73 조커는 고르지 않는다 — 놓인 패를 보고 저절로 정해진 모습(정렬 · 표시용)\n  const shown = (m) => { const v = validateMeld(m.tiles); return v.ok ? v.tiles : m.tiles.map((t) => (t.joker ? { ...t, color: null, num: null } : t)) }\n  const badMeld = (m) => m.tiles.length >= 3 && !validateMeld(m.tiles).ok\n\n"],
  ["    setJokerAssign({})\n    setErr('')\n  }\n\n  const incompleteMeld", "    setErr('')\n  }\n\n  const incompleteMeld"],
  ["  const needsJokerAssign = ws.melds.some((m) => meldUnassignedJokers(m).length > 0)\n", "  const wrongMeld = ws.melds.some(badMeld)\n"],
  ["      assign: Object.fromEntries(m.tiles.filter((t) => t.joker).map((t) => [t.id, { color: resolveTile(t).color, num: resolveTile(t).num }])),\n", ""],
  ["          const unassigned = meldUnassignedJokers(meld)\n", ""],
  ["sortMeldTiles(meld.tiles).map(", "sortMeldTiles(shown(meld)).map("],
  ["미완성</span>}\n              </div>\n              {unassigned.length > 0 && (\n                <div className=\"mt-1 space-y-1\">\n                  {unassigned.map((j) => (\n                    <div key={j.id} className=\"flex items-center gap-2 text-xs text-paper/70\">\n                      <span>조커 →</span>\n                      <select\n                        value={jokerAssign[j.id]?.color ?? ''}\n                        onChange={(e) => setJokerAssign((a) => ({ ...a, [j.id]: { color: e.target.value, num: a[j.id]?.num ?? 1 } }))}\n                        aria-label={`${j.id} 색`}\n                        className=\"rounded-lg bg-shade/50 px-1.5 py-0.5 text-xs text-paper ring-1 ring-edge/20\"\n                      >\n                        <option value=\"\" disabled className=\"bg-ink text-paper\">\n                          색\n                        </option>\n                        {COLORS.map((c) => (\n                          <option key={c} value={c} className=\"bg-ink text-paper\">\n                            {COLOR_LABEL[c]}\n                          </option>\n                        ))}\n                      </select>\n                      <select\n                        value={jokerAssign[j.id]?.num ?? ''}\n                        onChange={(e) => setJokerAssign((a) => ({ ...a, [j.id]: { color: a[j.id]?.color ?? 'red', num: Number(e.target.value) } }))}\n                        aria-label={`${j.id} 숫자`}\n                        className=\"rounded-lg bg-shade/50 px-1.5 py-0.5 text-xs text-paper ring-1 ring-edge/20\"\n                      >\n                        <option value=\"\" disabled className=\"bg-ink text-paper\">\n                          숫자\n                        </option>\n                        {Array.from({ length: 13 }, (_, i) => i + 1).map((n) => (\n                          <option key={n} value={n} className=\"bg-ink text-paper\">\n                            {n}\n                          </option>\n                        ))}\n                      </select>\n                    </div>\n                  ))}\n                </div>\n              )}\n", "미완성</span>}\n                {editable && badMeld(meld) && <span className=\"text-[10px] text-crimson\">이어지지 않는 조합</span>}\n              </div>\n"],
  ["strandedTable || needsJokerAssign}", "strandedTable || wrongMeld}"],
  ["{tile.joker ? (tile.num ?? '★') : tile.num}", "{tile.joker ? '★' : tile.num}"]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/RummikubRules.jsx", edits: [
  ["조커는 어떤 타일도 대신할 수 있다. 낼 때 무엇을 대신하는지(색·숫자) 정해서 낸다.", "조커(★)는 어떤 타일도 대신할 수 있다. 따로 정할 것 없이, 이어지는 숫자나 같은 숫자 사이에 놓으면 빈자리를 저절로 채운다."]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/RummikubGame.jsx", edits: [
  ["import { COLOR_LABEL, COLORS } from '../../../game/rummikub'", "import { COLORS, validateMeld } from '../../../game/rummikub'"],
  ["  const [jokerAssign, setJokerAssign] = useState({})\n", ""],
  ["    setJokerAssign({})\n", ""]
] })
// V.01-73 소지품 50칸
SOURCE_PATCHES.push({ file: "game/inventoryCapacity.js", edits: [
  ["export const INVENTORY_SLOTS = 30", "export const INVENTORY_SLOTS = 50 // V.01-73 30 → 50"]
] })
SOURCE_PATCHES.push({ file: "game/locker.js", edits: [
  ["소지품이 30칸을 넘는다", "소지품이 50칸을 넘는다"]
] })
SOURCE_PATCHES.push({ file: "game/garden.js", edits: [
  ["소지품 30칸이 꽉", "소지품 50칸이 꽉"]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/Garden.jsx", edits: [
  ["소지품 30칸이", "소지품 50칸이"]
] })
SOURCE_PATCHES.push({ file: "ui/components/Market.jsx", edits: [
  ["소지품이 30칸을", "소지품이 50칸을"]
] })
// V.01-73 퀵슬롯: 가방 속 아이템도 꺼내 간다
SOURCE_PATCHES.push({ file: "ui/components/BringPicker.jsx", edits: [
  ["data-bring-go-top><button type=\"button\" onClick={() => onConfirm(sel, psySel)}", "data-bring-go-top><button type=\"button\" onClick={__go}"],
  ["onClick={() => { const r = globalThis.BiryeongBagPull?.(sel); if (r?.error) { setSlotMsg({ text: r.error, error: true }); return } onConfirm(sel, psySel) }}", "onClick={__go}"],
  ["  const togglePsy = (id) =>", "  const __go = () => { const r = globalThis.BiryeongBagPull?.(sel); if (r?.error) { setSlotMsg({ text: r.error, error: true }); return } onConfirm(sel, psySel) } // V.01-73 위 · 아래 단추 모두 가방에서 꺼낸다\n  const togglePsy = (id) =>"]
] })
// V.01-73 가방: 강화 무구 표시 · 눌러서 효과 보기
SOURCE_PATCHES.push({ file: "ui/components/InventoryModal.jsx", edits: [
  ["<span className=\"w-full truncate text-center text-[11px] text-paper\">{it?.name}</span><span className=\"text-[11px] text-gold\">×{st.quantity}</span></button></li> })}", "<span className=\"w-full truncate text-center text-[11px] text-paper\">{displayName(it)}</span><span className=\"text-[11px] text-gold\">{it?.slot === 'weapon' ? (enhTotal(player, st.id) > 0 ? `+${enhTotal(player, st.id)}` : '무구') : `×${st.quantity}`}</span></button></li> })}"],
  ["data-bag-take>\n                  <span className=\"mr-auto text-paper\">{itemOf(bagPick.id)?.name} (가방에 {contents[bagPick.id]}개)</span>", "data-bag-take>\n                  {/* V.01-73 가방에서도 누르면 효과를 본다(무구는 강화 · 특수 강화까지) */}\n                  {(() => { const it = itemOf(bagPick.id); const sp = specialEnhOf(player, bagPick.id); return <div className=\"mb-1 w-full rounded-lg border border-gold/40 bg-shade/40 p-3 text-left\" data-bag-info={bagPick.id}>\n                    <p className=\"flex items-center gap-2 font-serif text-sm text-paper\"><ItemIcon item={it} size={32} className=\"shrink-0\" /><span>{displayName(it)}{it?.slot === 'weapon' && enhTotal(player, it.id) > 0 ? <b className=\"ml-1 text-gold\">+{enhTotal(player, it.id)}</b> : null}</span></p>\n                    <p className=\"mt-1.5 flex flex-wrap gap-1\">{(it?.tags ?? []).map((t) => <span key={t} className=\"rounded-full border border-edge/25 px-1.5 py-px text-[10px] text-paper/60\">{t}</span>)}</p>\n                    <p className=\"mt-1.5 text-xs leading-relaxed text-gold\">효과 · {it?.effectText || '별도 사용 효과 없음'}</p>\n                    {it?.slot === 'weapon' && enhTotal(player, it.id) > 0 && <p className=\"mt-1 text-[11px] text-paper/75\">강화 · {ENH_STATS.filter((s) => enhLevel(player, it.id, s) > 0).map((s) => `${STAT_META[s].label} +${enhLevel(player, it.id, s)}`).join(' · ')}</p>}\n                    {sp && <p className=\"mt-1 text-[11px] text-paper/75\">특수 강화 · {sp.displayTitle ?? sp.title} — {sp.effect}</p>}\n                    {it?.desc && <p className=\"mt-1 text-[11px] leading-relaxed text-paper/60\">{it.desc}</p>}\n                  </div> })()}\n                  <span className=\"mr-auto text-paper\">{displayName(itemOf(bagPick.id))} (가방에 {contents[bagPick.id]}개)</span>"],
  ["ownedItems, specialTitleOf } from '../../game/items'", "ownedItems, specialEnhOf, specialTitleOf } from '../../game/items'"]
] })
// V.01-73 제작법: 만들어 본 것 표식 · 즐겨찾기
SOURCE_PATCHES.push({ file: "ui/components/RecipeBook.jsx", edits: [
  ["import { itemMatches } from '../../game/itemSearch'", "import { itemMatches } from '../../game/itemSearch'\nimport { madeBefore } from '../../game/freeCraft'\nimport { useRecipeFav } from '@story/PsySearch.jsx'"],
  ["  const [rq, setRq] = useState('')", "  const [rq, setRq] = useState('')\n  const [fav, toggleFav] = useRecipeFav(player)\n  const [onlyFav, setOnlyFav] = useState(false) // V.01-73 즐겨찾기만"],
  ["    .filter(({ r }) => !rq ||", "    .filter(({ r }) => !onlyFav || fav.has(r.id))\n    .filter(({ r }) => !rq ||"],
  ["(b.lv ?? 1e9) : 0) || byName(a, b))", "(b.lv ?? 1e9) : 0) || byName(a, b))\n  const madeN = listed.filter(({ r }) => madeBefore(player, r.id)).length"],
  [">가나다순으로 보기</button>", ">가나다순으로 보기</button>\n        <button type=\"button\" aria-pressed={onlyFav} data-recipe-only-fav onClick={() => setOnlyFav((v) => !v)} className={`flat-chip border px-3 py-1 text-xs ${onlyFav ? 'border-gold/60 text-gold' : 'border-edge/25 text-paper/70'}`}>★ 즐겨찾기 ({listed.filter(({ r }) => fav.has(r.id)).length})</button>"],
  ["<span className=\"text-paper/45\">({rows.length}개)</span>", "<span className=\"text-paper/45\">({rows.length}개 · 만들어 본 것 {madeN}/{listed.length})</span>"],
  ["{onlyCan ? '지금 가진 재료로", "{onlyFav && !fav.size ? '별표(☆)를 누른 제작법이 여기에 모인다.' : onlyCan ? '지금 가진 재료로"],
  ["<p className=\"font-serif text-base text-paper\">{out.name}</p>", "<p className=\"flex flex-wrap items-center gap-1.5 font-serif text-base text-paper\"><button type=\"button\" data-recipe-fav={r.id} aria-pressed={fav.has(r.id)} aria-label={`${out.name} 즐겨찾기${fav.has(r.id) ? ' 빼기' : ''}`} onClick={() => toggleFav(r.id)} className={`-ml-1 px-1 text-lg leading-none ${fav.has(r.id) ? 'text-gold' : 'text-paper/40'}`}>{fav.has(r.id) ? '★' : '☆'}</button>{out.name}{madeBefore(player, r.id) && <span className=\"rounded-full px-2 py-0.5 font-sans text-[10px] font-bold\" style={{ background: '#2f7d52', color: '#fff' }} data-recipe-made>만들어 본 것!</span>}</p>"]
] })
// V.01-73 공작소 · 조리실: 가방은 골라서 연다
SOURCE_PATCHES.push({ file: "ui/components/CraftBench.jsx", edits: [
  ["      {/* V.01-34 가방 속 재료도 여기서 본다 — 누르면 그 물건을 가방에서 모두 꺼내 소지품으로 */}\n      {(() => {\n        const inBag = {}\n        for (const c of (player.bags ?? []).slice(0, Math.max(0, Math.floor(Number(player.inventory?.bag) || 0)))) for (const [id, n] of Object.entries(c && typeof c === 'object' ? c : {})) if (n > 0 && itemOf(id)) inBag[id] = (inBag[id] || 0) + n\n        const ids = Object.keys(inBag)\n        if (!ids.length) return null\n        return <>\n          <p className=\"mt-4 text-[10px] tracking-[0.25em] text-paper/50\">가방 속 <span className=\"tracking-normal text-paper/40\">— 누르면 소지품으로 꺼낸다</span></p>\n          <div className=\"mt-2 grid grid-cols-5 gap-2 sm:grid-cols-6\" role=\"list\" aria-label=\"가방 속 물건\" data-bench-bag>\n            {ids.map((id) => { const it = itemOf(id); return (\n              <button key={id} type=\"button\" role=\"listitem\" data-bench-bag-item={id} title={`${it.name} ${inBag[id]}개 — 누르면 가방에서 꺼낸다`}\n                onClick={() => { const r = globalThis.BiryeongBagPull?.({ [id]: (player.inventory?.[id] || 0) + inBag[id] }, '제작하려고'); if (r?.error) setMsg({ error: true, text: r.error }) }}\n                className=\"relative flex aspect-square flex-col items-center justify-center rounded-xl border border-dashed border-edge/25 bg-edge/[0.03] hover:border-gold/50\">\n                <ItemIcon item={it} size={28} />\n                <span className=\"mt-0.5 max-w-full truncate px-1 text-[10px] text-paper/60\">{it.name}</span>\n                <span className=\"absolute top-1 right-1.5 text-[10px] text-paper/55\">{inBag[id]}</span>\n              </button>) })}\n          </div>\n        </>\n      })()}\n", "      {/* V.01-73 가방은 접혀 있고, 고른 가방 하나만 연다(모두 한꺼번에 그리지 않는다). 누르면 가진 만큼 소지품으로 꺼낸다 */}\n      {bagCount(player) > 0 && <div data-bench-bags>\n        <p className=\"mt-4 text-[10px] tracking-[0.25em] text-paper/50\">가방 <span className=\"tracking-normal text-paper/40\">— 열어 볼 가방을 고른다</span></p>\n        <div className=\"mt-1.5 flex flex-wrap gap-1.5\">\n          {Array.from({ length: bagCount(player) }, (_, i) => <button key={i} type=\"button\" data-bench-bag-open={i} aria-expanded={bagOpen === i} onClick={() => setBagOpen((o) => (o === i ? null : i))} className={`flat-chip border px-2.5 py-1 text-xs ${bagOpen === i ? 'border-gold/60 text-gold' : 'border-edge/25 text-paper/75'}`}>{bagOpen === i ? '▾' : '▸'} 가방 {i + 1}{bagName(player, i) ? ` #${bagName(player, i)}` : ''} <span className=\"text-paper/45\">{Object.values(bagContents(player, i)).filter((n) => n > 0).length}종</span></button>)}\n        </div>\n        {bagOpen != null && bagOpen < bagCount(player) && (() => {\n          const c = bagContents(player, bagOpen), ids = Object.keys(c).filter((id) => c[id] > 0 && itemOf(id))\n          if (!ids.length) return <p className=\"mt-2 text-xs text-paper/50\">비어 있다.</p>\n          return <>\n            <p className=\"mt-1.5 text-[11px] text-paper/45\">누르면 소지품으로 꺼낸다.</p>\n            <div className=\"mt-1.5 grid grid-cols-5 gap-2 sm:grid-cols-6\" role=\"list\" aria-label={`가방 ${bagOpen + 1} 속 물건`} data-bench-bag>\n              {ids.map((id) => { const it = itemOf(id); return (\n                <button key={id} type=\"button\" role=\"listitem\" data-bench-bag-item={id} title={`${it.name} ${c[id]}개 — 누르면 가방에서 꺼낸다`}\n                  onClick={() => { const r = globalThis.BiryeongBagPull?.({ [id]: (player.inventory?.[id] || 0) + c[id] }, '제작하려고'); if (r?.error) setMsg({ error: true, text: r.error }) }}\n                  className=\"relative flex aspect-square flex-col items-center justify-center rounded-xl border border-dashed border-edge/25 bg-edge/[0.03] hover:border-gold/50\">\n                  <ItemIcon item={it} size={28} />\n                  <span className=\"mt-0.5 max-w-full truncate px-1 text-[10px] text-paper/60\">{it.name}</span>\n                  <span className=\"absolute top-1 right-1.5 text-[10px] text-paper/55\">{c[id]}</span>\n                </button>) })}\n            </div>\n          </>\n        })()}\n      </div>}\n"],
  ["  const [knownOpen, setKnownOpen] = useState(false)", "  const [bagOpen, setBagOpen] = useState(null) // V.01-73 열어 둔 가방 번호(처음에는 모두 접혀 있다)\n  const [knownOpen, setKnownOpen] = useState(false)"],
  ["import { BENCH_SLOTS, benchPreview", "import { bagContents, bagCount, bagName } from '../../game/bag'\nimport { BENCH_SLOTS, benchPreview"]
] })
// V.01-73 영력결계: [사용하기] · [사용하지 않기] 두 단추로 바로 정한다
SOURCE_PATCHES.push({ file: "ui/components/PassivePicker.jsx", edits: [
  ["<p className=\"mt-1 text-xs text-paper/65\">이번 전투에서 상시 발동할지 고른다. 끄면 그 영능력이 없는 것처럼 싸운다.</p>", "<p className=\"mt-1 text-sm text-paper/80\">이번 전투에서 쓸지 고르면 바로 정해진다.</p>"],
  ["            <div className=\"mt-2 flex gap-2\" role=\"group\" aria-label={`${p.label} 사용 여부`}>\n              <button type=\"button\" aria-pressed={!isOff} onClick={() => onChange(off.filter((x) => x !== p.id))} className={`flat-btn justify-center text-xs ${!isOff ? 'bg-gold-fill text-ink' : ''}`}>사용한다</button>\n              <button type=\"button\" aria-pressed={isOff} onClick={() => onChange([...new Set([...off, p.id])])} className={`flat-btn justify-center text-xs ${isOff ? 'bg-gold-fill text-ink' : ''}`}>효과 끄기</button>\n            </div>\n", ""],
  ["          const isOff = off.includes(p.id)\n", ""],
  ["      <div className=\"mt-4 flex justify-center gap-2\">\n        <button type=\"button\" onClick={onConfirm} className=\"flat-btn flat-btn-fight justify-center\">전투 시작</button>\n        <button type=\"button\" onClick={onCancel} className=\"flat-btn justify-center\">취소</button>\n      </div>\n", "      <div className=\"mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2\" data-passive-choice>\n        <button type=\"button\" data-passive-yes className=\"yn-btn yn-yes\" onClick={() => { onChange?.([]); onConfirm?.([]) }}>사용하기</button>\n        <button type=\"button\" data-passive-no className=\"yn-btn yn-no\" onClick={() => { const next = list.map((p) => p.id); onChange?.(next); onConfirm?.(next) }}>사용하지 않기</button>\n      </div>\n"]
] })
// V.01-73 매화 패는 전투 밖에서도 의지력 상한 150 — 전투 안에서 따로 세지 않는다
SOURCE_PATCHES.push({ file: "ui/components/locations/Battle.jsx", edits: [
  ["  const confirmPassives = () => {", "  const confirmPassives = (next) => {"],
  ["    passiveOffRef.current = passiveOff\n    if (pick)", "    passiveOffRef.current = Array.isArray(next) ? next : passiveOff\n    if (pick)"],
  ["onClick={() => survive(true)} className=\"flat-btn justify-center\"", "onClick={() => survive(true)} className=\"yn-btn yn-yes\""],
  ["onClick={() => survive(false)} className=\"flat-btn justify-center !bg-crimson\"", "onClick={() => survive(false)} className=\"yn-btn yn-no\""],
  ["className={`flat-btn mt-2 justify-center disabled:opacity-40 ${buffArmed ? 'bg-gold-fill text-ink' : ''}`}", "className={`yn-btn mt-2 disabled:opacity-40 ${buffArmed ? 'yn-yes' : 'yn-off'}`}"],
  ["buffArmed ? '켜짐 (끄기)' : `켜기 (의지력", "buffArmed ? '✔ 켜짐 — 누르면 끈다' : `꺼짐 — 누르면 켠다 (의지력"],
  ["  if (!(stats.special === 'plum' && fightingRef.current)) mpRef.current = mp //", "  mpRef.current = mp //"],
  ["      if (!(stats.special === 'plum' && fightingRef.current)) onMp?.(delta)", "      onMp?.(delta)"],
  ["    if (stats.special === 'plum' && (itemFx.effect?.plumMp > 0 || itemFx.effect?.plumMpFull)) { const __b = Math.floor(mpRef.current); mpRef.current = itemFx.effect.plumMpFull ? 150 : Math.min(150, mpRef.current + itemFx.effect.plumMp); r.events.push({ kind: 'info', text: `✦ ${itemFx.name}! 매화의 의지력 +${Math.floor(mpRef.current) - __b}.` }) } // V.01-61 매화: 아이템 의지력이 판 안으로", ""],
  ["mpRef.current = stats.special === 'plum' ? 150 : mpProp.current", "mpRef.current = mpProp.current"],
  ["{Math.floor(stats.special === 'plum' && phase === 'fight' ? mpRef.current : mp)} · {stats.special === 'plum' ? '매화의 전투 의지력 한도 150 · ' : ''}돌발", "{Math.floor(mp)} · 돌발"]
] })
SOURCE_PATCHES.push({ file: "game/mbattle.js", edits: [
  ["    mp: special === 'plum' ? 150 : Math.floor(", "    mp: Math.floor("],
  ["    mpMax: special === 'plum' ? 150 : Math.floor(", "    mpMax: Math.floor("]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/MultiBattle.jsx", edits: [
  ["      {stats.special === 'plum' && <p className=\"mt-1 text-[11px] text-gold\">매화의 효과 · 이 전투에서 사용할 수 있는 의지력 150</p>}\n", ""],
  ["onClick={() => onSurvive(true)} disabled={have < 2} className=\"flat-btn justify-center disabled:opacity-40\"", "onClick={() => onSurvive(true)} disabled={have < 2} className=\"yn-btn yn-yes disabled:opacity-40\""],
  ["onClick={() => onSurvive(false)} className=\"flat-btn justify-center !bg-crimson\"", "onClick={() => onSurvive(false)} className=\"yn-btn yn-no\""],
  ["className={`flat-btn mt-2 justify-center disabled:opacity-40 ${buffArmed ? 'bg-gold-fill text-ink' : ''}`}", "className={`yn-btn mt-2 disabled:opacity-40 ${buffArmed ? 'yn-yes' : 'yn-off'}`}"],
  ["buffArmed ? '켜짐 (끄기)' : `켜기 (의지력", "buffArmed ? '✔ 켜짐 — 누르면 끈다' : `꺼짐 — 누르면 켠다 (의지력"],
  ["className=\"flat-btn !py-1 text-xs !bg-crimson\" onClick={() => { setFleeAsk(false); onFlee() }}", "className=\"yn-btn yn-no !py-1 !text-xs\" onClick={() => { setFleeAsk(false); onFlee() }}"]
] })
// V.01-73 같은 화투패를 다른 무구에도 바를 수 있다(한 무구에는 하나)
SOURCE_PATCHES.push({ file: "game/items.js", edits: [
  ["'전투 중 사용할 수 있는 의지력이 150이 된다.'", "'착용하는 동안 의지력 상한이 150이 된다(전투 밖에서도). 벗으면 100으로 돌아온다.'"],
  ["effect: '전투 중 의지력 150'", "effect: '착용하는 동안 의지력 상한 150(전투 밖에서도)'"],
  ["  if (Object.values(player.weaponSpecial ?? {}).includes(specialId)) return { error: '동일한 특수 강화는 중복해서 붙일 수 없다.' }\n", ""]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/Armory.jsx", edits: [
  ["const duplicate = Object.values(player.weaponSpecial ?? {}).includes(sp.id);", "const duplicate = false; // V.01-73 다른 무구에 같은 패가 있어도 된다\n                       "]
] })
// V.01-73 장비 세트 저장 3칸
SOURCE_PATCHES.push({ file: "ui/components/InventoryModal.jsx", edits: [
  ["onUse, onDiscard, onEquip, onUnequip,", "onUse, onDiscard, onEquip, onUnequip, onGearSet,"],
  ["          <p className=\"mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tracking-widest text-paper/55\"><span>가진 물건</span>", "          {/* V.01-73 장비 세트 저장 3칸 */}\n          {onGearSet && <div className=\"mt-3\" data-gear-sets>\n            <p className=\"text-[11px] tracking-widest text-paper/55\">장비 세트 <span className=\"tracking-normal text-paper/40\">· 자주 쓰는 차림을 저장해 두고 한 번에 갈아입는다</span></p>\n            <ul className=\"mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3\">\n              {[0, 1, 2].map((i) => { const set = player.gearSets?.[i]; const names = set ? ['weapon', 'body', 'trinket'].map((k) => set[k] && `${displayName(itemOf(set[k]))}${k === 'weapon' && enhTotal(player, set[k]) > 0 ? ` +${enhTotal(player, set[k])}` : ''}`).filter(Boolean) : []; return (\n                <li key={i} data-gear-set={i + 1} className=\"flex flex-col rounded-xl border border-edge/20 bg-shade/20 p-2\">\n                  <p className=\"text-[11px] text-gold\">{i + 1}번 세트</p>\n                  <p className=\"min-h-8 flex-1 text-[11px] leading-relaxed text-paper/75\">{set ? names.join(' · ') || '맨몸' : '비어 있음'}</p>\n                  <div className=\"mt-1 flex gap-1\">\n                    <button type=\"button\" disabled={inBattle || !set} onClick={() => setGearMsg(onGearSet('wear', i))} className=\"flat-btn flex-1 justify-center !px-1 !py-1 text-[11px] disabled:opacity-40\" data-gear-wear>입기</button>\n                    <button type=\"button\" disabled={inBattle} onClick={() => { if (set && !window.confirm(`${i + 1}번 세트를 지금 차림으로 바꿔 저장할까요?`)) return; setGearMsg(onGearSet('save', i)) }} className=\"flat-btn-ghost flex-1 justify-center !px-1 !py-1 text-[11px] disabled:opacity-40\" data-gear-save>저장</button>\n                  </div>\n                </li>) })}\n            </ul>\n            {gearMsg && <p role=\"status\" className={`mt-1 text-[11px] ${gearMsg.error ? 'text-crimson' : 'text-gold'}`}>{gearMsg.error || gearMsg.ok}</p>}\n          </div>}\n          <p className=\"mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tracking-widest text-paper/55\"><span>가진 물건</span>"],
  ["  const [bagOpen, setBagOpen] = useState(null)", "  const [gearMsg, setGearMsg] = useState(null)\n  const [bagOpen, setBagOpen] = useState(null)"]
] })
// V.01-73 스며드는 피해를 상대 상태 칩으로 보인다
SOURCE_PATCHES.push({ file: "game/battle.js", edits: [
  ["  if (es.shield > 0) out.push({ key: 'shield',", "  // V.01-73 내가 상대에게 건 스며드는 피해\n  if (Array.isArray(es.bryDot) && es.bryDot.length) out.push({ key: 'bryDot', label: `스며든 저주 ${es.bryDot.length}턴`, desc: `상대 차례가 올 때마다 ${es.bryDot.join(' · ')} 피해(이 피해로는 쓰러지지 않는다).` })\n  if (es.bryPoison) out.push({ key: 'bryPoison', label: `독 ${es.bryPoison.s}겹`, desc: `상대 차례마다 ${es.bryPoison.d * es.bryPoison.s} 피해.` })\n  if (es.bryPlague2) out.push({ key: 'bryPlague2', label: '역병', desc: `${es.bryPlague2.every}턴마다 피해가 커진다.` })\n  if (es.bryNuke) out.push({ key: 'bryNuke', label: `메마른 바람 ${es.bryNuke.t}턴`, desc: `${es.bryNuke.d} 피해가 다가온다.` })\n  if (es.bryStomp) out.push({ key: 'bryStomp', label: `들어 올린 발 ${es.bryStomp.t}턴`, desc: `${es.bryStomp.d} 피해로 내리찍는다.` })\n  if (es.shield > 0) out.push({ key: 'shield',"]
] })
// V.01-73 붉은여우 부적: 일행 한 사람의 영능력 하나를 골라 그 전투 동안 쓴다
SOURCE_PATCHES.push({ file: "game/mbattle.js", edits: [
  ["  const t = mb.members.find((x) => x.id === (targetId || id))\n  if (!m || !t || m.status !== 'alive' || mb.phase !== 'input')", "  const __fox = item?.effect?.borrowPsychic ? /^psy:(.+):([a-z0-9-]+)$/.exec(String(targetId || '')) : null // V.01-73 붉은여우 부적: 누구의 무엇을\n  const t = __fox ? m : mb.members.find((x) => x.id === (targetId || id))\n  if (!m || !t || m.status !== 'alive' || mb.phase !== 'input')"],
  ["    if (!mb.members.some((x) => x.id !== m.id && x.status === 'alive' && x.psychics?.length)) return { error: '영능력을 빌릴 일행이 없다.' }\n    m.borrowPsychic = (m.borrowPsychic || 0) + e.borrowPsychic\n    addLog(mb, [{ kind: 'info', text: `${m.name}의 붉은여우 부적! 이번 전투에서 일행의 영능력을 한 번 빌려 쓸 수 있다.` }], m.id)\n", "    if (m.usedItems.includes(item.id)) return { error: 'already' }\n    const lender = __fox && mb.members.find((x) => x.id === __fox[1] && x.id !== m.id && x.status === 'alive')\n    if (!lender) return { error: '영능력을 빌릴 일행을 고른다.' }\n    if (!lendableOf(mb, lender).includes(__fox[2])) return { error: '그 일행이 이번 전투에 지니지 않은 영능력이다.' }\n    m.foxPsychics = [...new Set([...(m.foxPsychics || []), __fox[2]])]\n    addLog(mb, [{ kind: 'info', text: `${m.name}의 붉은여우 부적! ${lender.name}의 영능력 「${__PSY.find((p) => p.id === __fox[2])?.label ?? __fox[2]}」을(를) 이번 전투 동안 함께 쓴다.` }], m.id)\n"],
  ["function useItemCore(mb, id, item, targetId) {", "/** V.01-73 이 사람이 이번 전투에 지닌 영능력(보스전은 가져온 것만) — 상시 능력 · 모두가 가진 것은 뺀다 */\nexport const lendableOf = (mb, x) => (((mb.enemy?.boss || mb.enemy?.bringLimit) && Array.isArray(x.psychicBring)) ? x.psychicBring : (x.psychics || [])).filter((id) => { const p = __PSY.find((q) => q.id === id); return p && p.use !== false && !p.default && !p.toggle && !p.k?.bossPassive })\nfunction useItemCore(mb, id, item, targetId) {"],
  ["m.borrowedPsychic !== act.psychic && !((m.borrowPsychic || 0) > 0 && mb.members.some((x) => x.id !== m.id && x.status === 'alive' && (x.psychics || []).includes(act.psychic)))) return {error:'not-owned'}", "m.borrowedPsychic !== act.psychic && !(m.foxPsychics || []).includes(act.psychic)) return {error:'not-owned'}"],
  ["const __borrow = a === 'psychic' && (m.borrowPsychic || 0) > 0 && !(m.psychics || []).includes(act.psychic) && mb.members.some((x) => x.id !== m.id && x.status === 'alive' && (x.psychics || []).includes(act.psychic))", "const __borrow = a === 'psychic' && (m.foxPsychics || []).includes(act.psychic)"],
  ["!m.psychicBring.includes(act.psychic) && !((m.borrowPsychic || 0) > 0 && !(m.psychics || []).includes(act.psychic))) return", "!m.psychicBring.includes(act.psychic) && !__borrow && m.borrowedPsychic !== act.psychic) return"],
  ["  if (__borrow) { m.borrowPsychic -= 1; m.act.borrowed = true; addLog(mb, [{ kind: 'info', text: `[${m.name}] 일행의 영능력을 빌려 쓴다.` }], m.id) }\n", ""],
  ["      borrowedPsychic: m.borrowedPsychic||null,\n", "      borrowedPsychic: m.borrowedPsychic||null,\n      foxPsychics: m.foxPsychics || [], lend: lendableOf(mb, m), // V.01-73 붉은여우 부적\n"]
] })
SOURCE_PATCHES.push({ file: "ui/components/locations/MultiBattle.jsx", edits: [
  ["...(me?.borrowedPsychic?[me.borrowedPsychic]:[])]).filter(p=>(p.default || p.id===me?.borrowedPsychic ||", "...(me?.borrowedPsychic?[me.borrowedPsychic]:[]),...(me?.foxPsychics||[])]).filter(p=>(p.default || p.id===me?.borrowedPsychic || me?.foxPsychics?.includes(p.id) ||"],
  ["                    <p className=\"text-sm text-paper\">{s.label}</p>\n                    <p className=\"text-[11px] text-paper/60\">{s.note}</p>", "                    <p className=\"text-sm text-paper\">{s.label}{me?.foxPsychics?.includes(s.id) && !(psychics || []).includes(s.id) ? <span className=\"ml-1 text-[10px] text-gold\">붉은여우 부적으로 빌림</span> : null}</p>\n                    <p className=\"text-[11px] text-paper/60\">{s.note}</p>"]
] })
SOURCE_PATCHES.push({ file: "ui/components/InventoryModal.jsx", edits: [
  ["<div className=\"mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-edge/15 pt-3 text-xs\" data-bag-take>", "<div className=\"sticky bottom-[-1rem] z-10 mt-3 flex max-h-[60vh] flex-wrap items-center justify-end gap-2 overflow-y-auto rounded-xl border border-gold/50 p-3 text-xs shadow-2xl\" style={{ background: 'var(--c-ink)' }} data-bag-take>"],
  ["<ul className=\"mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3\">\n              {[0, 1, 2]", "<ul className=\"mt-1.5 grid grid-cols-3 gap-1.5\">\n              {[0, 1, 2]"],
  ["<div className=\"mt-1 flex gap-1\">\n                    <button type=\"button\" disabled={inBattle || !set}", "<div className=\"mt-1 flex flex-wrap gap-1\">\n                    <button type=\"button\" disabled={inBattle || !set}"]
] })
// V.01-74 최상위 개척 터
SOURCE_PATCHES.push({ file: "game/huntSites.js", edits: [
  ["__remapHunt(HUNT_SITES, HUNT_PATHS, HUNT_SPECIES) // vC.06", "__remapHunt(HUNT_SITES, HUNT_PATHS, HUNT_SPECIES)\n__addTopSite(HUNT_SITES, HUNT_PATHS, HUNT_SPECIES, { point, routeOf, ghost: bestiaryGhost }) // V.01-74 하늘못 벼랑\n// vC.06"],
  ["import { remapHuntSites as __remapHunt } from '@story/huntLevels.js'", "import { remapHuntSites as __remapHunt } from '@story/huntLevels.js'\nimport { addTopSite as __addTopSite } from '@story/topSite.js'"]
] })
// V.01-74 피해 줄이기 글
SOURCE_PATCHES.push({ file: "game/battleItems.js", edits: [
  ["${effect.dmgCut <= 0.5 ? '절반으로' : '1/3 줄어든다'}", "${effect.dmgCut === 0.5 ? '절반이 된다' : `${Math.round((1 - effect.dmgCut) * 100)}% 줄어든다`}"]
] })
// V.01-74 피해 줄이기 글
SOURCE_PATCHES.push({ file: "game/mbattle.js", edits: [
  ["${e.dmgCut <= 0.5 ? '절반으로' : '1/3 줄어든다'}", "${e.dmgCut === 0.5 ? '절반이 된다' : `${Math.round((1 - e.dmgCut) * 100)}% 줄어든다`}"]
] })
// V.01-76 [기숙사] 문 · 방 꾸미기
SOURCE_PATCHES.push({ file: "ui/components/locations/Dormitory.jsx", edits: [
  ["{[['sleep', '휴식'], ['train', '수련'], ['decorate', '기숙사 꾸미기']]", "{[['decorate', '기숙사 꾸미기'], ['sleep', '휴식'], ['train', '수련']]"],
  ["<div className=\"ink-panel rounded-xl p-6 text-sm text-paper/70\">기숙사 꾸미기는 준비 중입니다.</div>", "<><DormRoom sleeping={sleeping} training={training} /><DormDoor /></>"],
  ["if (view === 'my-room') return <section><h2 className=\"font-serif text-2xl text-gold\">내 기숙사</h2>", "if (view === 'my-room' && door === 'hall') return <section><h2 className=\"font-serif text-2xl text-gold\">다른 기숙사 구경하기</h2>{doors}<div className=\"mt-4\"><DormHall key={visit} go={visit} /></div></section>\n  if (view === 'my-room') return <section><h2 className=\"font-serif text-2xl text-gold\">내 기숙사</h2>{doors}"],
  ["  const [roomTab, setRoomTab] = useState('sleep')\n", "  const [roomTab, setRoomTab] = useState(training ? 'train' : sleeping ? 'sleep' : 'decorate')\n  // V.01-76 [기숙사] 문: 내 기숙사 · 다른 기숙사 구경하기\n  const [door, setDoor] = useState(() => (globalThis.__BRY_DORM_VISIT ? 'hall' : 'mine')), [visit, setVisit] = useState(() => { const v = globalThis.__BRY_DORM_VISIT || ''; globalThis.__BRY_DORM_VISIT = ''; return v })\n  useEffect(() => { const f = () => { const v = globalThis.__BRY_DORM_VISIT; if (v) { globalThis.__BRY_DORM_VISIT = ''; setVisit(v); setDoor('hall') } }; window.addEventListener('biryeong:dorm-visit', f); return () => window.removeEventListener('biryeong:dorm-visit', f) }, [])\n  const doors = <div className=\"mt-3 flex flex-wrap gap-2\" data-dorm-doors>{[['mine', '내 기숙사'], ['hall', '다른 기숙사 구경하기']].map(([id, label]) => <button type=\"button\" key={id} aria-pressed={door === id} onClick={() => { setVisit(''); setDoor(id) }} className={door === id ? 'flat-btn' : 'flat-btn-ghost'}>{label}</button>)}</div>\n"],
  ["import LocationIntro from '../LocationIntro'\n", "import LocationIntro from '../LocationIntro'\nimport DormRoom, { DormDoor, DormHall } from '@story/DormRoom.jsx' // V.01-76\n"]
] })
// V.01-76 [기숙사] 문
SOURCE_PATCHES.push({ file: "game/activities.js", edits: [
  ["{ id: 'my-room', label: '내 기숙사',", "{ id: 'my-room', label: '기숙사',"]
] })
// V.01-76 #가구
SOURCE_PATCHES.push({ file: "game/itemSearch.js", edits: [
  ["'#개척', '#텃밭',", "'#개척', '#가구', '#텃밭',"]
] })
// V.01-76 가구
SOURCE_PATCHES.push({ file: "game/items.js", edits: [
  ["  if (item.kind === 'tool' && !item.effect?.gardenSpeed", "  if (item.deco) return { ok: false, why: '가구다. 생활관 → 기숙사 → 내 기숙사 → [고치기]에서 놓는다' } // V.01-76\n  if (item.kind === 'tool' && !item.effect?.gardenSpeed"]
] })
