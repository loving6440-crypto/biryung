// 비령 V.01-76 — 내 기숙사 꾸미기 · 다른 기숙사 구경하기. 규칙은 roomRules.js, 저장은 bridge.api.roomAct, 서버는 bry_dorm_*.
import { useEffect, useMemo, useRef, useState } from 'react'
import { PIXEL_TEMPLATES, PIXEL_PALETTES } from '../../biryeong/reskin.data.js'
import ItemIcon from '@vault/ui/components/ItemIcon.jsx'
import { itemOf } from '@vault/game/items.js'
import { bridge } from './bridge.js'
import * as R from './roomRules.js'
import { FISH } from './fishData.js'
import { weatherAt, kst } from './weather.js'
import { josa } from './beasts.js'

const C = 16 // 한 칸
const Btn = ({ on, children, ghost, ...rest }) => <button type="button" onClick={on} className={ghost ? 'flat-btn-ghost' : 'flat-btn'} {...rest}>{children}</button>
const act = (kind, a) => bridge.api?.roomAct?.(kind, a) ?? { error: '아직 준비 중이다.' }
const call = (name, args) => globalThis.BiryeongAuth.call(name, args)
const online = () => !!(globalThis.BiryeongAuth?.server && globalThis.BiryeongAuth?.token?.())

/* ── 도트 그리기 ── */
const pxOf = (d) => d.px ?? itemOf(d.id)?.pixel ?? { t: 'box', p: 'gold' }
const cache = new Map()
function dots({ t, p }) {
  const key = `${t}:${p}`; if (cache.has(key)) return cache.get(key)
  const g = PIXEL_TEMPLATES[t] ?? PIXEL_TEMPLATES.box, [a, b, c, d] = PIXEL_PALETTES[p] ?? PIXEL_PALETTES.gold, col = { k: '#07101b', a, b, c, d }, by = {}
  // 빈 테두리를 잘라 칸에 꽉 차게
  let x0 = 12, x1 = -1, y0 = 12, y1 = -1
  g.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (col[r[x]]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } })
  g.forEach((r, y) => { let x = 0; while (x < r.length) { const f = col[r[x]]; if (!f) { x++; continue } let e = x; while (e < r.length && r[e] === r[x]) e++; (by[f] ??= []).push(`M${x} ${y}h${e - x}v1h-${e - x}z`); x = e } })
  const out = { box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], paths: Object.entries(by).map(([f, d2]) => <path key={f} d={d2.join('')} fill={f} />) }
  cache.set(key, out); return out
}
function Piece({ it, d, oy, sel, edit, dim, onTap }) {
  const [w, h] = R.sizeOf(it, d), px = pxOf(d), s = dots(px), [bx, by, bw, bh] = s.box, X = it.x * C, Y = it.y * C + oy, dir = d.l === 'w' ? 0 : it.d || 0
  const pad = d.l === 'g' ? 0 : 1, W = w * C - pad * 2, H = h * C - pad * 2
  const back = dir === 2, side = dir % 2 === 1
  // 옆을 볼 때는 그림을 눌러 옆모습처럼, 뒤돌아 있으면 어둡게
  const sx = W / bw, sy = H / bh, flip = dir === 1
  return (
    <g onClick={onTap} style={{ cursor: onTap ? 'pointer' : undefined }} opacity={dim ? 0.45 : 1} data-room-piece={d.name}>
      <rect x={X} y={Y} width={w * C} height={h * C} fill="transparent" />
      <g transform={`translate(${X + pad + (flip ? W : 0)} ${Y + pad}) scale(${flip ? -sx : sx} ${sy}) translate(${-bx} ${-by})`} style={{ filter: back ? 'brightness(.55) saturate(.7)' : side ? 'brightness(.85)' : undefined }}>{s.paths}</g>
      {d.mark === 'curse' && d.known && <circle className="room-curse" cx={X + w * C - 3} cy={Y + 3} r="2" fill="#a33bd6" />}
      {d.mark === 'seal' && d.known && <circle cx={X + w * C - 3} cy={Y + 3} r="2" fill="#f0c95a" />}
      {it.f && d.cat === 'fish' && <path className="room-fish" d={`M${X + w * C / 2 - 3} ${Y + h * C / 2}l3 -2l3 2l2 -2v4l-2 -2l-3 2z`} fill="#ffd9a8" />}
      {edit && d.l !== 'w' && <text x={X + w * C - 1} y={Y + h * C - 1} textAnchor="end" fontSize="5" fill="#ffe7a8" stroke="#07101b" strokeWidth=".8" paintOrder="stroke">{R.DIR_ARROW[dir]}</text>}
      {sel && <rect x={X + 0.5} y={Y + 0.5} width={w * C - 1} height={h * C - 1} fill="none" stroke="#ffd873" strokeWidth="1" strokeDasharray="2 1.5" />}
    </g>
  )
}
/** 작은 사람(도트). 누우면 옆으로 */
const Kid = ({ x, y, lie, hue = '#c9a5d8', name }) => (
  <g transform={lie ? `translate(${x} ${y}) rotate(-90) translate(-5 -4)` : `translate(${x - 5} ${y - 13})`}>
    <path d="M3 0h4v1h1v3h-1v1h-4v-1h-1v-3h1z" fill="#2a2030" /><path d="M3 2h4v2h-4z" fill="#f3d3bd" /><path d="M2 5h6v5h-6z" fill={hue} /><path d="M3 10h1.6v3h-1.6zM5.4 10h1.6v3h-1.6z" fill="#23303f" />
    {name && !lie && <text x="5" y="-1.5" textAnchor="middle" fontSize="4.4" fill="#fff6dd" stroke="#07101b" strokeWidth="1" paintOrder="stroke">{name}</text>}
  </g>
)
export function RoomView({ room, edit = false, layer = null, sel = -1, ghost = null, onCell, onPiece, people = [], sleeping = false, training = false, found = false, onFound, compass = false }) {
  const now = Date.now(), hour = kst(now).getUTCHours(), night = hour >= 19 || hour < 6, w = weatherAt(now).weather
  const wall = R.WALLS.find((x) => x[0] === room.wall) ?? R.WALLS[0], floor = R.FLOORS.find((x) => x[0] === room.floor) ?? R.FLOORS[0]
  const W = room.w * C, wh = 2 * C, H = wh + room.h * C, wx = R.windowX(room) * C
  const list = room.items.map((it, i) => ({ it, i, d: R.defOf(it, room) })).filter((x) => x.d)
  const order = { w: 0, g: 1, f: 2 }; list.sort((a, b) => order[a.d.l] - order[b.d.l] || a.it.y - b.it.y)
  const bed = list.find((x) => x.d.cat === 'bed'), [bw, bh] = bed ? R.sizeOf(bed.it, bed.d) : [0, 0]
  const tap = (e) => { if (!onCell) return; const r = e.currentTarget.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * room.w), yy = (e.clientY - r.top) / r.height * H; onCell(x, yy < wh ? Math.floor(yy / C) : Math.floor((yy - wh) / C), yy < wh ? 'w' : 'f') }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="room-svg" shapeRendering="crispEdges" role="img" aria-label={`${room.w}×${room.h} 방`} onClick={tap} data-room-view={`${room.w}x${room.h}`}>
      <rect width={W} height={wh} fill={wall[3]} />
      {Array.from({ length: 4 }, (_, r) => Array.from({ length: room.w * 2 + 1 }, (_, c) => <rect key={`${r}-${c}`} x={c * 8 - (r % 2) * 4 + 0.5} y={r * 8 + 0.5} width="7" height="7" fill={wall[4]} />))}
      {/* 창 */}
      <rect x={wx + 1} y="2" width="14" height="13" fill="#5f4a34" /><rect x={wx + 2} y="3" width="12" height="11" fill={night ? '#0b1030' : w === '비' || w === '천둥' ? '#5b6d80' : w === '안개' ? '#aab6bd' : w === '흐림' ? '#8797a5' : '#8fc7ea'} />
      {night ? <><rect x={wx + 10} y="4" width="3" height="3" fill="#f6e7a6" /><rect x={wx + 4} y="6" width="1" height="1" fill="#fff" /><rect x={wx + 7} y="10" width="1" height="1" fill="#fff" /></> : (w === '맑음' && <rect x={wx + 10} y="4" width="3" height="3" fill="#ffe28a" />)}
      {(w === '비' || w === '천둥') && [3, 6, 9, 12].map((x) => <rect key={x} className="room-rain" x={wx + x} y={4 + (x % 5)} width=".7" height="3" fill="#cfe3f3" />)}
      <rect x={wx + 7.5} y="3" width="1" height="11" fill="#5f4a34" />
      <rect y={wh} width={W} height={room.h * C} fill={floor[3]} />
      {room.floor === 'base' ? <g stroke={floor[4]} strokeWidth=".35" opacity=".5">{Array.from({ length: room.w + 1 }, (_, i) => <path key={i} d={`M${i * C} ${wh}V${H}`} />)}{Array.from({ length: room.h + 1 }, (_, i) => <path key={`h${i}`} d={`M0 ${wh + i * C}H${W}`} />)}</g>
        : Array.from({ length: room.h }, (_, y) => Array.from({ length: room.w }, (_, x) => (x + y) % 2 ? <rect key={`${x}-${y}`} x={x * C} y={wh + y * C} width={C} height={C} fill={floor[4]} opacity=".55" /> : null))}
      {edit && room.floor !== 'base' && <g stroke="#fff" strokeWidth=".25" opacity=".35">{Array.from({ length: room.w + 1 }, (_, i) => <path key={i} d={`M${i * C} ${wh}V${H}`} />)}{Array.from({ length: room.h + 1 }, (_, i) => <path key={`h${i}`} d={`M0 ${wh + i * C}H${W}`} />)}</g>}
      <rect y={wh - 1} width={W} height="1.5" fill="#07101b" />
      {list.map(({ it, d, i }) => <Piece key={`${i}-${it.k}-${it.id}`} it={it} d={d} oy={d.l === 'w' ? 0 : wh} sel={sel === i} edit={edit} dim={edit && layer && layer !== d.l} onTap={onPiece ? (e) => { if (onPiece(i, d) !== false) e.stopPropagation() } : undefined} />)}
      {ghost && ghost.map(([x, y, bad], i) => <rect key={i} x={x * C} y={y * C + wh} width={C} height={C} fill={bad ? '#d2455a' : '#7ee0a0'} opacity=".35" />)}
      {found && <g onClick={(e) => { e.stopPropagation(); onFound?.() }} style={{ cursor: 'pointer' }} data-room-found><path className="room-found" d={`M${W - 14} ${H - 2}v-7l2 -3h7l2 3v7z`} fill="#b9b3a3" stroke="#07101b" strokeWidth=".8" /><text x={W - 8.5} y={H - 14} textAnchor="middle" fontSize="6" fill="#ffe7a8" stroke="#07101b" strokeWidth=".8" paintOrder="stroke">?</text></g>}
      {compass && [['북', W / 2, wh + 6, 'k'], ['남', W / 2, H - 2, 'r'], ['서', 5, wh + room.h * C / 2 + 2, 'w'], ['동', W - 5, wh + room.h * C / 2 + 2, 'c'], ['중', W / 2, wh + room.h * C / 2 + 2, 'y']].map(([t, x, y, k]) => <text key={t} x={x} y={y} textAnchor="middle" fontSize="6" fontWeight="700" fill={{ c: '#8cc6f5', r: '#ff9a9a', y: '#ffe08a', w: '#ffffff', k: '#b9c4d8' }[k]} stroke="#07101b" strokeWidth="1.2" paintOrder="stroke" pointerEvents="none" data-room-compass={t}>{t}</text>)}
      {sleeping && <Kid lie x={bed ? (bed.it.x + bw / 2) * C : W / 2} y={wh + (bed ? (bed.it.y + bh / 2) * C : room.h * C / 2)} />}
      {training && <Kid x={W / 2} y={wh + room.h * C / 2 + 6} hue="#8ab6a6" />}
      {people.map((p, i) => <Kid key={p.username} x={(i + 1) * W / (people.length + 1)} y={H - 6 - (i % 2) * 8} hue={['#c9a5d8', '#e0a27a', '#8ab6d8', '#a8c98a', '#d8c37a'][i % 5]} name={p.name} />)}
      {sleeping && <rect width={W} height={H} fill="#03060f" opacity=".5" pointerEvents="none" />}
    </svg>
  )
}

const Info = ({ d, room, children }) => (
  <div className="ink-panel mt-3 rounded-xl p-4 text-sm text-paper/85" data-room-info>
    <p className="font-serif text-base text-gold">{d.name}{d.mark && <span className="ml-2 text-xs text-paper/70">{d.known || d.mark === 'seal' && d.known ? R.MARK[d.mark] : '전 주인의 가구'}</span>}</p>
    <p className="mt-1 text-xs leading-relaxed text-paper/70">{d.desc || itemOf(d.id)?.desc}{d.print && ` ${FISH[d.print]?.name} ${d.cm}cm${room.prints?.[d.print]?.at ? ` · ${new Date(room.prints[d.print].at).toLocaleDateString('ko-KR')}` : ''}`}</p>
    {children}
  </div>
)

const TABS = [['f', '바닥'], ['g', '깔개'], ['w', '벽'], ['theme', '벽지 · 바닥재'], ['size', '방 넓히기'], ['print', '어탁'], ['feats', '도전과제']]
export default function DormRoom({ sleeping, training }) {
  const api = bridge.api, player = api?.player, room = R.roomOf(player)
  const [edit, setEdit] = useState(false), [tab, setTab] = useState('f'), [hand, setHand] = useState(null), [dir, setDir] = useState(0), [sel, setSel] = useState(-1), [msg, setMsg] = useState(''), [moving, setMoving] = useState(false), [q, setQ] = useState(''), [seen, setSeen] = useState(false)
  const [, bump] = useState(0), say = (r, ok = '') => { setMsg(r?.error || ok || ''); if (r?.feats?.length) setMsg(`도전과제 달성 — ${r.feats.map((k) => R.FEATS.find((f) => f.key === k)?.name).join(' · ')}`); bump((n) => n + 1); return !r?.error }
  const items = useMemo(() => api?.roomDrawer?.() ?? [], [player?.inventory, player?.bags, player?.room, player?.fishing, player?.equip]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const r = act('enter'); if (r?.found) setMsg('방 구석에 천으로 덮인 무언가가 놓여 있다. 어제까지는 없던 것이다.'); if (r?.ghost) setMsg('방의 불이 깜빡인다. 저주 받은 가구가 살짝 떨린다⋯⋯.') }, [])
  if (!player) return null
  const gi = R.giOf(room), on = R.featsNow(room), cur = room.items[sel], cd = cur && R.defOf(cur, room)
  const shown = items.filter((x) => x.d.l === tab && (!q || x.d.name.includes(q.trim())))
  const pickKey = (it) => `${it.k}|${it.id}`
  const onCell = (x, y, zone) => {
    if (!edit) { setSel(-1); return }
    if (moving && cur) { if ((cd.l === 'w') !== (zone === 'w')) { setMsg(`${R.LAYER[cd.l]}에 놓는 물건이다.`); return } if (say(act('change', { i: sel, patch: { x, y } }))) setMoving(false); return }
    if (!hand) { setSel(-1); return }
    if ((hand.d.l === 'w') !== (zone === 'w')) { setMsg(`${R.LAYER[hand.d.l]}에 놓는 물건이다.`); return }
    if (say(act('place', { it: { ...hand.it, x, y, d: hand.d.l === 'w' ? 0 : dir } }))) { const left = api.roomDrawer().find((z) => pickKey(z.it) === pickKey(hand.it)); if (!left) setHand(null) }
  }
  const onPiece = (i, d) => { if (edit && (moving || (hand && hand.d.l !== d.l))) return false; setHand(null); setSel(sel === i ? -1 : i); setMoving(false); return true }
  const f = room.found
  const prints = Object.entries(player.fishing?.dex ?? {}).filter(([, r]) => r.big).map(([id, r]) => ({ id, r, name: FISH[id]?.name })).filter((x) => x.name)
  return (
    <section data-dorm-room>
      <div className="room-frame"><RoomView room={room} edit={edit} layer={edit && ['f', 'g', 'w'].includes(tab) ? tab : null} sel={sel} onCell={onCell} onPiece={onPiece} sleeping={!!sleeping} training={!!training} found={!!f} compass onFound={() => setSeen(true)} /></div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-paper/75" data-room-gi>
        <span>오방 기운 <b className="text-gold">{gi.level}</b> / 5</span>
        {Object.entries(R.COLOR).map(([k, [c, z]]) => <span key={k} className={`room-dir is-${k}${gi.hit[k] ? ' is-on' : ''}`} title={`${z}쪽에 ${c}색 가구`}>{z}{c}</span>)}
        {gi.curse && <span className="text-crimson">저주 −1</span>}{gi.seal && <span className="text-gold">문장 +1</span>}
        <span className="ml-auto">{room.w}×{room.h}</span>
      </div>
      <Status room={room} gi={gi} on={on} />
      {msg && <p className="mt-2 rounded-lg bg-gold-fill/15 px-3 py-2 text-sm text-paper" role="status" data-room-msg>{msg}</p>}
      {f && seen && (
        <div className="ink-panel mt-3 rounded-xl p-4 text-sm text-paper/85" data-room-old>
          {!f.seen ? <><p>천 아래로 가구의 모서리가 비친다.</p><div className="mt-3 flex gap-2"><Btn on={() => say(act('inspect'))} data-old-inspect="">천을 걷는다</Btn><Btn ghost on={() => setSeen(false)}>그냥 둔다</Btn></div></>
            : <><p className="font-serif text-base text-gold">{R.OLDS[f.o].name}</p><p className="mt-1 text-xs leading-relaxed text-paper/70">{R.OLDS[f.o].note}</p>
              <p className="mt-2">{f.known ? { plain: '아무것도 걸려 있지 않다. 그냥 낡은 가구다.', seal: '밑면에 작은 문장이 새겨져 있다. 방을 지켜 주는 문장이다.', curse: '나뭇결 사이로 검은 것이 배어 있다. 저주다. 두면 방의 기운이 내려가고, 밤에 무언가 나올지도 모른다.' }[f.mark] : '무언가 걸려 있는 것 같기도 하고, 아닌 것 같기도 하다. 정체를 알 수 없다.'}</p>
              <div className="mt-3 flex flex-wrap gap-2"><Btn on={() => say(act('decide', { how: 'keep' }), '서랍(바닥 · 벽 칸)에 넣어 두었다.')} data-old-keep="">둔다</Btn><Btn ghost on={() => { const r = act('decide', { how: 'purify' }); say(r, r.used ? `[${itemOf(r.used)?.name}]을(를) 써서 정화했다.${r.was === 'curse' ? ' 저주가 풀리고 그 자리에 문장이 드러났다.' : ''}` : '') }}>정화한다</Btn><Btn ghost on={() => { const r = act('decide', { how: 'drop' }); say(r, r.gain ? `부숴서 ${Object.entries(r.gain).map(([id, n]) => `${itemOf(id)?.name} ×${n}`).join(', ')}을(를) 건졌다.` : '') }}>갖다 버린다</Btn></div></>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn on={() => { if (edit) { act('save'); setMsg('방을 정리했다.') } setEdit(!edit); setHand(null); setSel(-1); setMoving(false) }} data-room-edit="">{edit ? '저장' : '고치기'}</Btn>
        {edit && <Btn ghost on={() => { if (window.confirm('놓은 것을 모두 거둘까요? 소지품과 서랍으로 돌아갑니다.')) say(act('liftAll'), '모두 거두었다.') }}>모두 거두기</Btn>}
      </div>
      {cur && cd && (
        <Info d={cd} room={room}>
          {edit && <div className="mt-3 flex flex-wrap gap-2">
            {cd.l !== 'w' && <Btn ghost on={() => say(act('change', { i: sel, patch: { d: ((cur.d || 0) + 1) % 4 } }))} data-room-turn="">돌리기 (지금 {R.DIR[cur.d || 0]}쪽)</Btn>}
            <Btn ghost on={() => { setMoving(!moving); setMsg(moving ? '' : '옮길 칸(왼쪽 위 모서리)을 누른다.') }}>{moving ? '옮기기 그만' : '옮기기'}</Btn>
            <Btn ghost on={() => { const r = act('lift', { i: sel }); if (say(r, r.released ? `어항의 ${r.released}을(를) 연못에 놓아주고 거두었다.` : '')) setSel(-1) }} data-room-lift="">거두기</Btn>
          </div>}
          {cur.k === 'o' && cd.mark === 'curse' && <div className="mt-3"><Btn ghost on={() => { const r = act('purify', { id: cur.id }); say(r, r.used ? `[${itemOf(r.used)?.name}]으로 정화했다. 저주가 풀리고 문장이 드러났다.` : '') }}>정화한다</Btn></div>}
          {cd.px?.t === 'fishprint' && cur.k === 'i' && <label className="mt-3 block text-xs">끼울 어탁 <select className="room-select" value={cur.f ?? ''} onChange={(e) => say(act('fill', { i: sel, f: e.target.value || null }))}><option value="">(비워 둔다)</option>{Object.entries(room.prints).map(([id, x]) => <option key={id} value={id}>{FISH[id]?.name} {x.cm}cm</option>)}</select></label>}
          {cd.cat === 'fish' && cur.k === 'i' && <label className="mt-3 block text-xs">어항 {cur.f ? `— ${FISH[cur.f]?.name} ${cur.cm}cm가 헤엄친다` : '— 비어 있다'} <select className="room-select" value="" onChange={(e) => say(act('fill', { i: sel, basket: e.target.value === 'x' ? null : Number(e.target.value) }), e.target.value === 'x' ? '연못에 놓아주었다.' : '어항에 넣었다.')}><option value="">어망에서 고르기…</option>{cur.f && <option value="x">놓아준다</option>}{(player.fishing?.basket ?? []).map((c, i) => (c.t !== 'j' && c.t !== 'l' ? <option key={i} value={i}>{c.name} {c.cm}cm</option> : null))}</select></label>}
          {cd.cat === 'nest' && <p className="mt-2 text-xs text-paper/70">{player.beasts?.list?.length ? `둥지 곁에서 「${player.beasts.list[0].name}」${josa(player.beasts.list[0].name, '이', '가')} 졸고 있다.` : '아직 찾아온 신수가 없다.'}</p>}
        </Info>
      )}
      {edit && (
        <div className="mt-4" data-room-drawer>
          <div className="flex flex-wrap gap-1.5" role="tablist">{TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} data-room-tab={id} onClick={() => { setTab(id); setHand(null) }} className={`rounded-lg px-3 py-1.5 text-xs ${tab === id ? 'bg-gold-fill/35 text-paper' : 'bg-edge/[0.07] text-paper/75'}`}>{label}</button>)}</div>
          {['f', 'g', 'w'].includes(tab) && <>
            <div className="mt-3 flex flex-wrap items-center gap-2"><input className="room-input" type="search" placeholder="서랍에서 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="서랍에서 찾기" />
              {tab !== 'w' && <span className="text-xs text-paper/70" data-room-dirs>방위 {R.DIR.map((n, i) => <button key={n} type="button" aria-pressed={dir === i} onClick={() => setDir(i)} className={`mx-0.5 rounded px-2 py-1 ${dir === i ? 'bg-gold-fill/40 text-paper' : 'bg-edge/[0.08]'}`}>{R.DIR_ARROW[i]} {n}</button>)}</span>}</div>
            <p className="mt-2 text-[11px] text-paper/60">물건을 고르고 방의 칸(왼쪽 위 모서리)을 누르면 놓인다. 놓인 것을 누르면 돌리기 · 옮기기 · 거두기. 동 · 서로 돌리면 가로와 세로가 바뀐다.</p>
            <div className="room-grid mt-2">{shown.map((x) => { const sel2 = !!hand && pickKey(hand.it) === pickKey(x.it); return <Card key={pickKey(x.it)} x={x} sel={sel2} on={() => { setHand(sel2 ? null : x); setSel(-1); setMoving(false) }} /> })}{!shown.length && <p className="text-xs text-paper/60" data-room-none><b>{q ? '찾는 가구가 없습니다.' : '[가구가 없습니다.]'}</b> 공작소의 #가구 제작법으로 만들거나 개척 · 낚시에서 모은다.</p>}</div></>}
          {tab === 'theme' && [['wall', '벽지', R.WALLS], ['floor', '바닥재', R.FLOORS]].map(([kind, label, list]) => <div key={kind} className="mt-3"><p className="text-xs text-paper/70">{label}</p><div className="mt-1 flex flex-wrap gap-2">{list.map(([id, name, price, a, b]) => { const own = room.own[kind]?.includes(id); return <button key={id} type="button" className={`room-card is-theme${room[kind] === id ? ' is-on' : ''}`} onClick={() => { const r = act('theme', { kind, id }); say(r, r.bought ? `${r.bought}을(를) 샀다.` : '') }}><i style={{ background: `linear-gradient(135deg,${a} 50%,${b} 50%)` }} /><span>{name}</span><small>{own ? (room[kind] === id ? '쓰는 중' : '가지고 있다') : `${price.toLocaleString()}냥`}</small></button> })}</div></div>)}
          {tab === 'size' && <div className="mt-3 text-sm text-paper/80"><p>생활관 사감에게 부탁해 한 번에 두 칸씩 넓힌다. (10×10까지 · 한 번에 {R.WIDEN_COST.toLocaleString()}냥 · 가진 냥 {Math.floor(player.money || 0).toLocaleString()})</p><div className="mt-3 flex gap-2"><Btn on={() => say(act('widen', { axis: 'w' }), '방이 옆으로 넓어졌다.')} disabled={room.w >= R.MAX}>가로 {room.w} → {Math.min(R.MAX, room.w + 2)}</Btn><Btn on={() => say(act('widen', { axis: 'h' }), '방이 앞으로 넓어졌다.')} disabled={room.h >= R.MAX}>세로 {room.h} → {Math.min(R.MAX, room.h + 2)}</Btn></div></div>}
          {tab === 'print' && <div className="mt-3 text-sm text-paper/80"><p className="text-xs text-paper/70">대물(★★)을 낚은 물고기를 한지 1장과 먹 1개로 뜬다. 뜬 어탁은 벽 칸에 걸거나 어탁 틀에 끼운다. 30cm가 넘으면 두 칸을 쓴다.</p><div className="room-list mt-2">{prints.map((x) => <div key={x.id} className="flex items-center gap-2"><span className="flex-1">{x.name} <small className="text-paper/60">{x.r.best}cm</small></span>{room.prints[x.id] ? <small className="text-paper/60">떠 두었다</small> : <Btn ghost on={() => say(act('print', { f: x.id }), `${x.name}의 어탁을 떴다.`)}>어탁 뜨기</Btn>}</div>)}{!prints.length && <p className="text-xs text-paper/60">아직 대물이 없다.</p>}</div></div>}
          {tab === 'feats' && <Feats room={room} on={on} />}
        </div>
      )}
      {!edit && <div className="mt-5" data-room-owned><p className="text-sm text-gold">놓을 수 있는 가구 <small className="text-paper/60">소지품과 가방을 모두 살폈다 · 누르면 바로 놓을 수 있다</small></p>
        {!items.length ? <p className="mt-2 text-sm text-paper/70" data-room-none>[가구가 없습니다.]</p> : ['f', 'g', 'w'].map((l) => { const mine = items.filter((x) => x.d.l === l); return <div key={l} className="mt-3"><p className="text-xs text-paper/70">{R.LAYER[l]} {mine.length}가지</p>{mine.length ? <div className="room-grid mt-1">{mine.map((x) => <Card key={pickKey(x.it)} x={x} on={() => { setEdit(true); setTab(l); setHand(x); setSel(-1); setMoving(false); setMsg(`「${x.d.name}」을(를) 들었다. 방의 칸을 누르면 놓인다.`) }} />)}</div> : <p className="mt-1 text-xs text-paper/60">[가구가 없습니다.]</p>}</div> })}</div>}
      {!edit && <details className="mt-4"><summary className="cursor-pointer text-sm text-gold">방 도전과제 {Object.keys(room.feats ?? {}).length} / {R.FEATS.length}</summary><Feats room={room} on={on} /></details>}
    </section>
  )
}
/** 놓을 수 있는 것 한 장 */
const Card = ({ x, sel = false, on }) => { const c = x.d.c && R.COLOR[x.d.c]; return (
  <button type="button" aria-pressed={sel} onClick={on} className={`room-card${sel ? ' is-on' : ''}`} data-room-pick={x.it.id}>
    <svg viewBox="0 0 12 12" width="34" height="34" shapeRendering="crispEdges" aria-hidden>{dots(pxOf(x.d)).paths}</svg><span>{x.d.name}{x.n > 1 ? ` ×${x.n}` : ''}</span>
    <small>{x.d.w}×{x.d.h}{c ? ` · ${c[0]}(${c[1] === '중' ? '가운데' : `${c[1]}쪽`})` : ''}{x.bag ? ` · 가방 ${x.bag}` : ''}</small>
  </button>) }
/** V.01-79 방위마다 무엇이 맞았는지 · 가구가 보는 쪽 · 지금 듣는 효과 */
function Status({ room, gi, on }) {
  const list = room.items.map((it) => ({ it, d: R.defOf(it, room) })).filter((x) => x.d), face = [0, 0, 0, 0]
  list.forEach((x) => { if (x.d.l === 'f') face[x.it.d || 0]++ })
  const perks = R.FEATS.filter((x) => on.includes(x.key))
  return (
    <div className="ink-panel mt-3 rounded-xl p-3 text-xs text-paper/85" data-room-status>
      <p className="text-sm text-gold">방위</p>
      <div className="mt-1 grid gap-1">{['c', 'r', 'y', 'w', 'k'].map((k) => { const [c, z] = R.COLOR[k], hit = list.filter((x) => x.d.c === k && R.zoneOf(room, x.it, x.d) === k).map((x) => x.d.name); return <p key={k} data-room-zone={z}><span className={`room-dir is-${k} is-on`}>{z}</span> {hit.length ? <>◆ {[...new Set(hit)].slice(0, 3).join(', ')}{new Set(hit).size > 3 ? ` 외 ${new Set(hit).size - 3}` : ''}</> : <span className="text-paper/60">◇ {c}색 가구를 {z === '중' ? '한가운데' : z === '북' ? '북쪽이나 벽' : `${z}쪽`}에 놓으면 맞는다</span>}</p> })}</div>
      <p className="mt-2 text-paper/75" data-room-faces>바닥 가구가 보는 쪽 — {[3, 1, 0, 2].map((i) => `${R.DIR[i]} ${face[i]}`).join(' · ')}</p>
      <p className="mt-3 text-sm text-gold">지금 듣는 효과</p>
      <div className="mt-1 grid gap-1" data-room-perks>
        {gi.level > 0 && R.GI_TEXT.slice(1, gi.level + 1).map((t) => <p key={t}>· {t} <small className="text-paper/60">오방 기운</small></p>)}
        {perks.map((x) => <p key={x.key}>· {R.perkText(x.perk)} <small className="text-paper/60">{x.name}</small></p>)}
        {!gi.level && !perks.length && <p className="text-paper/60">아직 없다. 방위에 맞는 색의 가구를 놓거나 아래 도전과제를 이루면 생긴다.</p>}
      </div>
    </div>
  )
}
const Feats = ({ room, on }) => (
  <div className="mt-3 space-y-1.5" data-room-feats><p className="text-[11px] text-paper/60">방이 그 모양인 동안 기능이 늘 듣는다(여럿이 함께 들을 수 있다). 한 번이라도 이룬 것은 ◆로 남는다.</p>
    {R.FEATS.map((f) => <div key={f.key} className={`room-feat${on.includes(f.key) ? ' is-on' : ''}`}><b>{room.feats?.[f.key] ? '◆' : '◇'} {f.name}</b><span>{f.how}</span><small>{R.perkText(f.perk)}{on.includes(f.key) ? ' — 지금 듣는 중' : ''}</small></div>)}</div>
)

/* ───────── 문 · 초대 · 구경 ───────── */
const ERR = { locked: '문이 잠겨 있다.', offline: '방 주인이 지금 접속해 있지 않다.', not_found: '그런 방이 없다.', already: '오늘은 이미 향을 꽂았다.', self: '내 방이다.', left: '방에서 나왔다.' }
const errOf = (e) => ERR[e?.message] || ERR[e?.code] || e?.message || '서버에 닿지 못했다.'
/** 같은 방에 있는 사람들과 짧은 대화 */
function useStay(host, onOut) {
  const [people, setPeople] = useState([]), [msgs, setMsgs] = useState([]), last = useRef(0), out = useRef(onOut); out.current = onOut
  const sync = async (body = '') => { try { const r = await call('bry_dorm_sync', { p_host: host, p_after: last.current, p_body: body }); setPeople(r.people || []); if (r.msgs?.length) { last.current = r.msgs[r.msgs.length - 1].id; setMsgs((m) => [...m, ...r.msgs].slice(-60)) } } catch (e) { if (['left', 'locked', 'offline'].includes(e?.message) || ['left', 'locked', 'offline'].includes(e?.code)) out.current?.(errOf(e)) } }
  useEffect(() => { if (!host || !online()) return undefined; sync(); const t = setInterval(() => { if (!document.hidden) sync() }, 7000); return () => { clearInterval(t); call('bry_dorm_leave', { p_host: host }).catch(() => {}) } }, [host]) // eslint-disable-line react-hooks/exhaustive-deps
  return { people, msgs, send: sync }
}
function Talk({ stay }) {
  const [t, setT] = useState(''), box = useRef(null)
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [stay.msgs.length])
  return <div className="mt-3" data-dorm-talk><div className="room-talk" ref={box}>{stay.msgs.map((m) => <p key={m.id}><b>{m.name}</b> {m.body}</p>)}{!stay.msgs.length && <p className="text-paper/50">함께 있는 사람과 짧은 말을 나눌 수 있다.</p>}</div><form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = t.trim(); if (v) { setT(''); stay.send(v) } }}><input className="room-input flex-1" maxLength={120} value={t} onChange={(e) => setT(e.target.value)} placeholder="짧은 말" aria-label="짧은 말" /><button type="submit" className="flat-btn">보내기</button></form></div>
}
export function DormDoor() {
  const [lock, setLock] = useState(null), [list, setList] = useState(null), [msg, setMsg] = useState(''), me = globalThis.BiryeongAuth?.user?.()?.username || '', stay = useStay(me, null)
  useEffect(() => { if (online()) call('bry_dorm_mine', {}).then((r) => { setLock(!!r.locked); if (r.incense) setMsg(`이번 주에 받은 향 ${r.incense}개`) }).catch(() => {}) }, [])
  if (!online()) return <p className="mt-4 text-xs text-paper/55">서버에 연결되면 문을 열고 잠그거나 다른 학생을 초대할 수 있다.</p>
  const guests = stay.people.filter((p) => p.username !== me)
  return (
    <div className="ink-panel mt-5 rounded-xl p-4 text-sm text-paper/85" data-dorm-door>
      <div className="flex flex-wrap items-center gap-2"><Btn ghost on={async () => { try { const r = await call('bry_dorm_lock', { p_locked: !lock }); setLock(!!r.locked); setMsg(r.locked ? '문을 잠갔다. 초대한 사람만 들어올 수 있다.' : '문을 열었다. 누구나 구경할 수 있다.') } catch (e) { setMsg(errOf(e)) } }} data-dorm-lock="">{lock ? '문을 연다' : '문을 잠근다'}</Btn>
        <Btn ghost on={async () => { if (list) { setList(null); return } try { const r = await call('bry_online', {}); setList((r.users || []).filter((u) => !u.me)) } catch (e) { setMsg(errOf(e)) } }} data-dorm-invite="">초대하기</Btn>
        <span className="text-xs text-paper/65">{lock == null ? '' : lock ? '🔒 잠겨 있다' : '열려 있다'}{msg ? ` · ${msg}` : ''}</span></div>
      {list && <div className="room-list mt-3">{list.map((u) => <div key={u.username} className="flex items-center gap-2"><span className="flex-1">{u.display_name || u.username} <small className="text-paper/55">@{u.username}</small></span><Btn ghost on={async () => { try { await call('bry_dorm_invite', { p_username: u.username }); setMsg(`${u.display_name || u.username}에게 초대장을 보냈다. (5분 동안)`) } catch (e) { setMsg(errOf(e)) } }}>초대</Btn></div>)}{!list.length && <p className="text-xs text-paper/60">지금 접속한 다른 학생이 없다.</p>}</div>}
      {guests.length > 0 && <><p className="mt-3 text-xs text-gold">손님: {guests.map((g) => g.name).join(' · ')}</p><div className="mt-1 flex flex-wrap gap-2">{guests.map((g) => <Btn key={g.username} ghost on={() => call('bry_dorm_kick', { p_username: g.username }).then(() => stay.send()).catch((e) => setMsg(errOf(e)))}>{g.name} 내보내기</Btn>)}</div><Talk stay={stay} /></>}
    </div>
  )
}
function Visit({ who, onBack }) {
  const [data, setData] = useState(null), [err, setErr] = useState(''), [sel, setSel] = useState(-1), [msg, setMsg] = useState('')
  useEffect(() => { let live = true; call('bry_dorm_view', { p_username: who }).then((r) => { if (live) setData({ ...r, room: R.cleanShare(r.data) }) }).catch((e) => live && setErr(errOf(e))); return () => { live = false } }, [who])
  const stay = useStay(data?.invited ? who : '', (m) => { setErr(m) })
  if (err) return <div className="text-sm text-paper/80"><p>{err}</p><div className="mt-3"><Btn on={onBack}>복도로</Btn></div></div>
  if (!data) return <p className="text-sm text-paper/70">문을 두드리는 중…</p>
  const cur = data.room.items[sel], cd = cur && R.defOf(cur, data.room)
  return (
    <section data-dorm-visit={who}>
      <div className="flex flex-wrap items-center gap-2"><h3 className="font-serif text-xl text-gold">{data.name}의 방</h3><span className="text-xs text-paper/60">오방 기운 {Math.min(5, Number(data.data?.gi) || 0)} · 이번 주 향 {data.incense}</span></div>
      <div className="room-frame mt-3"><RoomView room={data.room} sel={sel} onPiece={(i) => { setSel(sel === i ? -1 : i); return true }} onCell={() => setSel(-1)} people={stay.people} /></div>
      {msg && <p className="mt-2 text-sm text-gold" role="status">{msg}</p>}
      {cd && <Info d={cd} room={data.room} />}
      <div className="mt-3 flex flex-wrap gap-2"><Btn on={async () => { try { const r = await call('bry_dorm_incense', { p_username: who }); setData({ ...data, incense: r.incense }); setMsg('향을 하나 꽂았다. 연기가 곧게 오른다.') } catch (e) { setMsg(errOf(e)) } }} data-dorm-incense="">향을 꽂는다</Btn><Btn ghost on={onBack} data-dorm-back="">복도로</Btn></div>
      {data.invited && <Talk stay={stay} />}
    </section>
  )
}
export function DormHall({ go }) {
  const [list, setList] = useState(null), [err, setErr] = useState(''), [sort, setSort] = useState('new'), [q, setQ] = useState(''), [who, setWho] = useState(go || '')
  useEffect(() => { if (!who && online()) call('bry_dorm_list', {}).then((r) => setList(r.rooms || [])).catch((e) => setErr(errOf(e))) }, [who])
  if (!online()) return <p className="text-sm text-paper/70">서버에 연결되면 다른 학생의 방을 구경할 수 있다.</p>
  if (who) return <Visit who={who} onBack={() => setWho('')} />
  if (err) return <p className="text-sm text-paper/70">{err === '서버에 닿지 못했다.' ? err : `아직 복도 불이 꺼져 있다. (${err})`}</p>
  if (!list) return <p className="text-sm text-paper/70">복도를 둘러보는 중…</p>
  const mates = new Set((globalThis.BiryeongParty?.room?.members || []).map((m) => m.u)), top = [...list].sort((a, b) => b.incense - a.incense)[0]
  const rows = list.filter((r) => !q || r.name.includes(q.trim()) || r.username.includes(q.trim())).sort((a, b) => (sort === 'incense' ? b.incense - a.incense : sort === 'party' ? mates.has(b.username) - mates.has(a.username) : 0) || Date.parse(b.updated_at) - Date.parse(a.updated_at))
  return (
    <section data-dorm-hall>
      {top?.incense > 0 && <p className="mb-3 rounded-lg bg-gold-fill/15 px-3 py-2 text-sm text-paper">이번 주의 방 — <b className="text-gold">{top.name}</b> (향 {top.incense}개)</p>}
      <div className="flex flex-wrap items-center gap-2"><input className="room-input" type="search" placeholder="이름으로 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="방 주인 찾기" />{[['new', '최근에 꾸민 방'], ['incense', '향이 많은 방'], ['party', '일행의 방']].map(([id, l]) => <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)} className={`rounded-lg px-3 py-1.5 text-xs ${sort === id ? 'bg-gold-fill/35 text-paper' : 'bg-edge/[0.07] text-paper/75'}`}>{l}</button>)}</div>
      <div className="room-list is-tall mt-3">{rows.map((r) => <button key={r.username} type="button" className="room-row" onClick={() => (r.locked && !r.invited ? setErr2(r) : setWho(r.username))} data-dorm-go={r.username}><b>{r.locked ? '🔒 ' : ''}{r.name}</b><small>@{r.username} · {r.w}×{r.h} · 향 {r.incense} · 오방 기운 {r.gi}{r.locked && !r.invited ? ' · 문이 잠겨 있다' : ''}</small></button>)}{!rows.length && <p className="text-xs text-paper/60">아직 꾸민 방이 없다.</p>}</div>
    </section>
  )
  function setErr2(r) { globalThis.BiryeongApp?.toast?.('기숙사', `${r.name}의 방은 문이 잠겨 있다. 초대를 받아야 들어갈 수 있다.`) }
}
