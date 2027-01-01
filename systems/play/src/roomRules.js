// 비령 V.01-76 내 기숙사 꾸미기 — 규칙(순수 함수). 화면은 DormRoom.jsx, 저장 · 소지품은 usePlayHost 의 roomAct.
//   방: player.room = { w, h, wall, floor, own: { wall, floor }, items: [놓은 것], olds: [전 주인의 가구], found, feats: { 도전과제: 처음 이룬 때 }, prints: { 어종: { cm, at } }, wakeDay }
//   놓은 것: { k, id, l, x, y, d, ... }  k: i 가구 · 물건(소지품에서 빠진다) · s 기념품 · p 어탁 · o 전 주인의 가구(olds 의 번호) · n 벽에 건 무구
//   d(방위): 0 남(앞을 본다) · 1 서 · 2 북 · 3 동 — 동 · 서로 돌리면 가로와 세로가 바뀐다
import { FURN } from './furniture.js'
import { FISH } from './fishData.js'
import { legendOf } from './legends.js'

export const START = { w: 8, h: 6 }, MAX = 10, WIDEN_COST = 10000
export const DIR = ['남', '서', '북', '동'], DIR_ARROW = ['▼', '◀', '▲', '▶']
export const COLOR = { c: ['청', '동'], r: ['적', '남'], y: ['황', '중'], w: ['백', '서'], k: ['흑', '북'] }
export const LAYER = { f: '바닥', g: '깔개', w: '벽' }
const F = Object.fromEntries(FURN.map(([id, name, t, p, l, w, h, c, , , cat, desc]) => [id, { id, name, px: { t, p }, l, w, h, c, cat, desc }]))

// 이미 있는 물건 가운데 놓을 수 있는 것: [id, 겹, 가로, 세로, 오방색, 갈래]
const OLD_ITEMS = [
  ['cairn-model', 'f', 1, 1, 'y', 'relic'], ['small-altar', 'f', 1, 1, 'y', 'relic'], ['moss-pot', 'f', 1, 1, 'c', 'plant'], ['jangseung-piece', 'f', 1, 1, 'r', 'relic'], ['antler', 'w', 1, 1, 'y', 'relic'],
  ['ghostfire-lantern', 'f', 1, 1, 'r', 'light'], ['nw-five-color-lantern', 'f', 1, 1, 'y', 'light'], ['nw-soul-lamp', 'f', 1, 1, 'w', 'light'], ['soul-lantern', 'f', 1, 1, 'k', 'light'], ['tp-moss-lamp', 'f', 1, 1, 'c', 'light'], ['tp-star-lantern', 'f', 1, 1, 'c', 'light'], ['tp-galaxy-lantern', 'f', 1, 1, 'k', 'light'],
  ['crystal', 'f', 1, 1, 'w', 'relic'], ['gogok', 'f', 1, 1, 'c', 'relic'], ['pinecone', 'f', 1, 1, '', 'relic'], ['stone', 'f', 1, 1, '', 'relic'], ['small-pot', 'f', 1, 1, '', 'kitchen'], ['lightning-jujube', 'w', 1, 1, 'r', 'relic'], ['goral-horn', 'w', 1, 1, 'w', 'relic'], ['turtle-shell', 'w', 1, 1, 'k', 'relic'],
  ['spirit-orb', 'f', 1, 1, 'w', 'relic'], ['starlight', 'f', 1, 1, 'y', 'light'], ['darkness', 'f', 1, 1, 'k', 'relic'], ['tp-haetae-horn', 'w', 1, 1, 'y', 'relic'], ['tp-moonstone', 'f', 1, 1, 'w', 'relic'], ['nw-straw-doll', 'f', 1, 1, '', 'toy'], ['yarn-doll', 'f', 1, 1, 'r', 'toy'], ['curse-doll', 'f', 1, 1, 'k', 'toy'], ['nw-ink-glow-charm', 'w', 1, 1, 'k', 'relic'],
]
export const EXTRA = Object.fromEntries(OLD_ITEMS.map(([id, l, w, h, c, cat]) => [id, { id, l, w, h, c, cat }]))
// 기념품(거두면 다시 서랍으로 — 소지품을 쓰지 않는다)
const JUNK = [['장난감 오리', 'feather', 'yellow'], ['개구리 인형', 'doll', 'green'], ['낡은 등불', 'lantern', 'gray'], ['종이배', 'letter', 'white'], ['깨진 청동거울', 'mirror', 'jade'], ['오래된 신위', 'plaque', 'dbrown'], ['낡은 오방기', 'flag', 'gray']]
export const SOUV = {
  ...Object.fromEntries(JUNK.map(([n, t, p]) => [`junk:${n}`, { id: `junk:${n}`, name: n, px: { t, p }, l: t === 'mirror' || t === 'flag' ? 'w' : 'f', w: 1, h: 1, c: '', cat: 'toy', desc: '물속에서 건진 것. 팔기보다 놓는 맛이 있다.' }])),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`ch:${n}`, { id: `ch:${n}`, name: `제${n}장 기념 액자`, px: { t: 'frame', p: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'white'][n - 1] }, l: 'w', w: 1, h: 1, c: '', cat: 'trophy', desc: `본편 ${n}장을 마치고 받은 액자.` }])),
  ...Object.fromEntries(Array.from({ length: 11 }, (_, i) => i + 1).map((n) => [`tier:${n}`, { id: `tier:${n}`, name: n > 10 ? '天外天 패' : `추가전투 ${n}단계 패`, px: { t: 'plaque', p: ['brown', 'tan', 'green', 'jade', 'sky', 'blue', 'purple', 'crimson', 'red', 'gold', 'white'][n - 1] }, l: 'w', w: 1, h: 1, c: '', cat: 'trophy', desc: '남에게 보여 주려고 만든 패. 이긴 상대의 이름은 뒷면에 적혀 있다.' }])),
  'all-spots': { id: 'all-spots', name: '물길 완성 상패', px: { t: 'crown', p: 'cyan' }, l: 'w', w: 1, h: 1, c: '', cat: 'trophy', desc: '물고기 200종을 적은 사람에게 용왕이 보냈다는 상패.' },
}
// 전 주인이 남긴 가구: 가게에도 제작법에도 없는 모양. 흔적 글이 붙어 있다.
export const OLDS = {
  'old-chair': { name: '다리 하나 짧은 의자', px: { t: 'chair', p: 'gray' }, l: 'f', w: 1, h: 1, c: '', cat: 'seat', note: '바닥에 칼로 새긴 글: "여기 앉으면 창이 제일 잘 보인다. 2019."' },
  'old-desk': { name: '낙서투성이 책상', px: { t: 'desk', p: 'dgray' }, l: 'f', w: 2, h: 1, c: 'k', cat: 'study', note: '서랍 안쪽: "시험 끝나면 이거 지운다" — 지워지지 않았다.' },
  'old-chest': { name: '열리지 않는 궤', px: { t: 'chest', p: 'dgreen' }, l: 'f', w: 2, h: 1, c: 'c', cat: 'store', note: '자물쇠에 묶인 쪽지: "열지 마. 진짜로. 나는 열었어."' },
  'old-screen': { name: '구멍 난 병풍', px: { t: 'screen', p: 'gray' }, l: 'f', w: 2, h: 1, c: 'w', cat: 'screen', note: '구멍마다 눈높이가 다르다. 네 사람이 살았던 방이다.' },
  'old-lamp': { name: '심지 없는 촛대', px: { t: 'candlestick', p: 'red' }, l: 'f', w: 1, h: 1, c: 'r', cat: 'light', note: '받침 밑: "불 켜고 자지 말 것. 불이 먼저 잠든다."' },
  'old-pot': { name: '빈 화분', px: { t: 'potplant', p: 'gray' }, l: 'f', w: 1, h: 1, c: '', cat: 'plant', note: '흙 속에서 나온 이름표: 「콩이」. 콩은 아니었던 것 같다.' },
  'old-mirror': { name: '금 간 거울', px: { t: 'mirror', p: 'white' }, l: 'w', w: 1, h: 1, c: 'w', cat: 'relic', note: '뒷면: "웃고 있으면 내가 아니다."' },
  'old-scroll': { name: '반만 남은 족자', px: { t: 'scroll', p: 'gray' }, l: 'w', w: 1, h: 2, c: 'k', cat: 'relic', note: '남은 글자는 「⋯⋯하지 말고 돌아올 것」.' },
  'old-bed': { name: '꺼진 침상', px: { t: 'bed', p: 'gray' }, l: 'f', w: 3, h: 2, c: '', cat: 'bed', note: '한쪽만 깊이 꺼져 있다. 늘 벽 쪽으로 돌아누워 잤나 보다.' },
  'old-stove': { name: '재만 남은 화로', px: { t: 'brazier', p: 'black' }, l: 'f', w: 1, h: 1, c: 'k', cat: 'kitchen', note: '재 속의 타다 만 편지: "엄마, 여기 밥은 잘 나와요."' },
  'old-nest': { name: '주인 없는 둥지', px: { t: 'nest', p: 'gray' }, l: 'f', w: 1, h: 1, c: 'y', cat: 'nest', note: '깃털 하나가 남아 있다. 어떤 신수의 것인지 아무도 모른다.' },
  'old-shelf': { name: '기울어진 선반', px: { t: 'shelf', p: 'gray' }, l: 'w', w: 2, h: 1, c: '', cat: 'store', note: '연필로 그은 키 재기 눈금. 맨 위 눈금만 이름이 지워져 있다.' },
}
export const MARK = { plain: '평범한 가구', seal: '문장이 있는 가구', curse: '저주 받은 가구' }

export const WALLS = [['base', '검은 벽돌', 0, '#16202e', '#1d2a3a'], ['hanji', '한지 벽', 800, '#cbbf9f', '#bcae8b'], ['azalea', '진달래 꽃벽', 1500, '#7c4a5b', '#8c5868'], ['indigo', '쪽빛 벽', 1500, '#23406b', '#2b4d7f'], ['moss', '이끼 벽', 2000, '#33513a', '#3d6046'], ['gold', '금박 벽', 6000, '#7f6428', '#94762f'], ['night', '별밤 벽', 6000, '#120f2b', '#1c183f']]
export const FLOORS = [['base', '줄 그은 검은 바닥', 0, '#0d1520', '#e8e2cf'], ['wood', '마룻바닥', 800, '#5a4028', '#6d4f33'], ['ondol', '장판', 1000, '#b08c4c', '#a27f42'], ['stone', '돌바닥', 1500, '#454c55', '#535b65'], ['snow', '눈밭', 3000, '#c6d2dc', '#b5c4d1'], ['water', '물 위', 5000, '#1f4a63', '#2a5d7b'], ['cloud', '구름 위', 8000, '#8ea5c4', '#9fb4d0']]

export const blank = () => ({ ...START, wall: 'base', floor: 'base', own: { wall: ['base'], floor: ['base'] }, items: [], olds: [], found: null, feats: {}, prints: {} })
export const roomOf = (p) => ({ ...blank(), ...(p?.room ?? {}) })
const itemName = (id) => globalThis.__BRY_ITEM_NAME?.(id) ?? id

/** 놓은 것 하나의 정보. 모르는 것이면 null (남의 방 자료도 이걸로 거른다) */
export function defOf(it, room) {
  if (!it) return null
  if (it.k === 'i') {
    const f = F[it.id]; if (f) return f.px.t === 'fishprint' && it.f && FISH[it.f] ? { ...f, name: `${FISH[it.f].name} 어탁`, w: (it.cm || 0) >= 30 ? 2 : 1, print: it.f, cm: it.cm } : f
    const e = EXTRA[it.id]; return e ? { ...e, name: itemName(it.id), item: true, desc: '' } : null
  }
  if (it.k === 's') return SOUV[it.id] ?? null
  if (it.k === 'p') return FISH[it.id] ? { id: it.id, name: `${FISH[it.id].name} 어탁`, px: { t: 'fishprint', p: legendOf(it.id) ? 'gold' : 'rice' }, l: 'w', w: (it.cm || 0) >= 30 ? 2 : 1, h: 1, c: '', cat: 'print', print: it.id, cm: it.cm, desc: '한지에 먹으로 뜬 어탁.' } : null
  if (it.k === 'o') { const o = room?.olds?.[it.id], d = o && OLDS[o.o]; return d ? { ...d, id: it.id, desc: d.note, mark: o.mark, known: o.known } : null }
  if (it.k === 'n') return { id: it.id, name: itemName(it.id), item: true, l: 'w', w: 1, h: 1, c: '', cat: 'weapon', desc: '벽에 걸어 둔 무구. 걸어 둔 동안에도 착용할 수 있다.' }
  return null
}
/** 방위를 반영한 크기 */
export const sizeOf = (it, d) => (d.l !== 'w' && (it.d || 0) % 2 ? [d.h, d.w] : [d.w, d.h])
export const windowX = (room) => Math.floor(room.w / 2)
/** 그 자리에 놓을 수 있는가. '' 이면 된다 */
export function placeErr(room, it, skip = -1) {
  const d = defOf(it, room); if (!d) return '놓을 수 없는 물건이다.'
  const [w, h] = sizeOf(it, d), W = room.w, H = d.l === 'w' ? 2 : room.h
  if (![it.x, it.y].every(Number.isInteger) || it.x < 0 || it.y < 0 || it.x + w > W || it.y + h > H) return `${d.l === 'w' ? '벽' : '방'} 밖으로 나간다. (이 물건은 ${w}×${h}칸)`
  if (d.l === 'w' && it.y === 0 && it.x <= windowX(room) && it.x + w > windowX(room)) return '창을 가릴 수는 없다.'
  for (let i = 0; i < room.items.length; i++) {
    if (i === skip) continue
    const o = room.items[i], od = defOf(o, room); if (!od || od.l !== d.l) continue
    const [ow, oh] = sizeOf(o, od)
    if (it.x < o.x + ow && it.x + w > o.x && it.y < o.y + oh && it.y + h > o.y) return `「${od.name}」이(가) 이미 놓여 있다.`
  }
  return ''
}

// ── 오방 기운 ──
export function zoneOf(room, it, d = defOf(it, room)) {
  if (!d) return ''
  if (d.l === 'w') return 'k'
  const [w, h] = sizeOf(it, d), dx = (it.x + w / 2) / room.w - 0.5, dy = (it.y + h / 2) / room.h - 0.5
  if (Math.abs(dx) <= 1 / 6 && Math.abs(dy) <= 1 / 6) return 'y'
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'c' : 'w') : dy > 0 ? 'r' : 'k'
}
export function giOf(room) {
  const hit = {}; let seal = 0, curse = 0
  for (const it of room.items) { const d = defOf(it, room); if (!d) continue; if (d.c && zoneOf(room, it, d) === d.c) hit[d.c] = true; if (d.mark === 'seal') seal = 1; if (d.mark === 'curse') curse = 1 }
  const n = Object.keys(hit).length
  return { hit, curse: !!curse, seal: !!seal, all: n === 5, level: Math.max(0, Math.min(5, n + seal - curse)) }
}
export const GI_TEXT = ['', '양호실 휴식으로 얻는 체력 · 의지력 +5%', '수련 보상 +5%', '잠 시간 −10분', '수련하는 동안 [쇠약]이 10% 빨리 풀린다', '오방 조화 — 하루 한 번, 수련이나 잠을 마치면 의지력 +20']

// ── 도전과제: 방이 그 모양인 동안 늘 듣는 작은 기능(칭호와 같은 크기 · 갈래마다 하나) ──
const STAT = { insight: '안목', aggression: '호전', endurance: '인내', control: '절제', agility: '신속', comprehension: '이해' }
const facts = (room) => {
  const all = room.items.map((it) => ({ it, d: defOf(it, room) })).filter((x) => x.d)
  const fl = all.filter((x) => x.d.l === 'f'), wl = all.filter((x) => x.d.l === 'w'), rug = all.filter((x) => x.d.l === 'g')
  const area = (l) => l.reduce((n, { it, d }) => { const [w, h] = sizeOf(it, d); return n + w * h }, 0)
  const dirs = [0, 1, 2, 3].map((k) => fl.filter((x) => (x.it.d || 0) === k).length)
  return { all, fl, wl, rug, dirs, full: area(fl) === room.w * room.h, wallFull: area(wl) === room.w * 2 - 1, only: (cats) => fl.length > 0 && fl.every((x) => cats.includes(x.d.cat)), room, gi: giOf(room) }
}
const mirror = ({ fl, room }) => {
  if (fl.length < 10) return false
  const key = ({ it, d }, flip) => { const [w, h] = sizeOf(it, d); return `${it.k}${it.k === 'o' ? d.name : it.id}|${flip ? room.w - it.x - w : it.x}|${it.y}|${w}×${h}` }
  const a = new Set(fl.map((x) => key(x))); return fl.every((x) => a.has(key(x, true)))
}
export const FEATS = [
  ['dirN', '등 돌린 방', '바닥 가구 8개 이상을 놓고 모두 북쪽을 보게 한다.', (f) => f.fl.length >= 8 && f.dirs[2] === f.fl.length, ['wakeSpirit', 6]],
  ['dirE', '해 뜨는 쪽으로', '바닥 가구 8개 이상을 놓고 모두 동쪽을 보게 한다.', (f) => f.fl.length >= 8 && f.dirs[3] === f.fl.length, ['gatherBonus', 4]],
  ['dirS', '손님맞이', '바닥 가구 8개 이상을 놓고 모두 남쪽을 보게 한다.', (f) => f.fl.length >= 8 && f.dirs[0] === f.fl.length, ['winMoney', 5]],
  ['dirW', '저무는 공부방', '바닥 가구 8개 이상을 놓고 모두 서쪽을 보게 한다.', (f) => f.fl.length >= 8 && f.dirs[1] === f.fl.length, ['lessonSpirit', 2]],
  ['dir4', '사방에 눈', '동 · 서 · 남 · 북을 보는 바닥 가구가 똑같은 수로, 각각 3개 이상 있다.', (f) => f.dirs.every((n) => n >= 3 && n === f.dirs[0]), ['statRefund', 5]],
  ['plants', '온실', '바닥을 화분만으로 8개 이상 꾸민다.', (f) => f.fl.length >= 8 && f.only(['plant']), ['harvestBonus', 7]],
  ['nests', '둥지 마을', '바닥을 신수 둥지만으로 6개 이상 꾸민다.', (f) => f.fl.length >= 6 && f.only(['nest']), ['trainSpirit', 5]],
  ['lights', '꺼지지 않는 방', '바닥을 촛대 · 화로 · 향로 · 등불만으로 8개 이상 꾸민다.', (f) => f.fl.length >= 8 && f.only(['light']), ['regen', 5]],
  ['kitchen', '여기가 급식실', '바닥을 소반 · 상 · 가마 · 항아리만으로 6개 이상 꾸민다.', (f) => f.fl.length >= 6 && f.only(['kitchen']), ['cookBonus', 5]],
  ['library', '지하 서고', '바닥을 책상과 책장만으로 6개 이상 꾸민다.', (f) => f.fl.length >= 6 && f.only(['study']), ['stat', 3, 'comprehension']],
  ['n20', '발 디딜 틈', '바닥 가구를 20개 이상 놓는다.', (f) => f.fl.length >= 20, ['discount', 3]],
  ['n40', '만물상', '바닥 가구를 40개 이상 놓는다.', (f) => f.fl.length >= 40, ['sell', 7]],
  ['full', '빈칸 없는 방', '바닥의 모든 칸을 가구로 채운다.', (f) => f.full, ['craftBonus', 5]],
  ['bigfull', '큰 것만 산다', '1×1 · 2×1 · 3×1 · 4×1 가구를 하나도 쓰지 않고 바닥의 모든 칸을 채운다.', (f) => f.full && f.fl.every((x) => x.d.w > 1 && x.d.h > 1), ['itemSave', 5]],
  ['empty', '무소유', '10×10으로 넓힌 방에 바닥 가구를 단 하나만 놓는다.', (f) => f.room.w === MAX && f.room.h === MAX && f.fl.length === 1 && !f.rug.length, ['winSpirit', 5]],
  ['wall', '벽지가 필요 없는 방', '창을 뺀 벽의 모든 칸을 채운다.', (f) => f.wallFull, ['dailyMoney', 20]],
  ['prints', '물속 같은 벽', '벽에 어탁을 8점 이상 건다.', (f) => f.wl.filter((x) => x.d.print).length >= 8, ['stat', 3, 'agility']],
  ['onecolor', '한 빛깔', '오방색이 있는 바닥 가구만 8개 이상, 모두 같은 색으로 놓는다.', (f) => f.fl.length >= 8 && !!f.fl[0].d.c && f.fl.every((x) => x.d.c === f.fl[0].d.c), ['stat', 3, 'endurance']],
  ['mirror', '거울방', '바닥 가구 10개 이상을 왼쪽과 오른쪽이 똑같게 놓는다.', mirror, ['stat', 3, 'control']],
  ['cursed', '제 발로 흉가', '저주 받은 가구 세 개를 정화하지 않고 함께 둔다.', (f) => f.all.filter((x) => x.d.mark === 'curse').length >= 3, ['stat', 3, 'aggression']],
  ['obang', '오방이 깃든 방', '다섯 방위에 제 색의 가구를 모두 맞춘다(오방 조화).', (f) => f.gi.all, ['stat', 3, 'insight']],
].map(([key, name, how, test, [type, v, stat]]) => ({ key, name, how, test, perk: { type, v, ...(stat ? { key: stat } : {}) } }))
const PT = { winMoney: (v) => `전투에서 이겨 받는 냥 +${v}%`, winSpirit: (v) => `전투에서 이겨 받는 영력 +${v}%`, lessonSpirit: (v) => `수업 보상을 받을 때 영력 +${v}`, craftBonus: (v) => `공작소 제작 때 ${v}% 확률로 하나 더`, cookBonus: (v) => `조리 때 ${v}% 확률로 하나 더`, gatherBonus: (v) => `개척 채집 · 수렵 성공 때 ${v}% 확률로 하나 더`, harvestBonus: (v) => `텃밭 수확 때 ${v}% 확률로 하나 더`, discount: (v) => `매점에서 살 때 ${v}% 덜 낸다`, sell: (v) => `매점에 팔 때 ${v}% 더 받는다`, statRefund: (v) => `육조를 올릴 때 쓴 영력의 ${v}%가 돌아온다`, trainSpirit: (v) => `수련을 끝까지 마치면 영력 +${v}%`, wakeSpirit: (v) => `잠을 끝까지 자고 일어나면 영력 +${v}`, regen: (v) => `영력 자연 회복 +${v}%`, dailyMoney: (v) => `하루 첫 접속 때 ${v}냥`, itemSave: (v) => `아이템을 쓸 때 ${v}% 확률로 줄지 않는다` }
export const perkText = (p) => (p.type === 'stat' ? `${STAT[p.key]} +${p.v}` : PT[p.type](p.v))
export const featsNow = (room) => { const f = facts(room); return FEATS.filter((x) => { try { return x.test(f) } catch { return false } }).map((x) => x.key) }
/** 지금 방이 주는 기능들 */
export const roomPerks = (p) => { if (!p?.room?.items?.length) return []; const on = featsNow(roomOf(p)); return FEATS.filter((x) => on.includes(x.key)).map((x) => x.perk) }

// ── 바꾸기(모두 { player } 또는 { error }) ──
const withRoom = (p, room) => ({ ...p, room })
const settle = (p, room, now = Date.now()) => { // 도전과제: 처음 이룬 때를 적어 둔다
  const got = featsNow(room).filter((k) => !room.feats?.[k])
  return { player: withRoom(p, got.length ? { ...room, feats: { ...room.feats, ...Object.fromEntries(got.map((k) => [k, now])) } } : room), feats: got }
}
const addInv = (inv, id, n) => { const o = { ...inv }; o[id] = (o[id] || 0) + n; if (o[id] <= 0) delete o[id]; return o }
// V.01-79 가방 속 물건도 함께 센다. 쓸 때는 소지품에서 먼저, 모자라면 가방에서 꺼낸다
const inBags = (p, id) => (p.bags ?? []).reduce((n, b) => n + Math.max(0, Number(b?.[id]) || 0), 0)
export const haveOf = (p, id) => Math.max(0, p.inventory?.[id] || 0) + inBags(p, id)
const take = (p, id, n = 1) => {
  const inv = Math.min(n, Math.max(0, p.inventory?.[id] || 0)); let left = n - inv
  const q = inv ? { ...p, inventory: addInv(p.inventory, id, -inv) } : p
  if (!left) return q
  return { ...q, bags: (p.bags ?? []).map((b) => { const k = Math.min(left, Math.max(0, Number(b?.[id]) || 0)); if (!k) return b; left -= k; return addInv(b, id, -k) }) }
}
/** 서랍: 지금 놓을 수 있는 것들. bag: 그 가운데 가방 속에 있는 수 */
export function drawer(p, { chapterDone = () => false, tierMax = 0, weapons = [] } = {}) {
  const room = roomOf(p), used = new Set(room.items.filter((x) => x.k !== 'i').map((x) => `${x.k}|${x.id}`)), out = []
  const push = (it, n = 1, bag = 0) => { const d = defOf(it, room); if (d) out.push({ it, d, n, bag }) }
  for (const f of FURN) if (haveOf(p, f[0]) > 0) push({ k: 'i', id: f[0] }, haveOf(p, f[0]), inBags(p, f[0]))
  for (const id of Object.keys(EXTRA)) if (haveOf(p, id) > 0) push({ k: 'i', id }, haveOf(p, id), inBags(p, id))
  const junk = p.fishing?.junk ?? {}, kinds = Object.keys(p.fishing?.dex ?? {}).length
  for (const s of Object.values(SOUV)) {
    if (used.has(`s|${s.id}`)) continue
    const [k, v] = s.id.split(':')
    if (k === 'junk' ? junk[v] > 0 : k === 'ch' ? chapterDone(Number(v)) : k === 'tier' ? tierMax >= Number(v) : kinds >= 200) push({ k: 's', id: s.id })
  }
  for (const [id, x] of Object.entries(room.prints ?? {})) if (!used.has(`p|${id}`) && !room.items.some((y) => y.k === 'i' && y.f === id && defOf(y, room)?.print)) push({ k: 'p', id, cm: x.cm })
  room.olds.forEach((o, i) => { if (o && !used.has(`o|${i}`)) push({ k: 'o', id: i }) })
  for (const w of weapons) if (!used.has(`n|${w}`)) push({ k: 'n', id: w })
  return out
}
const clean = (it, room) => { const d = defOf(it, room); return { k: it.k, id: it.id, x: it.x | 0, y: it.y | 0, d: d.l === 'w' ? 0 : (it.d | 0) % 4, ...(it.f ? { f: it.f, cm: it.cm } : {}), ...(it.k === 'p' ? { cm: it.cm } : {}) } }
export function place(p, it, opt = {}) {
  const room = roomOf(p)
  if (it.k === 'i') { if (!(haveOf(p, it.id) > 0)) return { error: '가지고 있지 않은 물건이다.' } } else if (!drawer(p, opt).some((x) => x.it.k === it.k && x.it.id === it.id)) return { error: '이미 놓았거나 놓을 수 없는 물건이다.' }
  const e = placeErr(room, it); if (e) return { error: e }
  const r = settle(p, { ...room, items: [...room.items, clean(it, room)] })
  return { ...r, player: it.k === 'i' ? take(r.player, it.id) : r.player }
}
export function change(p, i, patch) { // 옮기기 · 돌리기
  const room = roomOf(p), cur = room.items[i]; if (!cur) return { error: '그 자리에는 아무것도 없다.' }
  const it = { ...cur, ...patch }, e = placeErr(room, it, i); if (e) return { error: e }
  return settle(p, { ...room, items: room.items.map((x, j) => (j === i ? clean(it, room) : x)) })
}
export function lift(p, i) {
  const room = roomOf(p), cur = room.items[i]; if (!cur) return { error: '그 자리에는 아무것도 없다.' }
  const fishBack = cur.k === 'i' && F[cur.id]?.cat === 'fish' && cur.f
  const r = settle(p, { ...room, items: room.items.filter((_, j) => j !== i) })
  let q = cur.k === 'i' ? { ...r.player, inventory: addInv(p.inventory ?? {}, cur.id, 1) } : r.player
  if (fishBack) q = release(q, cur.f)
  return { ...r, player: q, released: fishBack ? FISH[cur.f]?.name : null }
}
export function liftAll(p) { let q = p, n = 0; while (roomOf(q).items.length) { q = lift(q, roomOf(q).items.length - 1).player; n++ } return { player: q, n } }
const release = (p, f) => { const fs = p.fishing ?? {}, dex = { ...(fs.dex ?? {}) }; if (dex[f]) dex[f] = { ...dex[f], rel: (dex[f].rel || 0) + 1 }; return { ...p, fishing: { ...fs, dex, released: (fs.released || 0) + 1 } } }
export function widen(p, axis, free = false) {
  const room = roomOf(p); if (axis !== 'w' && axis !== 'h') return { error: '가로 또는 세로를 고르자.' }
  if (room[axis] >= MAX) return { error: `${axis === 'w' ? '가로' : '세로'}는 더 넓힐 수 없다.` }
  if (!free && (p.money || 0) < WIDEN_COST) return { error: `냥이 모자란다. (${WIDEN_COST.toLocaleString()}냥)` }
  const r = settle(p, { ...room, [axis]: Math.min(MAX, room[axis] + 2) })
  return { ...r, player: { ...r.player, money: (p.money || 0) - (free ? 0 : WIDEN_COST) } }
}
export function theme(p, kind, id, free = false) {
  const room = roomOf(p), t = (kind === 'wall' ? WALLS : FLOORS).find((x) => x[0] === id); if (!t) return { error: '없는 것이다.' }
  if (room.own[kind]?.includes(id)) return { player: withRoom(p, { ...room, [kind]: id }) }
  if (!free && (p.money || 0) < t[2]) return { error: `냥이 모자란다. (${t[2].toLocaleString()}냥)` }
  return { player: { ...withRoom(p, { ...room, [kind]: id, own: { ...room.own, [kind]: [...(room.own[kind] ?? ['base']), id] } }), money: (p.money || 0) - (free ? 0 : t[2]) }, bought: t[1] }
}
/** 어탁 뜨기: ★★(대물)을 채운 어종, 한지 1 + 먹 1 */
export function makePrint(p, f, now = Date.now()) {
  const room = roomOf(p), rec = p.fishing?.dex?.[f]; if (!rec?.big || !FISH[f]) return { error: '대물(★★)을 낚은 물고기만 어탁으로 뜰 수 있다.' }
  if (room.prints[f]) return { error: '이미 뜬 어탁이다.' }
  if (!(haveOf(p, 'hanji') > 0 && haveOf(p, 'inkstick') > 0)) return { error: '한지 1장과 먹 1개가 있어야 한다.' }
  return { player: take(take(withRoom(p, { ...room, prints: { ...room.prints, [f]: { cm: rec.best, at: now, spots: rec.spots } } }), 'hanji'), 'inkstick') }
}
/** 틀에 어탁을 끼우거나, 어항에 물고기를 넣는다(f 가 없으면 비운다) */
export function fill(p, i, { f = null, basket = null } = {}) {
  const room = roomOf(p), cur = room.items[i], d = cur && F[cur.id]; if (!d) return { error: '넣을 수 없는 가구다.' }
  if (d.px.t === 'fishprint') {
    if (f && !room.prints[f]) return { error: '먼저 어탁을 떠야 한다.' }
    if (f && room.items.some((x) => (x.k === 'p' && x.id === f) || (x !== cur && x.f === f && F[x.id]?.px.t === 'fishprint'))) return { error: '이미 걸어 둔 어탁이다.' }
    const it = { ...cur }; delete it.f; delete it.cm; if (f) { it.f = f; it.cm = room.prints[f].cm }
    const e = placeErr(room, it, i); if (e) return { error: `${e} (30cm가 넘는 어탁은 두 칸을 쓴다)` }
    return settle(p, { ...room, items: room.items.map((x, j) => (j === i ? it : x)) })
  }
  if (d.cat !== 'fish') return { error: '넣을 수 없는 가구다.' }
  let q = p; const it = { ...cur }
  if (cur.f) { q = release(q, cur.f); delete it.f; delete it.cm }
  if (basket != null) {
    const b = q.fishing?.basket ?? [], c = b[basket]; if (!c || c.t === 'j') return { error: '어망에 그 물고기가 없다.' }
    if (c.t === 'l') return { error: '전설은 어항에 가둘 수 없다. 어탁으로 걸어 두자.' }
    it.f = c.f; it.cm = c.cm; q = { ...q, fishing: { ...q.fishing, basket: b.filter((_, j) => j !== basket) } }
  }
  return settle(q, { ...room, items: room.items.map((x, j) => (j === i ? it : x)) })
}

// ── 전 주인이 남긴 물건 · 저주 괴이 ──
export const FIND_CHANCE = 0.05
const pick = (a, rng) => a[Math.floor(rng() * a.length)]
/** [내 기숙사]에 들어올 때 한 번. { player, found?, ghost? } */
export function enter(p, { night = false } = {}, rng = Math.random) {
  const room = roomOf(p); let q = p, found = false
  if (!room.found && rng() < FIND_CHANCE) { const r = rng(); q = withRoom(p, { ...room, found: { o: pick(Object.keys(OLDS), rng), mark: r < 0.7 ? 'plain' : r < 0.9 ? 'seal' : 'curse' } }); found = true }
  const cur = room.items.findIndex((it) => defOf(it, room)?.mark === 'curse')
  const ghost = cur >= 0 && rng() < (night ? 0.03 : 0.01)
  return { player: q, found, ghost: ghost ? room.items[cur].id : null }
}
/** 천을 걷고 살핀다: 안목으로 문장이, 이해로 저주가 보인다 */
export function inspect(p, stats = {}, rng = Math.random) {
  const room = roomOf(p), f = room.found; if (!f) return { error: '살필 것이 없다.' }
  if (f.seen) return { player: p }
  const known = f.mark === 'curse' ? rng() < Math.min(0.95, 0.25 + (stats.comprehension || 0) * 0.02) : rng() < Math.min(0.95, 0.25 + (stats.insight || 0) * 0.02)
  return { player: withRoom(p, { ...room, found: { ...f, seen: true, known } }), known }
}
export const PURIFY = ['nurse-salt-pouch', 'green-charm', 'exorcism-gate', 'cinnabar-charm']
const SCRAP = ['fine-woodchip', 'nail', 'twine', 'cloth-scrap', 'hanji']
const purifyWith = (p) => PURIFY.find((id) => haveOf(p, id) > 0)
export function decide(p, how, rng = Math.random) {
  const room = roomOf(p), f = room.found; if (!f?.seen) return { error: '먼저 천을 걷고 살피자.' }
  if (how === 'keep') return { player: withRoom(p, { ...room, found: null, olds: [...room.olds, { o: f.o, mark: f.mark, known: f.known }] }) }
  if (how === 'drop') { const id = pick(SCRAP, rng), n = 1 + Math.floor(rng() * 3); return { player: { ...withRoom(p, { ...room, found: null }), inventory: addInv(p.inventory ?? {}, id, n) }, gain: { [id]: n } } }
  const use = purifyWith(p); if (!use) return { error: '정화할 것이 없다. (정화 소금 봉투 · 녹색 부적 · 축귀문 · 주사 호신부)' }
  return { player: take(withRoom(p, { ...room, found: null, olds: [...room.olds, { o: f.o, mark: f.mark === 'curse' ? 'seal' : f.mark, known: true }] }), use), used: use, was: f.mark }
}
/** 놓아 둔(또는 서랍 속) 전 주인의 가구를 정화한다. free: 괴이를 이겼을 때 */
export function purify(p, oldIdx, free = false) {
  const room = roomOf(p), o = room.olds[oldIdx]; if (!o) return { error: '없는 가구다.' }
  const use = free ? null : purifyWith(p); if (!free && !use) return { error: '정화할 것이 없다. (정화 소금 봉투 · 녹색 부적 · 축귀문 · 주사 호신부)' }
  const q = withRoom(p, { ...room, olds: room.olds.map((x, i) => (i === oldIdx ? { ...x, mark: x.mark === 'curse' ? 'seal' : x.mark, known: true } : x)) })
  return { player: use ? take(q, use) : q, used: use, was: o.mark }
}
/** 남에게 보여 줄 방 자료(소지품 등은 빠진다) */
export const shareOf = (p) => { const r = roomOf(p); return { v: 1, w: r.w, h: r.h, wall: r.wall, floor: r.floor, items: r.items, olds: r.olds.map((o) => (o ? { o: o.o, mark: o.known ? o.mark : 'plain' } : null)), gi: giOf(r).level, feats: Object.keys(r.feats ?? {}).length, prints: Object.fromEntries(Object.entries(r.prints ?? {}).filter(([f]) => r.items.some((x) => x.id === f || x.f === f))) } }
/** 남의 방 자료를 안전하게 */
export function cleanShare(d) {
  const n = (v, a, b, z) => (Number.isInteger(v) && v >= a && v <= b ? v : z)
  const room = { ...blank(), w: n(d?.w, 8, MAX, 8), h: n(d?.h, 6, MAX, 6), wall: WALLS.some((x) => x[0] === d?.wall) ? d.wall : 'base', floor: FLOORS.some((x) => x[0] === d?.floor) ? d.floor : 'base', olds: Array.isArray(d?.olds) ? d.olds.slice(0, 200) : [], prints: d?.prints && typeof d.prints === 'object' ? d.prints : {}, items: [] }
  for (const it of Array.isArray(d?.items) ? d.items.slice(0, 260) : []) if (it && !placeErr(room, it)) room.items.push(it)
  return room
}
