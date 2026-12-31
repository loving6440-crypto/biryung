// 비령 V.01-57 낚시 — 규칙(순수 함수). 화면은 Fishing.jsx, 저장 · 소지품은 usePlayHost.js 의 fishAct.
// 기획: 「비령 낚시 시스템 구상」 · 「비령 낚시 콘텐츠 기획」 문서.
//   · 손낚시: 미끼 하나 → 찌 읽기(타이밍) → 줄다리기(물고기의 다음 움직임을 보고 당긴다 · 풀어 준다 · 버틴다)
//   · 자리낚시: 미끼를 걸어 두고 30분 · 1시간 · 2시간 뒤 한꺼번에 거둔다(흔함 · 드묾 위주, 귀함 절반, 전설 · 괴이 없음)
//   · 통발: 6시간 뒤 거둔다(가재 · 새우 · 게 · 다슬기 · 잡동사니), 낚시터마다 하루 한 번
//   · 어보: 어종마다 별 셋(★ 낚음 · ★★ 대물 · ★★★ 열 마리, 전설은 놓아주기), 낚시 숙련 1~20
// 영력은 주지 않는다. 냥 · 재료 · 기록이 보상이다.
import { FISH, SPOT_FISH } from './fishData.js'
import { LEGENDS, legendOf, legendSeq, legendShown, legendAhead, legendStep, legendTurns } from './legends.js' // V.01-75 전설마다 다른 기믹
import { weatherAt, kst } from './weather.js' // V.01-58 시간대마다 이어지는 날씨

export const SPOTS = {
  pond: { id: 'pond', name: '앞마당 연못', where: '생활관 앞마당', chapter: 0, rod: 1, guard: { name: '두꺼비 신령', enemy: null, release: '하루 동안 미끼가 10% 확률로 남는다.', pull: '두꺼비 신령이 느릿하게 눈을 끔뻑이더니 연못 아래로 돌아간다. 「나는 싸우지 않는다, 아해야.」' } },
  valley: { id: 'valley', name: '청화계곡', where: '뒷산 오른길 상류', chapter: 0, rod: 1, guard: { name: '물여우', enemy: 'fish-mulyeou', release: '물여우가 모래를 한 번 뿌리고 사라진다.' } },
  river: { id: 'river', name: '청화강', where: '뒷산 오른길 · 강가', chapter: 1, rod: 1, guard: { name: '수살귀의 손', enemy: 'fish-susalgwi', release: '물속의 손이 미끼를 놓고 가라앉는다.' } },
  lake: { id: 'lake', name: '청화호수', where: '뒷산 오른길 · 호수', chapter: 3, rod: 2, guard: { name: '물귀신(수면의 얼굴)', enemy: 'fish-mulgwisin', release: '수면의 얼굴이 웃다가 흩어진다.' } },
  falls: { id: 'falls', name: '폭포 아래 소(沼)', where: '뒷산 오른길 끝 · 폭포', chapter: 7, rod: 3, guard: { name: '이무기', enemy: 'fish-imugi', release: '거대한 비늘이 한 번 번쩍이고 사라진다. 한 주 동안 「이무기 새끼」가 더 잘 걸린다.' } },
}
export const SPOT_IDS = Object.keys(SPOTS)
export const TIER_NAME = { c: '흔함', u: '드묾', r: '귀함', l: '전설', j: '잡동사니' }

export const RODS = [
  { id: 'nw-rod-bamboo', name: '대나무 낚싯대', level: 1, limit: 0, save: 0, note: '연못 · 계곡 · 강' },
  { id: 'nw-rod-bluebamboo', name: '청죽 낚싯대', level: 2, limit: 2, save: 0, note: '호수까지 · 줄이 버티는 한계 +2' },
  { id: 'nw-rod-dragon', name: '용수염 낚싯대', level: 3, limit: 3, save: 1, note: '폭포까지 · 한계 +3 · 줄이 끊기기 직전 한 번 버틴다' },
]
// V.01-60 미끼 — 낚시터마다 쓰는 미끼가 다섯 가지이고, 어종마다 무는 미끼가 하나 정해져 있다(fishData.js 의 b).
//   그 미끼를 쓸 때만 그 어종이 문다. 부적 미끼는 전설 · 영물(귀함 일부)이 물고, 괴이가 걸릴 확률도 두 배.
export const BAITS = [
  { key: 'worm', id: 'nw-bait-worm', name: '지렁이', note: '바닥을 뒤지는 미꾸리 · 메기 · 자라 · 가재 무리' },
  { key: 'paste', id: 'nw-bait-paste', name: '떡밥', note: '붕어 · 잉어 · 누치 같은 무리 지어 먹는 물고기' },
  { key: 'rice', id: 'nw-bait-rice', name: '밥알', note: '송사리 · 피라미 · 금붕어 같은 작은 물고기' },
  { key: 'bug', id: 'nw-bait-bug', name: '날벌레', note: '물 위로 뛰어올라 먹는 물고기 · 버들치 · 산천어' },
  { key: 'larva', id: 'nw-bait-larva', name: '물벌레', note: '돌 틈 · 바닥에 붙어 사는 종개 · 퉁가리 · 가재' },
  { key: 'moss', id: 'water-moss', name: '물이끼', note: '이끼를 뜯어 먹는 맑은 물 물고기' },
  { key: 'shrimp', id: 'nw-bait-shrimp', name: '새우 미끼', note: '동자개 · 망둑 · 짠물 물고기' },
  { key: 'minnow', id: 'nw-bait-minnow', name: '생미끼', note: '작은 물고기를 잡아먹는 쏘가리 · 메기 · 농어 · 장어' },
  { key: 'clam', id: 'nw-bait-clam', name: '조개살', note: '게 · 가자미 · 조개 무리 · 바닥 짠물 물고기' },
  { key: 'incense', id: 'nw-bait-incense', name: '향 미끼', note: '영기를 먹고 사는 폭포 아래의 물고기' },
  { key: 'charm', id: 'nw-bait-charm', name: '부적 미끼', note: '전설 · 영물. 괴이가 걸릴 확률 두 배' },
]
export const BAIT = Object.fromEntries(BAITS.map((b) => [b.key, b]))
export const baitById = (id) => BAITS.find((b) => b.id === id) ?? null
export const SPOT_BAITS = { pond: ['worm', 'paste', 'rice', 'bug', 'charm'], valley: ['worm', 'bug', 'larva', 'moss', 'charm'], river: ['worm', 'paste', 'shrimp', 'minnow', 'charm'], lake: ['paste', 'shrimp', 'minnow', 'clam', 'charm'], falls: ['bug', 'larva', 'minnow', 'incense', 'charm'] }
export const baitsOf = (spot) => (SPOT_BAITS[spot] ?? []).map((k) => BAIT[k])
const baitOkAt = (spot, id) => baitsOf(spot).some((b) => b.id === id)
const baitErr = (spot) => `${SPOTS[spot].name}에서 쓰는 미끼가 아니다. (${baitsOf(spot).map((b) => b.name).join(' · ')})`
export const SHOP = [
  { id: 'nw-bait-worm', price: 3, n: 1 },
  { id: 'nw-bait-bug', price: 6, n: 1 },
  { id: 'nw-bait-larva', price: 5, n: 1 },
  { id: 'water-moss', price: 4, n: 1 },
  { id: 'nw-bait-shrimp', price: 8, n: 1 },
  { id: 'nw-bait-clam', price: 8, n: 1 },
  { id: 'nw-bait-minnow', price: 10, n: 1 },
  { id: 'nw-rod-bamboo', price: 50, n: 1 },
]
export const TRAP_ITEM = 'nw-fish-trap'
export const BASKET_MAX = 80
const TRAP_MS = 6 * 3600_000
export const IDLE_CHOICES = [{ min: 30, n: 3, lv: 1 }, { min: 60, n: 6, lv: 1 }, { min: 120, n: 10, lv: 12 }]

// ── 시간 · 날씨 · 달 ──
const pad = (n) => String(n).padStart(2, '0')
export const dayKey = (now = Date.now()) => { const d = kst(now); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` }
const hashOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const SYNODIC = 29.530588853
export function moonOf(now = Date.now()) {
  const age = (((now - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % SYNODIC + SYNODIC) % SYNODIC
  return { age, full: age >= 13.8 && age <= 15.8, dark: age >= 28.5 || age < 1, label: age >= 13.8 && age <= 15.8 ? '보름' : age >= 28.5 || age < 1 ? '그믐' : age < 7.4 ? '초승' : age < 13.8 ? '상현' : age < 22.1 ? '하현' : '그믐 무렵' }
}
export function tideOf(now = Date.now()) {
  const d = kst(now), w = weatherAt(now)
  const h = d.getUTCHours(), m = d.getUTCMinutes(), month = d.getUTCMonth() + 1
  const slot = w.slot.id
  return { key: dayKey(now), weather: w.weather, afterRain: w.afterRain, moon: moonOf(now), hour: h, minute: m, month, slot, night: slot === 'night' || slot === 'dawn', band: w.slot.name }
}

/** 어종 표의 「시간」 칸(낮 · 밤 · 보름 밤 · 비 오는 날 · 여름 밤 · 새벽 3시 10분 …)이 지금 맞는가 */
export function timeOk(text = '', t) {
  const s = String(text)
  if (!s || s.startsWith('언제나')) return true
  if (s.includes('3시~4시')) return t.hour === 3 // V.01-75 10분은 너무 짧았다
  if (s.includes('보름') && !t.moon.full) return false
  if (s.includes('그믐') && !t.moon.dark) return false
  if ((s.includes('비 오는') || s.includes('비 내리는')) && !(t.weather === '비' || t.weather === '천둥')) return false
  if ((s.includes('비 갠') || s.includes('비 온 뒤')) && !t.afterRain) return false
  if (s.includes('안개') && t.weather !== '안개') return false
  if (s.includes('흐린') && t.weather !== '흐림') return false
  if (s.includes('천둥') && t.weather !== '천둥') return false
  if (s.includes('여름') && !(t.month >= 6 && t.month <= 8)) return false
  if (s.includes('가을') && !(t.month >= 9 && t.month <= 11)) return false
  if (s.includes('겨울') && !(t.month === 12 || t.month <= 2)) return false
  const sl = t.slot
  if (s.includes('새벽') && sl !== 'dawn') return false
  if (s.includes('아침') && sl !== 'morning') return false
  if (s.includes('저녁') && sl !== 'evening') return false
  if (s.includes('낮') && !(sl === 'morning' || sl === 'noon')) return false
  if (s.includes('밤') && !(sl === 'night' || sl === 'dawn')) return false
  return true
}

// ── 어종 정보 ──
const SMALL = /새우|가재|다슬기|우렁이|재첩|조개|게$|꽃게|참게|올챙이|애벌레|물방개|해마|옆새우|새뱅이|대합|소라/
const TEMPER = [[/잉어|메기|가물치|농어|숭어|누치|강준치|끄리|철갑상어|돔/, 'strong'], [/쏘가리|꺽지|장어|열목어|동사리|미유기|산천어|송어|복/, 'sly']]
export const temperOf = (f) => { const n = FISH[f]?.name ?? ''; for (const [re, k] of TEMPER) if (re.test(n)) return k; return 'calm' }
export const TEMPER_NAME = { calm: '순함', strong: '힘셈', sly: '교활', legend: '전설', ghost: '괴이' }
const TEMPER_W = { calm: { rest: 50, hold: 35, rush: 15, dive: 0 }, strong: { rest: 30, hold: 35, rush: 35, dive: 0 }, sly: { rest: 25, hold: 20, rush: 20, dive: 35 } }
export const MOVE_NAME = { rest: '쉼', hold: '버팀', rush: '돌진', dive: '잠수' }
const SIZE = { c: [6, 30], u: [15, 50], r: [25, 75], l: [60, 160] }
export function sizeRange(entry, tier) {
  const n = FISH[entry.f]?.name ?? ''
  let [a, b] = SMALL.test(n) ? [2, 12] : SIZE[tier] ?? [5, 20]
  const m = entry.m ?? 1
  return [Math.round(a * m * 10) / 10, Math.round(b * m * 10) / 10]
}
export const isBig = (cm, range) => cm >= range[0] + (range[1] - range[0]) * 0.9

// ── 기록 ──
export const stateOf = (p) => p?.fishing ?? {}
export const levelOf = (xp = 0) => Math.min(20, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 6)))
export const xpForLevel = (lv) => (lv <= 1 ? 0 : 6 * (lv - 1) ** 2)
const XP = { c: 1, u: 2, r: 5, l: 15, j: 0 }
export const unlocksOf = (lv) => ({ far: lv >= 5, traps: lv >= 8 ? 2 : 1, idle120: lv >= 12, extraTurn: lv >= 15 ? 1 : 0 })
export function bestRod(inv = {}) { let r = null; for (const x of RODS) if ((inv[x.id] || 0) > 0) r = x; return r }
export function spotOpen(spot, chapterDone, admin = false) {
  const s = SPOTS[spot]; if (!s) return false
  return admin || !s.chapter || !!chapterDone?.(s.chapter)
}
export function starsOf(fid, rec) {
  if (!rec) return 0
  const legend = SPOT_IDS.some((sp) => SPOT_FISH[sp].l.some((e) => e.f === fid))
  return 1 + (rec.big ? 1 : 0) + ((legend ? rec.rel : (rec.n || 0) >= 10) ? 1 : 0)
}
export const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n)

// ── 무엇이 걸리나 ──
const TIER_W = { near: { c: 68, u: 20, r: 3, l: 0.2, j: 8.8 }, mid: { c: 58, u: 25, r: 6, l: 0.5, j: 10.5 }, far: { c: 48, u: 29, r: 9, l: 0.8, j: 13.2 } }
const pickW = (pairs, rng) => { const tot = pairs.reduce((a, [, w]) => a + w, 0); if (tot <= 0) return null; let x = rng() * tot; for (const [k, w] of pairs) { x -= w; if (x <= 0) return k } return pairs[pairs.length - 1][0] }
/** 한 번 걸리는 것. 괴이는 따로 굴린다(손낚시만). */
export function rollCatch(spot, t, { dist = 'mid', bait = null, idle = false, imugiBoost = false } = {}, rng = Math.random) {
  const list = SPOT_FISH[spot], key = baitById(bait)?.key ?? null
  const w = { ...TIER_W[dist] ?? TIER_W.mid }
  if (key === 'charm') { w.j = 6; w.l = 0.2 } // 부적 미끼는 영물 · 전설만 물어서 빈 바늘(잡동사니)이 너무 잦지 않게
  if (idle) { w.l = 0; w.r /= 2 }
  const junk = () => { const j = list.j[Math.floor(rng() * list.j.length)]; return { kind: 'junk', tier: 'j', name: j.n, use: j.use } }
  // 이 미끼를 무는 어종 중 지금 나올 수 있는 것만. 물 어종이 있는 등급끼리만 비율을 나눈다.
  const cands = {}
  for (const tt of ['c', 'u', 'r', 'l']) {
    const c = list[tt].filter((e) => (!key || e.b === key) && timeOk(e.t, t)).map((e) => [e, (/극히/.test(e.t) ? 0.2 : 1) * (imugiBoost && FISH[e.f]?.name === '이무기 새끼' ? 3 : 1)])
    if (c.length && w[tt] > 0) cands[tt] = c
  }
  const tier = pickW([...Object.keys(cands).map((tt) => [tt, w[tt]]), ['j', w.j]], rng)
  if (tier === 'j' || !cands[tier]) return junk()
  const tt = tier, e = pickW(cands[tt], rng)
  const range = sizeRange(e, tt)
  const bias = dist === 'far' ? 0.15 : dist === 'near' ? -0.1 : 0
  const r = Math.max(0, Math.min(1, rng() * (1 - Math.abs(bias)) + Math.max(0, bias)))
  const cm = Math.round((range[0] + (range[1] - range[0]) * r) * 10) / 10
  return { kind: 'fish', tier: tt, f: e.f, name: FISH[e.f].name, v: FISH[e.f].v, time: e.t, note: e.note ?? '', cm, range, temper: tt === 'l' ? 'legend' : temperOf(e.f) }
}

/** 줄다리기에서 물고기가 할 움직임 순서. 전설은 어종마다 정해진 6수가 되풀이된다(외울 수 있다). */
export function moveSeq(c, rng = Math.random, len = 16) {
  const keys = ['rest', 'hold', 'rush', 'dive']
  if (legendOf(c.f)) return legendSeq(legendOf(c.f), rng) // V.01-75 개수는 정해져 있고 순서만 섞인다
  if (c.temper === 'legend') {
    const h = hashOf(c.f)
    const pat = Array.from({ length: 6 }, (_, i) => keys[(h >>> (i * 3)) % 4])
    return Array.from({ length: len }, (_, i) => pat[i % 6])
  }
  const w = TEMPER_W[c.temper] ?? TEMPER_W.calm
  return Array.from({ length: len }, () => pickW(Object.entries(w), rng))
}
/** 보이는 움직임: 전설 중 몇은 하나씩 거짓(헛것)을 보인다 */
export function shownSeq(c, seq, rng = Math.random) {
  if (legendOf(c.f)) return legendShown(legendOf(c.f), seq, rng)
  if (c.temper !== 'legend' || hashOf(c.f) % 2 === 0) return seq
  const keys = ['rest', 'hold', 'rush', 'dive']
  return seq.map((m, i) => (i % 6 === 3 ? keys[(keys.indexOf(m) + 2) % 4] : m))
}
export const startDist = (c) => (legendOf(c.f) ? legendOf(c.f).start : c.temper === 'legend' ? 8 : 4 + Math.floor(3 * Math.max(0, Math.min(0.999, (c.cm - c.range[0]) / Math.max(0.1, c.range[1] - c.range[0])))))

// ── 찌 읽기 ──
export function bobs(rng = Math.random) {
  const fake = 1 + Math.floor(rng() * 4)
  const out = []
  for (let i = 0; i < fake; i++) out.push({ real: false, gap: 900 + Math.floor(rng() * 1400) })
  out.push({ real: true, gap: 900 + Math.floor(rng() * 1600), kind: rng() < 0.3 ? 'up' : 'down' })
  return out
}
export const biteWindow = (stats) => 1200 + Math.round((stats?.agility ?? 0) * 20)
export const markChance = (stats) => Math.min(0.8, (stats?.insight ?? 0) * 0.02)
export const revealChance = (stats) => Math.min(0.9, 0.1 + (stats?.comprehension ?? 0) * 0.02)
export const seeAhead = (stats) => { const i = stats?.insight ?? 0; return i >= 40 ? 3 : i >= 30 ? 2 : i >= 15 ? 1 : 0 }

// ── 줄다리기 한 차례 ──
const MATRIX = {
  rest: { pull: [-2, 1], give: [1, -2], hold: [-1, 0] },
  hold: { pull: [-1, 2], give: [0, -1], hold: [0, 1] },
  rush: { pull: [0, 4], give: [2, -1], hold: [1, 2] },
  dive: { pull: [-1, 3], give: [1, 0], hold: [0, 1] },
}
export const TUG_START = 4
export const tugLimit = (stats, rod) => 10 + Math.floor((stats?.endurance ?? 0) / 10) + (rod?.limit ?? 0)
export const tugTurns = (lv) => 12 + unlocksOf(lv).extraTurn
/** 줄다리기의 전체 차례: 전설은 어종마다 정해진 수(숙련 15의 덤은 차례 대신 줄 한계 +1) */
export const turnsOf = (pd, lv) => (legendOf(pd.f) && pd.seq?.length === legendTurns(legendOf(pd.f)) ? pd.seq.length : tugTurns(lv))
export const limitOf = (pd, stats, rod, lv) => tugLimit(stats, rod) + (legendOf(pd.f) && unlocksOf(lv).extraTurn ? 1 : 0)
export const legendInfo = (pd) => { const L = legendOf(pd?.f); return L ? { name: L.name, desc: L.desc, turns: legendTurns(L), rush: L.mix[2] } : null }
/** 지금 보이는 다음 움직임들(보이지 않는 것은 null) */
export const aheadOf = (pd, st, n) => { const s = pd.shown ?? pd.seq, L = legendOf(pd.f); return L ? legendAhead(L, st, s, n) : s.slice(st.turn, st.turn + n) }
export function tugStep(st, action, stats, rod, rng = Math.random) {
  const move = st.seq[st.turn] ?? 'hold'
  let [dd, dt] = MATRIX[move][action]
  const notes = []
  if (action === 'pull' && rng() < Math.min(0.6, (stats?.aggression ?? 0) * 0.02)) { dd -= 1; notes.push('힘껏 당겼다') }
  if (rng() < Math.max(0, 0.4 - (stats?.control ?? 0) * 0.01)) { const j = rng() < 0.5 ? -1 : 1; dt += j; notes.push(j > 0 ? '줄이 출렁였다' : '줄이 잠깐 느슨해졌다') }
  let limit = st.limit, g = st.g
  if (legendOf(st.f)) { const r = legendStep(legendOf(st.f), st, move, action, dd, dt); dd = r.dd; dt = r.dt; limit = r.limit; g = r.g; if (r.note) notes.push(r.note) }
  let dist = st.dist + dd, ten = st.ten + dt, saves = st.saves
  let end = null
  if (ten > limit && saves > 0) { saves -= 1; ten = limit; notes.push('용수염이 끊어지기 직전에 버텼다') }
  if (dist <= 0) end = 'land'
  else if (ten > limit) end = 'snap'
  else if (ten <= 0) end = 'slip'
  else if (dist > st.start + 3) end = 'flee'
  else if (st.turn + 1 >= st.turns) end = 'timeout'
  return { ...st, limit, g, dist: Math.max(0, dist), ten: Math.max(0, ten), saves, turn: st.turn + 1, end, last: { move, action, dd, dt, notes } }
}
export const END_TEXT = { land: '끌어올렸다!', snap: '줄이 끊어졌다…', slip: '바늘이 빠져 버렸다…', flee: '멀리 달아나 버렸다…', timeout: '힘이 빠져 놓치고 말았다…' }

// ── 값 · 손질 ──
export function priceOf(c) {
  if (c.kind === 'junk' || c.t === 'j') return 2
  const cm = c.cm || 0
  if (c.t === 'c') return Math.min(15, Math.round(5 + cm / 3))
  if (c.t === 'u') return Math.min(30, Math.round(15 + cm / 3))
  if (c.t === 'r') return Math.min(80, Math.round(40 + cm / 2))
  return 300
}
const JUNK_ITEM = { '조개껍데기': 'shell', '조개 껍데기': 'shell', '이무기 비늘': 'imugi-scale', '솔방울': 'pinecone', '도토리 한 줌': 'acorn', '꿩 깃털': 'pheasant-feather', '강돌': 'pebble', '물수제비 돌': 'pebble', '소금 덩어리': 'stone' }
/** 손질하면 얻는 것. 없으면 null(전설은 손질하지 않는다). */
export function cleanOf(c, rng = Math.random) {
  if (c.t === 'j') { const id = JUNK_ITEM[c.name]; return id ? { [id]: 1 } : null }
  if (c.t === 'l') return null
  const n = FISH[c.f]?.name ?? ''
  if (/새우|가재|새뱅이/.test(n)) return { 'nw-bait-shrimp': 2 }
  if (/조개|재첩|대합|우렁|다슬기/.test(n)) return { 'nw-bait-clam': 2 }
  if (c.t === 'c' && /미끼/.test(SPOT_FISH[c.s]?.c?.find((e) => e.f === c.f)?.note ?? '')) return { 'nw-bait-minnow': 2 }
  const out = { [c.t === 'r' ? 'nw-fine-fish' : 'nw-fish-meat']: 1 }
  if (c.t === 'r' || rng() < 0.3) out['nw-fish-bone'] = 1
  return out
}

// ── 상태 바꾸기 ──
const withF = (p, f) => ({ ...p, fishing: { ...stateOf(p), ...f } })
// V.01-59 물고기는 소지품(아이템)이 아니라 어망 · 어보에만 남는다. 원래 아이템인 잉어만 소지품으로 들어간다.
export const ITEM_FISH = { f167: 'carp' }
function record(p, c, spot, now) {
  const f = stateOf(p), asItem = c.kind === 'fish' && ITEM_FISH[c.f]
  if (asItem) { c.item = asItem; p = { ...p, inventory: { ...(p.inventory ?? {}), [asItem]: ((p.inventory ?? {})[asItem] || 0) + 1 } } }
  const basket = asItem ? [...(f.basket ?? [])] : [...(f.basket ?? []), { f: c.f, name: c.name, t: c.tier, s: spot, cm: c.cm ?? 0, at: now }]
  const dex = { ...(f.dex ?? {}) }
  let newRec = false, big = false
  if (c.kind === 'fish') {
    const old = dex[c.f] ?? { n: 0, best: 0, first: now, spots: [] }
    big = isBig(c.cm, c.range)
    newRec = (c.cm || 0) > (old.best || 0)
    dex[c.f] = { ...old, n: (old.n || 0) + 1, best: Math.max(old.best || 0, c.cm || 0), big: !!(old.big || big), spots: old.spots.includes(spot) ? old.spots : [...old.spots, spot] }
  }
  const junk = { ...(f.junk ?? {}) }
  if (c.kind === 'junk') junk[c.name] = (junk[c.name] || 0) + 1
  return { p: withF(p, { basket, dex, junk, xp: (f.xp || 0) + (XP[c.tier] ?? 0) }), newRec, big, first: c.kind === 'fish' && !(f.dex ?? {})[c.f] }
}
const take = (inv, id, n = 1) => { const o = { ...inv }; o[id] = (o[id] || 0) - n; if (o[id] <= 0) delete o[id]; return o }

/** 손낚시: 던진다. 미끼가 들고, 결과는 pending 에 둔다(찌 읽기 · 줄다리기가 끝나면 land 로 받는다). */
export function cast(p, spot, { dist = 'mid', bait, stats, chapterDone, admin = false } = {}, now = Date.now(), rng = Math.random) {
  const s = SPOTS[spot]
  if (!s) return { error: '없는 낚시터다.' }
  if (!spotOpen(spot, chapterDone, admin)) return { error: `아직 갈 수 없는 낚시터다. (본편 ${s.chapter}장을 마치면 열린다)` }
  const inv = p.inventory ?? {}, rod = bestRod(inv)
  if (!rod) return { error: '낚싯대가 없다. 낚시꾼의 좌판에서 대나무 낚싯대를 살 수 있다.' }
  if (rod.level < s.rod) return { error: `${s.name}에서는 ${RODS[s.rod - 1].name} 이상이 있어야 한다.` }
  if (!bait || !(inv[bait] > 0)) return { error: '미끼가 없다.' }
  if (!baitOkAt(spot, bait)) return { error: baitErr(spot) }
  const f = stateOf(p), lv = levelOf(f.xp)
  if (dist === 'far' && !unlocksOf(lv).far) return { error: '멀리 던지기는 낚시 숙련 5부터다.' }
  if ((f.basket?.length ?? 0) >= BASKET_MAX) return { error: `어망이 가득 찼다(${BASKET_MAX}). 팔거나 손질하거나 놓아주자.` }
  const t = tideOf(now)
  const keep = f.toadDay === t.key && rng() < 0.1
  const inventory = keep ? inv : take(inv, bait)
  const guardP = (t.night ? 0.03 : 0.01) * (bait === 'nw-bait-charm' ? 2 : 1)
  let c
  if (rng() < guardP) c = { kind: 'guard', tier: 'g', name: s.guard.name, temper: 'ghost', known: rng() < revealChance(stats) }
  else c = rollCatch(spot, t, { dist, bait, imugiBoost: !!(f.imugiUntil && f.imugiUntil > now) }, rng)
  let pending = { spot, dist, bait, at: now, ...c }
  if (c.kind === 'fish') {
    const seq = moveSeq(c, rng)
    pending = { ...pending, seq, shown: shownSeq(c, seq, rng), start: startDist(c) }
  }
  pending.bobs = bobs(rng)
  pending.mark = rng() < markChance(stats)
  return { player: { ...withF(p, { pending }), inventory }, pending, kept: keep, rod }
}

/** 찌를 놓쳤을 때: 절반 확률로 미끼가 남는다 */
export function miss(p, how = 'miss', rng = Math.random) {
  const pd = stateOf(p).pending
  if (!pd) return { error: '던진 낚싯대가 없다.' }
  const back = how === 'miss' && pd.bait && rng() < 0.5
  return { player: { ...withF(p, { pending: null }), inventory: back ? { ...(p.inventory ?? {}), [pd.bait]: ((p.inventory ?? {})[pd.bait] || 0) + 1 } : p.inventory }, back }
}

/** 걸린 것을 받는다(줄다리기에 이겼거나, 잡동사니가 걸렸거나). */
export function land(p, now = Date.now()) {
  const pd = stateOf(p).pending
  if (!pd || (pd.kind !== 'fish' && pd.kind !== 'junk')) return { error: '받을 것이 없다.' }
  const r = record(withF(p, { pending: null }), pd, pd.spot, now)
  return { player: r.p, got: pd, newRec: r.newRec, big: r.big, first: r.first }
}
/** 줄다리기에 졌을 때 */
export const lose = (p) => ({ player: withF(p, { pending: null }) })

/** 괴이: 놓아주거나 끌어올린다 */
export function guard(p, choice, now = Date.now(), rng = Math.random) {
  const pd = stateOf(p).pending
  if (!pd || pd.kind !== 'guard') return { error: '걸린 괴이가 없다.' }
  const s = SPOTS[pd.spot], t = tideOf(now)
  let player = withF(p, { pending: null }), fight = null, gain = null, text = ''
  const f = stateOf(p)
  if (choice === 'release') {
    text = s.guard.release
    if (pd.spot === 'pond') player = withF(player, { toadDay: t.key })
    if (pd.spot === 'falls') player = withF(player, { imugiUntil: now + 7 * 86400000 })
    player = withF(player, { guardsReleased: (f.guardsReleased || 0) + 1 })
  } else {
    if (pd.spot === 'pond') text = s.guard.pull
    else if (pd.spot === 'falls' && rng() >= 0.1) { text = '끌어올린 것은 거대한 비늘 한 장뿐이었다. 물 아래에서 무언가가 천천히 돌아누웠다.'; gain = { 'imugi-scale': 1 } }
    else { text = `${s.guard.name}이(가) 물 밖으로 기어 나온다!`; fight = s.guard.enemy }
  }
  return { player, text, fight, gain }
}

/** 자리낚시: 걸어 둔다 */
export function idleStart(p, spot, { minutes, bait, chapterDone, admin = false } = {}, now = Date.now()) {
  const s = SPOTS[spot], f = stateOf(p), inv = p.inventory ?? {}
  if (!s || !spotOpen(spot, chapterDone, admin)) return { error: '아직 갈 수 없는 낚시터다.' }
  if (f.idle) return { error: '이미 걸어 둔 낚싯대가 있다. 먼저 거두자.' }
  const rod = bestRod(inv)
  if (!rod || rod.level < s.rod) return { error: rod ? `${s.name}에서는 ${RODS[s.rod - 1].name} 이상이 있어야 한다.` : '낚싯대가 없다.' }
  const ch = IDLE_CHOICES.find((x) => x.min === minutes)
  if (!ch) return { error: '걸어 둘 시간을 고르자.' }
  if (ch.lv > levelOf(f.xp)) return { error: `2시간 걸어 두기는 낚시 숙련 ${ch.lv}부터다.` }
  if (bait && !baitOkAt(spot, bait)) return { error: baitErr(spot) }
  if (!bait || (inv[bait] || 0) < ch.n) return { error: `미끼가 ${ch.n}개 있어야 한다.` }
  return { player: { ...withF(p, { idle: { spot, until: now + ch.min * 60000, n: ch.n, bait, min: ch.min } }), inventory: take(inv, bait, ch.n) } }
}
export function idleCollect(p, now = Date.now(), rng = Math.random) {
  const f = stateOf(p), id = f.idle
  if (!id) return { error: '걸어 둔 낚싯대가 없다.' }
  if (now < id.until) return { error: '아직 기다려야 한다.' }
  let player = withF(p, { idle: null })
  const got = []
  const t = tideOf(id.until)
  for (let i = 0; i < id.n; i++) {
    if ((stateOf(player).basket?.length ?? 0) >= BASKET_MAX) break
    if (rng() < 0.25) continue // 빈 바늘
    const c = rollCatch(id.spot, t, { dist: 'mid', bait: id.bait, idle: true }, rng)
    player = record(player, c, id.spot, now).p
    got.push(c)
  }
  return { player, got }
}

/** 통발 */
export function trapPlace(p, spot, { chapterDone, admin = false } = {}, now = Date.now()) {
  const f = stateOf(p), inv = p.inventory ?? {}, t = tideOf(now)
  if (!spotOpen(spot, chapterDone, admin)) return { error: '아직 갈 수 없는 낚시터다.' }
  if (!(inv[TRAP_ITEM] > 0)) return { error: '통발이 없다. 공작소에서 만들 수 있다.' }
  const traps = { ...(f.traps ?? {}) }
  if (traps[spot]?.at) return { error: '이미 통발을 넣어 두었다.' }
  if (traps[spot]?.day === t.key) return { error: '이 낚시터에는 오늘 이미 통발을 넣었다. 내일 다시.' }
  const active = Object.values(traps).filter((x) => x?.at).length
  if (active >= unlocksOf(levelOf(f.xp)).traps) return { error: '통발은 한 번에 한 곳만(낚시 숙련 8부터 두 곳) 넣어 둘 수 있다.' }
  traps[spot] = { at: now, day: t.key }
  return { player: { ...withF(p, { traps }), inventory: take(inv, TRAP_ITEM) } }
}
export function trapCollect(p, spot, now = Date.now(), rng = Math.random) {
  const f = stateOf(p), tr = f.traps?.[spot]
  if (!tr?.at) return { error: '넣어 둔 통발이 없다.' }
  if (now < tr.at + TRAP_MS) return { error: '아직 기다려야 한다.' }
  const list = SPOT_FISH[spot]
  const small = [...list.c, ...list.u].filter((e) => SMALL.test(FISH[e.f]?.name ?? ''))
  let player = withF(p, { traps: { ...(f.traps ?? {}), [spot]: { day: tr.day } } })
  player = { ...player, inventory: { ...(player.inventory ?? {}), [TRAP_ITEM]: ((player.inventory ?? {})[TRAP_ITEM] || 0) + 1 } }
  const got = []
  const n = 2 + Math.floor(rng() * 3)
  for (let i = 0; i < n; i++) {
    if ((stateOf(player).basket?.length ?? 0) >= BASKET_MAX) break
    let c
    if (small.length && rng() < 0.7) {
      const e = small[Math.floor(rng() * small.length)], tt = list.c.includes(e) ? 'c' : 'u', range = sizeRange(e, tt)
      c = { kind: 'fish', tier: tt, f: e.f, name: FISH[e.f].name, cm: Math.round((range[0] + (range[1] - range[0]) * rng()) * 10) / 10, range }
    } else { const j = list.j[Math.floor(rng() * list.j.length)]; c = { kind: 'junk', tier: 'j', name: j.n } }
    player = record(player, c, spot, now).p
    got.push(c)
  }
  return { player, got }
}
export const trapLeft = (tr, now = Date.now()) => (tr?.at ? Math.max(0, tr.at + TRAP_MS - now) : 0)

/** 어망: 팔기 · 손질 · 놓아주기 (idx 들은 어망 자리 번호) */
export function basketAct(p, kind, idxs, rng = Math.random) {
  const f = stateOf(p), basket = [...(f.basket ?? [])]
  const pick = [...new Set(idxs)].filter((i) => basket[i]).sort((a, b) => b - a)
  if (!pick.length) return { error: '고른 것이 없다.' }
  let money = 0, released = 0
  const gain = {}
  const dex = { ...(f.dex ?? {}) }
  const skipped = []
  for (const i of pick) {
    const c = basket[i]
    if (kind === 'sell') money += priceOf(c)
    else if (kind === 'clean') { const g = cleanOf(c, rng); if (!g) { skipped.push(c.name); continue } for (const [id, n] of Object.entries(g)) gain[id] = (gain[id] || 0) + n }
    else if (kind === 'release') { released++; if (c.t !== 'j' && dex[c.f]) dex[c.f] = { ...dex[c.f], rel: (dex[c.f].rel || 0) + 1 } }
    basket.splice(i, 1)
  }
  return { player: { ...withF(p, { basket, dex, released: (f.released || 0) + released }), money: (p.money || 0) + money }, money, gain, released, skipped }
}

/** 어종 표의 「시간」 칸을 날씨 조건과 등장 시간대로 나눈다. 날씨 조건이 없으면 '' */
const SLOT_HOURS = { 새벽: '새벽(3~6시)', 아침: '아침(6~11시)', 점심: '점심(11~17시)', 저녁: '저녁(17~20시)', 밤: '밤(20~6시)', 낮: '낮(6~17시)' }
export function condOf(text = '') {
  let s = String(text).replace(/\(극히 드묾\)/, '').trim(), weather = ''
  const W = [[/비 오는 |비 내리는 /, '비'], [/비 갠 |비 온 /, '비 갠 뒤'], [/흐린 /, '흐림'], [/안개 낀 /, '안개'], [/천둥 치는 /, '천둥']]
  for (const [rx, w] of W) if (rx.test(s + ' ')) { weather = w; s = (s + ' ').replace(rx, '').trim() }
  s = s.replace(/^(날|뒤)$/, '').trim()
  if (!s || s === '언제나') return { weather, time: '언제나' }
  if (/3시~4시/.test(s)) return { weather, time: s }
  const time = s.replace(/새벽|아침|점심|저녁|낮|밤/, (m) => SLOT_HOURS[m] ?? m)
  return { weather, time }
}
const SPOTS_OF = {}
for (const sp of Object.keys(SPOT_FISH)) for (const t of ['c', 'u', 'r', 'l']) for (const e of SPOT_FISH[sp][t]) { (SPOTS_OF[e.f] ??= []); if (!SPOTS_OF[e.f].includes(sp)) SPOTS_OF[e.f].push(sp) }
export const spotsOfFish = (f) => (SPOTS_OF[f] ?? []).map((sp) => SPOTS[sp].name)

/** 어보: 낚시터별 어종과 내 기록. 못 낚은 어종도 낚을 수 있는 터 · 미끼 · 날씨 조건 · 등장 시간대는 보인다. */
export function dexView(p) {
  const f = stateOf(p), dex = f.dex ?? {}
  return SPOT_IDS.map((sp) => ({
    spot: sp, name: SPOTS[sp].name, baits: baitsOf(sp).map((b) => b.name),
    tiers: ['c', 'u', 'r', 'l'].map((t) => ({ t, list: SPOT_FISH[sp][t].map((e) => ({ f: e.f, name: FISH[e.f].name, v: FISH[e.f].v, time: e.t, ...condOf(e.t), bait: BAIT[e.b]?.name ?? '', where: spotsOfFish(e.f), note: e.note ?? '', rec: dex[e.f] ?? null, stars: starsOf(e.f, dex[e.f]) })) })),
    junk: SPOT_FISH[sp].j.map((j) => ({ name: j.n, n: f.junk?.[j.n] || 0 })),
  }))
}
export const dexCount = (p) => { const d = stateOf(p).dex ?? {}; return { caught: Object.keys(d).length, total: Object.keys(FISH).length } }
