// 비령 V.01-24 — 패 놀이터 단체 게임(오목 · 윷놀이 · 루미큐브 · 요트 다이스)을 비령 서버(Supabase)에 잇는다.
//
// 판 하나 = biryeong_private.board_games 한 줄. 규칙 판정은 두는 사람의 화면이 하고(보관고의 순수 규칙 파일 그대로),
// 서버는 판 번호(version)가 맞을 때만 새 판을 받는다 — 두 사람이 동시에 두면 늦은 쪽은 최신 판을 다시 받아 한 번 더 시도한다.
// 일행(파티)은 「도깨비들의 터」의 지금 일행(window.BiryeongParty.room)을 그대로 쓴다.
// 화면(OmokGame · YutGame · RummikubGame · YachtGame)은 ui/adapters/online.js 를 통해 이 파일의 상태 · 함수를 쓴다.
import { emptyBoard, placeStone, OMOK_SIZE } from '../../vault/modules/game/omok.js'
import { rollYut, walk, resumeWalk, branchOptions, START, DONE } from '../../vault/modules/game/yut.js'
import { freshDeck, shuffle, validateMeld, FIRST_MELD_MIN } from '../../vault/modules/game/rummikub.js'
import { rollDice, scoreFor, totalScore, isFull, isCategory } from '../../vault/modules/game/yacht.js'

const KINDS = ['omok', 'yut', 'rummi', 'yacht']
const NAME = { omok: '오목', yut: '윷놀이', rummi: '루미큐브', yacht: '요트 다이스' }
const Auth = () => globalThis.BiryeongAuth
const live = () => !!(Auth()?.call && Auth()?.token?.())
const myId = () => Auth()?.user?.()?.username || Auth()?.session?.() || ''

const BASE = {
  status: 'offline', me: null, online: [], history: { rp: [], talk: [], party: [] }, unread: { rp: 0, talk: 0, party: 0 },
  party: null, invite: null, notices: [], mb: null, mbInvite: null, mbLobby: null, mailUnread: 0, mailTick: 0, bgmPlaylist: [],
  editReq: null, editResult: null, club: null,
  omok: null, omokInvite: null, yut: null, yutInvite: null, yutLobby: null, rummi: null, rummiInvite: null, rummiLobby: null, yacht: null, yachtInvite: null, yachtLobby: null,
}
let state = { ...BASE }
let raw = {} // kind → 지금 보고 있는 판(서버에서 받은 그대로)
const listeners = new Set()
const emit = () => { for (const f of listeners) f() }
export const subscribe = (f) => { listeners.add(f); kick(); return () => listeners.delete(f) }
export const getState = () => state

/* ── 서버 ── */
const call = async (name, args) => { try { return await Auth().call(name, args) } catch (e) { return { ok: false, error: e?.code || 'error', message: e?.message } } }

/* ── 보기(화면이 바라는 모양) ── */
const idxOf = (g, id = myId()) => (g.players || []).findIndex((p) => p.id === id)
function view(g) {
  const s = g.state || {}, base = { gid: g.id, players: g.players }
  if (g.kind === 'omok') return { ...base, size: s.size, board: s.board, turn: s.turn, winner: s.winner ?? null, win: s.win ?? null }
  if (g.kind === 'yut') return { ...base, pieces: s.pieces, left: s.left || [], turn: s.turn, phase: s.phase, throws: s.throws || [], pendingBranch: s.pendingBranch || null, lastRoll: s.lastRoll || null, winner: s.winner ?? null, log: (s.log || []).slice(-30) }
  if (g.kind === 'yacht') return { ...base, scorecards: s.scorecards, dice: s.dice, rollsLeft: s.rollsLeft, turn: s.turn, left: s.left || [], winner: s.winner ?? null, tie: s.tie ?? null, log: (s.log || []).slice(-30) }
  if (g.kind === 'rummi') return { ...base, counts: g.players.map((p) => (s.hands?.[p.id] || []).length), hand: s.hands?.[myId()] || [], poolLeft: (s.pool || []).length, table: s.table || [], turn: s.turn, hasPlayed: !!s.hasPlayed, firstMeld: s.firstMeld || [], left: s.left || [], winner: s.winner ?? null, log: (s.log || []).slice(-30) }
  return null
}

/* ── 새 판 ── */
function init(g) {
  const n = g.players.length
  if (g.kind === 'omok') return { size: OMOK_SIZE, board: emptyBoard(OMOK_SIZE), turn: 0, winner: null, win: null }
  if (g.kind === 'yut') return { pieces: g.players.map(() => Array.from({ length: 4 }, () => ({ pos: START }))), turn: 0, phase: 'roll', throws: [], bonus: 0, pendingBranch: null, lastRoll: null, left: [], winner: null, log: [`${g.players[0].name}부터 던진다.`] }
  if (g.kind === 'yacht') return { scorecards: g.players.map(() => ({})), dice: [0, 0, 0, 0, 0], rollsLeft: 3, turn: 0, left: [], winner: null, tie: null, log: [`${g.players[0].name}부터 던진다.`] }
  if (g.kind === 'rummi') {
    const deck = shuffle(freshDeck()), hands = {}
    g.players.forEach((p, i) => { hands[p.id] = deck.slice(i * 14, i * 14 + 14) })
    const pool = deck.slice(n * 14)
    return { hands, pool, table: [], turn: 0, hasPlayed: false, firstMeld: [], turnStart: { table: [], hand: hands[g.players[0].id] }, left: [], winner: null, seq: 0, log: [`${g.players[0].name}부터 시작한다. (한 사람에 14장)`] }
  }
  return {}
}

/* ── 받아 오기 ── */
let timer = 0, busy = false, seenInv = new Set(), started = false
function partyNow() {
  const r = globalThis.BiryeongParty?.room
  if (!r || r.status === 'ended' || !Array.isArray(r.members)) return null
  return { id: r.id, members: r.members.map((m) => ({ id: m.u, name: m.name, online: true })) }
}
async function poll() {
  if (busy) return
  if (!live()) { state = { ...BASE, party: partyNow() }; emit(); return }
  busy = true
  try {
    const me = myId()
    const r = await call('bry_bg_mine', { p_token: Auth().token() })
    const games = r?.games || []
    const next = { ...state, me: { id: me, name: globalThis.BiryeongApp?.profile?.()?.name || me }, party: partyNow() }
    const newRaw = {}
    for (const k of KINDS) {
      const mine = games.filter((g) => g.kind === k)
      const play = mine.find((g) => g.status === 'play' || g.status === 'done')
      const lobby = mine.find((g) => g.status === 'lobby')
      const closed = mine.find((g) => g.status === 'closed' && g.state?.declined)
      // 둘 사람이 모두 받았는데 판이 비어 있으면 신청한 사람이 판을 깐다
      if (play && play.status === 'play' && !play.state) {
        const put = await call('bry_bg_put', { p_token: Auth().token(), p_id: play.id, p_version: play.version, p_state: init(play), p_done: false })
        if (put?.game) Object.assign(play, put.game)
      }
      newRaw[k] = play && play.state ? play : null
      next[k] = newRaw[k] ? view(newRaw[k]) : null
      const invited = lobby && lobby.host !== me && !(lobby.accepted || []).includes(me)
      const from = lobby ? lobby.players.find((p) => p.id === lobby.host) : null
      next[`${k}Invite`] = invited ? { lid: lobby.id, from: { id: from?.id, name: from?.name } } : null
      if (k !== 'omok') next[`${k}Lobby`] = lobby && !invited ? { lid: lobby.id, waiting: lobby.players.filter((p) => !(lobby.accepted || []).includes(p.id)).map((p) => p.name) } : null
      if (invited && !seenInv.has(lobby.id)) {
        seenInv.add(lobby.id)
        globalThis.BiryeongApp?.toast?.('패 놀이터', `${from?.name || '일행'}님이 ${NAME[k]}을(를) 신청했다. 오른쪽 아래 창에서 수락하거나 거절할 수 있다.`)
        globalThis.BiryeongApp?.ding?.('dm')
      }
      if (closed && closed.host === me && !seenInv.has(`d${closed.id}`)) { seenInv.add(`d${closed.id}`); globalThis.BiryeongApp?.toast?.('패 놀이터', `${closed.state.declined}님이 ${NAME[k]} 신청을 거절했다.`); call('bry_bg_close', { p_token: Auth().token(), p_id: closed.id }) }
    }
    raw = newRaw
    state = next
    emit()
  } finally { busy = false; schedule() }
}
function schedule() {
  clearTimeout(timer)
  const active = KINDS.some((k) => state[k] || state[`${k}Invite`] || state[`${k}Lobby`])
  timer = setTimeout(poll, document.hidden ? 20000 : active ? 1500 : state.party ? 4000 : 20000)
}
export function kick() { if (!started) { started = true; setTimeout(poll, 300) } else { clearTimeout(timer); timer = setTimeout(poll, 50) } }
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick() })
  window.addEventListener('biryeong:room', kick)
  setTimeout(kick, 2500)
}

/* ── 한 수 두기: 최신 판에 규칙을 적용해서 올린다(판 번호가 어긋나면 다시 받아 한 번 더) ── */
const clone = (x) => JSON.parse(JSON.stringify(x))
async function act(kind, fn) {
  if (!live()) return { ok: false, error: 'not-connected' }
  for (let attempt = 0; attempt < 2; attempt++) {
    const g = raw[kind]
    if (!g) return { ok: false, error: 'no-game' }
    const idx = idxOf(g)
    if (idx < 0) return { ok: false, error: 'not-player' }
    const s = clone(g.state)
    const r = fn(s, idx, g) || {}
    if (r.error) return { ok: false, ...r }
    const done = !!(s.winner || s.tie)
    const put = await call('bry_bg_put', { p_token: Auth().token(), p_id: g.id, p_version: g.version, p_state: s, p_done: done })
    if (put?.ok) { raw = { ...raw, [kind]: put.game }; state = { ...state, [kind]: view(put.game) }; emit(); schedule(); return { ok: true, ...r } }
    if (put?.error === 'stale' && put.game) { raw = { ...raw, [kind]: put.game }; state = { ...state, [kind]: view(put.game) }; emit(); continue }
    return { ok: false, error: put?.error || 'error' }
  }
  return { ok: false, error: 'stale' }
}
const others = (g, s) => g.players.filter((p) => !(s.left || []).includes(p.id))
function nextTurn(g, s) {
  const n = g.players.length
  for (let k = 1; k <= n; k++) { const j = (s.turn + k) % n; if (!(s.left || []).includes(g.players[j].id)) { s.turn = j; return j } }
  return s.turn
}
function leave(g, s, idx) {
  s.left = [...(s.left || []), g.players[idx].id]
  s.log = [...(s.log || []), `${g.players[idx].name}님이 포기했다.`]
  const rest = others(g, s)
  if (rest.length === 1) s.winner = rest[0].id
  else if (s.turn === idx) return true
  return false
}

/* ── 신청 · 응답 · 닫기 ── */
async function invite(kind, to) {
  if (!live()) return { ok: false, error: 'not-connected' }
  const r = await call('bry_bg_invite', { p_token: Auth().token(), p_kind: kind, p_to: Array.isArray(to) ? to : [to] })
  kick(); return r?.ok ? { ok: true } : { ok: false, error: r?.error || 'error' }
}
async function respond(kind, lid, accept) {
  const r = await call('bry_bg_respond', { p_token: Auth().token(), p_id: lid, p_accept: !!accept })
  kick(); return r?.ok ? { ok: true } : { ok: false, error: r?.error || 'error' }
}
async function close(kind) {
  const g = raw[kind]; if (!g) return
  raw = { ...raw, [kind]: null }; state = { ...state, [kind]: null }; emit()
  await call('bry_bg_close', { p_token: Auth().token(), p_id: g.gid ?? g.id }); kick()
}

/* ── 오목 ── */
export const inviteOmok = (to) => invite('omok', to)
export const respondOmok = (fromId, accept) => { const inv = state.omokInvite; return inv ? respond('omok', inv.lid, accept) : Promise.resolve({ ok: false }) }
export const moveOmok = (x, y) => act('omok', (s, idx, g) => {
  if (s.winner) return { error: 'over' }
  if (s.turn !== idx) return { error: 'not-your-turn' }
  const r = placeStone(s.board, s.size, x, y, idx)
  if (r.error) return r
  s.board = r.board
  if (r.win) { s.winner = g.players[idx].id; s.win = r.win } else s.turn = 1 - idx
})
export const resignOmok = () => act('omok', (s, idx, g) => { if (s.winner) return { error: 'over' }; s.winner = g.players[1 - idx].id })
export const closeOmok = () => close('omok')

/* ── 윷놀이 ── */
const yutUsable = (s, idx, steps) => {
  const mine = s.pieces[idx]
  if (steps > 0) return mine.some((p) => p.pos !== DONE)
  return mine.some((p) => typeof p.pos === 'number' && p.pos >= 0) // V.01-31 지름길 · 중앙 · 0의 말도 빽도
}
function yutAfter(g, s, idx) {
  if (s.winner) return
  if (s.throws.length && s.throws.some((t) => yutUsable(s, idx, t))) { s.phase = 'apply'; return }
  if (s.throws.length) s.log.push('움직일 수 있는 말이 없어 남은 던지기를 버렸다.')
  s.throws = []
  if (s.bonus > 0) { s.bonus -= 1; s.phase = 'roll'; return }
  s.phase = 'roll'; s.pendingBranch = null; nextTurn(g, s)
  s.log.push(`${g.players[s.turn].name}님의 차례.`)
}
function yutMove(g, s, idx, from, steps, res) {
  const i = s.throws.indexOf(steps); if (i >= 0) s.throws.splice(i, 1)
  const mine = s.pieces[idx]
  const group = from === 'start' ? [mine.findIndex((p) => p.pos === START)] : mine.map((p, k) => (p.pos === from ? k : -1)).filter((k) => k >= 0)
  const to = res.finished ? DONE : res.pos
  for (const k of group) mine[k].pos = to
  s.log.push(`${g.players[idx].name}: 말 ${group.length}개 → ${to === DONE ? '완주' : `${to}번`}`)
  if (to !== DONE && to !== START) s.pieces.forEach((pl, j) => { // V.01-31 대기 자리(START)에서는 잡지 않는다
    if (j === idx) return
    const hit = pl.filter((p) => p.pos === to)
    if (hit.length) { hit.forEach((p) => { p.pos = START }); s.bonus = (s.bonus || 0) + 1; s.log.push(`${g.players[j].name}님의 말 ${hit.length}개를 잡았다! 한 번 더 던진다.`) }
  })
  if (mine.every((p) => p.pos === DONE)) { s.winner = g.players[idx].id; s.log.push(`${g.players[idx].name}님이 말 넷을 모두 완주했다!`) }
}
export const inviteYut = (to) => invite('yut', to)
export const respondYut = (lid, accept) => respond('yut', lid, accept)
export const rollYutDice = () => act('yut', (s, idx, g) => {
  if (s.winner || s.turn !== idx || s.phase !== 'roll') return { error: 'not-now' }
  const r = rollYut()
  s.throws = [...(s.throws || []), r.steps]; s.lastRoll = { name: r.name, steps: r.steps }
  s.log.push(`${g.players[idx].name}: ${r.name}`)
  if (r.extra) { s.phase = 'roll'; return }
  yutAfter(g, s, idx)
})
export const applyYutThrow = (steps, target) => act('yut', (s, idx, g) => {
  if (s.winner || s.turn !== idx || s.phase !== 'apply' || !s.throws.includes(steps)) return { error: 'not-now' }
  const mine = s.pieces[idx]
  if (target === 'start' ? !mine.some((p) => p.pos === START) : !mine.some((p) => p.pos === target)) return { error: 'no-piece' }
  const from = target === 'start' ? START : target
  const res = walk(from, steps)
  if (res.error) return res
  if (res.pending) { s.phase = 'branch'; s.pendingBranch = { from: target, steps, at: res.at, remaining: res.remaining, options: branchOptions(res.at).map((o) => ({ id: o.id, label: o.label })) }; return }
  yutMove(g, s, idx, target, steps, res)
  yutAfter(g, s, idx)
})
export const chooseYutBranch = (choiceId) => act('yut', (s, idx, g) => {
  const pb = s.pendingBranch
  if (s.winner || s.turn !== idx || s.phase !== 'branch' || !pb) return { error: 'not-now' }
  const res = resumeWalk(pb.at, pb.remaining, choiceId)
  if (res.error) return res
  s.pendingBranch = null
  yutMove(g, s, idx, pb.from, pb.steps, res)
  yutAfter(g, s, idx)
})
export const resignYut = () => act('yut', (s, idx, g) => {
  if (s.winner) return { error: 'over' }
  if (leave(g, s, idx)) { s.throws = []; s.bonus = 0; s.phase = 'roll'; s.pendingBranch = null; nextTurn(g, s) }
})
export const closeYut = () => close('yut')

/* ── 요트 다이스 ── */
export const inviteYacht = (to) => invite('yacht', to)
export const respondYacht = (lid, accept) => respond('yacht', lid, accept)
export const rollYacht = (keep) => act('yacht', (s, idx, g) => {
  if (s.winner || s.tie || s.turn !== idx || s.rollsLeft <= 0) return { error: 'not-now' }
  s.dice = rollDice(s.dice, s.rollsLeft < 3 ? keep : null); s.rollsLeft -= 1
})
export const scoreYacht = (cat) => act('yacht', (s, idx, g) => {
  if (s.winner || s.tie || s.turn !== idx || s.rollsLeft >= 3 || !isCategory(cat) || s.scorecards[idx][cat] != null) return { error: 'not-now' }
  const v = scoreFor(cat, s.dice)
  s.scorecards[idx][cat] = v
  s.log.push(`${g.players[idx].name}: ${cat} ${v}점`)
  s.dice = [0, 0, 0, 0, 0]; s.rollsLeft = 3
  const act_ = g.players.map((p, i) => i).filter((i) => !(s.left || []).includes(g.players[i].id))
  if (act_.every((i) => isFull(s.scorecards[i]))) {
    const best = Math.max(...act_.map((i) => totalScore(s.scorecards[i])))
    const top = act_.filter((i) => totalScore(s.scorecards[i]) === best).map((i) => g.players[i].id)
    if (top.length > 1) s.tie = top; else s.winner = top[0]
    return
  }
  nextTurn(g, s)
})
export const resignYacht = () => act('yacht', (s, idx, g) => {
  if (s.winner || s.tie) return { error: 'over' }
  if (leave(g, s, idx)) { s.dice = [0, 0, 0, 0, 0]; s.rollsLeft = 3; nextTurn(g, s) }
})
export const closeYacht = () => close('yacht')

/* ── 루미큐브 ── */
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x))
export const inviteRummi = (to) => invite('rummi', to)
export const respondRummi = (lid, accept) => respond('rummi', lid, accept)
export const commitRummi = (payload) => act('rummi', (s, idx, g) => {
  const me = g.players[idx].id
  if (s.winner || s.turn !== idx) return { error: 'not-your-turn' }
  if (!Array.isArray(payload)) return { error: 'bad' }
  const ts = s.turnStart || { table: s.table, hand: s.hands[me] }
  const byId = new Map([...ts.table.flatMap((m) => m.tiles), ...ts.hand].map((t) => [t.id, t]))
  const tableIds = new Set(ts.table.flatMap((m) => m.tiles.map((t) => t.id)))
  const seen = new Set(), melds = []
  for (const m of payload) {
    const ids = m?.tiles || []
    if (!ids.length) continue
    for (const id of ids) { if (!byId.has(id) || seen.has(id)) return { error: 'bad-tiles' }; seen.add(id) }
    const v = validateMeld(ids.map((id) => byId.get(id)), m.assign || {})
    if (v.error) return { error: v.error }
    melds.push({ ids, value: v.value, tiles: v.tiles.map(({ isJoker, ...t }) => (t.joker ? { ...t } : { id: t.id, color: t.color, num: t.num, joker: false })) })
  }
  for (const id of tableIds) if (!seen.has(id)) return { error: 'missing-table-tile' }
  const used = [...seen].filter((id) => !tableIds.has(id))
  if (!(s.firstMeld || []).includes(me)) {
    const olds = ts.table.map((m) => m.tiles.map((t) => t.id))
    const fresh = melds.filter((m) => !olds.some((o) => sameSet(o, m.ids)))
    if (olds.some((o) => !melds.some((m) => sameSet(o, m.ids)))) return { error: 'need-first-meld' }
    if (fresh.some((m) => m.ids.some((id) => tableIds.has(id)))) return { error: 'need-first-meld' }
    const value = fresh.reduce((a, m) => a + m.value, 0)
    if (used.length && value < FIRST_MELD_MIN) return { error: 'need-30', value }
    if (used.length) s.firstMeld = [...(s.firstMeld || []), me]
  }
  s.seq = (s.seq || 0) + 1
  s.table = melds.map((m, k) => ({ id: `m${s.seq}-${k}`, tiles: m.tiles }))
  s.hands[me] = ts.hand.filter((t) => !seen.has(t.id))
  s.hasPlayed = used.length > 0
  if (!s.hands[me].length) { s.winner = me; s.log.push(`${g.players[idx].name}님이 패를 모두 냈다!`) }
})
export const endRummiTurn = () => act('rummi', (s, idx, g) => {
  const me = g.players[idx].id
  if (s.winner || s.turn !== idx) return { error: 'not-your-turn' }
  if (!s.hasPlayed) {
    const t = (s.pool || []).shift()
    if (t) { s.hands[me].push(t); s.log.push(`${g.players[idx].name}님이 한 장 뽑았다.`) } else s.log.push(`${g.players[idx].name}님이 넘겼다(더미가 비었다).`)
  } else s.log.push(`${g.players[idx].name}님이 패를 냈다.`)
  nextTurn(g, s)
  const nx = g.players[s.turn].id
  s.hasPlayed = false
  s.turnStart = { table: clone(s.table), hand: clone(s.hands[nx] || []) }
})
export const resignRummi = () => act('rummi', (s, idx, g) => {
  if (s.winner) return { error: 'over' }
  if (leave(g, s, idx)) { nextTurn(g, s); const nx = g.players[s.turn].id; s.hasPlayed = false; s.turnStart = { table: clone(s.table), hand: clone(s.hands[nx] || []) } }
})
export const closeRummi = () => close('rummi')

// 점검용(콘솔 · 자동 시험)
if (typeof globalThis !== 'undefined') globalThis.BiryeongBoardNet = { getState, kick, inviteOmok, respondOmok, moveOmok, resignOmok, closeOmok, inviteYut, respondYut, rollYutDice, applyYutThrow, chooseYutBranch, resignYut, inviteRummi, respondRummi, commitRummi, endRummiTurn, inviteYacht, respondYacht, rollYacht, scoreYacht, resignYacht, closeYut, closeRummi, closeYacht }
