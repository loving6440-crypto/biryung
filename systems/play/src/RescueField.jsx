// 비령 V.01-71 물치항 구조 터 화면(#/go/pioneer/mulchi-alley) — 개척과 같은 10×10 판. 장애물 옆 칸에서 사람을 끌어낸다.
import { useEffect, useState } from 'react'
import { huntBuffsOf } from '@vault/game/huntField.js'
import { isHuntItem, itemOf } from '@vault/game/items.js'
import ItemIcon from '@vault/ui/components/ItemIcon.jsx'
import { BOONS, HAZARDS, RESCUE_COST, RESCUE_ID, RESCUE_RATE, isRescue } from './rescue.js'

const same = (a, b) => a?.x === b?.x && a?.y === b?.y
const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1
const live = (n) => n.kind === 'ghost' || n.attemptsLeft > 0
const DIR = (a, b) => (b.y < a.y ? '↑' : b.y > a.y ? '↓' : b.x < a.x ? '←' : '→')
const LOOK = { player: { symbol: '●', background: '#dc0000', color: '#fff' }, spirit: { symbol: '♥', background: '#70452b', color: '#fff' }, ghost: { symbol: '♠', background: '#111', color: '#fff' }, empty: { symbol: '', background: '#fff', color: '#111' } }
const lookOf = (n) => (n ? HAZARDS[n.hazard] ?? LOOK[n.kind] : LOOK.empty)
const Mark = ({ look, label }) => <span className="inline-flex items-center gap-1"><span className="inline-flex h-5 w-5 items-center justify-center border border-black/15" style={{ background: look.background, color: look.color }} aria-hidden="true">{look.symbol}</span>{label}</span>

export default function RescueField({ player, onAction }) {
  const session = player.huntExpedition
  const mine = isRescue(session) ? session : null
  const active = mine?.status === 'active'
  const elsewhere = session?.status === 'active' && !mine
  const [picked, setPicked] = useState(null)
  const [ask, setAsk] = useState(false)
  // 구한 사람 수 · 지금 본편 단계가 구조인지는 quest.js 가 안다(장 파일을 늦게 읽을 수 있어 1초마다 다시 본다)
  const [, beat] = useState(0)
  useEffect(() => { const t = setInterval(() => beat((n) => n + 1), 1000); return () => clearInterval(t) }, [])
  const goal = globalThis.BiryeongQuest?.rescueState?.() ?? null
  const act = (a) => onAction?.(a)
  const out = () => { location.hash = '#/out/mulchi/alley' }
  const pos = mine?.position
  const nodes = mine?.nodes ?? []
  const busy = !!mine?.encounter
  const step = (dx, dy) => { const p = { x: pos.x + dx, y: pos.y + dy }; if (p.x >= 0 && p.y >= 0 && p.x < 10 && p.y < 10) act({ type: 'move', position: p }) }
  const reach = active ? nodes.filter((n) => live(n) && (n.kind === 'obstacle' ? near(n, pos) : n.kind === 'spirit' && same(n, pos))) : []
  const at = picked && nodes.find((n) => live(n) && same(n, picked))
  const items = active ? Object.entries(player.inventory ?? {}).filter(([id, n]) => { const h = isHuntItem(itemOf(id)) && itemOf(id).effect?.hunt; return n > 0 && h && (h.turns || h.attempts || h.ward || h.banish) }) : []
  const buffs = active ? huntBuffsOf(mine).filter((b) => b.key === 'ward') : []
  const click = (p) => { setPicked(p); if (!active || busy) return; const n = nodes.find((x) => live(x) && same(x, p)); if (near(p, pos) && n?.kind !== 'obstacle') act({ type: 'move', position: p }) }
  return (
    <section className="mt-2" aria-label="물치항 구조 터" data-rescue-field>
      <div className="ink-panel rounded-md p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg text-gold">물치항 · 골목</h3>
          {goal && <p className="text-sm tabular-nums text-paper" data-rescue-goal>구한 사람 <b>{Math.min(goal.have, goal.count)}</b> / {goal.count}명</p>}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-paper/75">짠물과 흙탕물이 골목을 메웠다. 무너진 것들의 <b>옆 칸</b>에 서서 갇힌 사람을 끌어낸다 — 한 자리에 두 번까지, {RESCUE_RATE}% 확률로 1~2명. 움직이거나 구할 때마다 1턴. 의지력은 뛰어들 때 {RESCUE_COST}만 쓴다.</p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-paper/80" aria-label="칸 풀이">
          {Object.values(HAZARDS).map((h) => <Mark key={h.name} look={h} label={h.name} />)}
          <Mark look={LOOK.spirit} label="신의 가호" /><Mark look={LOOK.ghost} label="해풍괴" />
        </div>

        {mine && <>
          <p className="mt-3 text-sm tabular-nums text-paper" aria-live="polite" data-rescue-turn>남은 행동 <b>{Math.max(0, mine.maxTurns - mine.turn)}</b> / {mine.maxTurns}턴 · 이번에 {mine.rescued || 0}명{active ? '' : ' · 종료'}</p>
          <div className="mt-2 grid gap-4 xl:grid-cols-[minmax(0,1fr)_13rem]">
            <div className="hunt-grid mx-auto w-full max-w-lg" role="group" aria-label="10 곱하기 10 구조 지도">
              {Array.from({ length: 100 }, (_, i) => {
                const p = { x: i % 10, y: Math.floor(i / 10) }, me = active && same(p, pos)
                const n = nodes.filter((x) => live(x) && same(x, p)).sort((a, b) => (b.kind === 'ghost') - (a.kind === 'ghost'))[0]
                const look = me ? LOOK.player : lookOf(n), cell = `${String.fromCharCode(65 + p.x)}${p.y + 1}`
                return <button key={i} type="button" className="hunt-tile" data-rescue-cell={cell} data-kind={me ? 'player' : n?.kind ?? 'empty'} aria-pressed={same(picked, p)} aria-label={`${cell} ${me ? '나 ' : ''}${n?.name ?? (me ? '' : '길')}`} style={{ background: look.background, color: look.color }} onClick={() => click(p)}>
                  <span aria-hidden="true">{look.symbol}</span>
                  {n?.rescue && <span className="hunt-tile-under" aria-hidden="true">{n.attemptsLeft}</span>}
                  {me && n && <span className="hunt-tile-under" aria-hidden="true">{lookOf(n).symbol}</span>}
                </button>
              })}
            </div>
            <div>
              {active && <>
                <div className="flex min-h-[8.5rem] flex-col gap-1.5" aria-label="구조 단추">
                  {reach.map((n) => <button key={n.id} type="button" className="flat-btn w-full justify-center text-xs disabled:opacity-40" data-rescue-do={n.id} disabled={busy} onClick={() => act({ type: 'attempt', nodeId: n.id })}>{n.boon ? `${n.name}를 받는다 (1턴)` : `${DIR(pos, n)} ${n.name}에서 사람 구하기 · 남은 ${n.attemptsLeft}번`}</button>)}
                  {!reach.length && <p className="rounded border border-edge/15 p-2 text-xs text-paper/60">옆 칸에 사람이 갇힌 곳이 없다. 무너진 것들 곁으로 움직인다.</p>}
                </div>
                <div className="mx-auto mt-2 grid w-40 grid-cols-3 gap-1" role="group" aria-label="이동 단추">
                  {[[0, -1, '↑', '위', 2, 1], [-1, 0, '←', '왼쪽', 1, 2], [0, 1, '↓', '아래', 2, 2], [1, 0, '→', '오른쪽', 3, 2]].map(([dx, dy, s, name, col, row]) => <button key={name} type="button" className="flat-btn justify-center py-2.5" style={{ gridColumn: col, gridRow: row }} aria-label={`${name}로 한 칸 이동`} disabled={busy} onClick={() => step(dx, dy)}>{s}</button>)}
                </div>
                <p className="mt-1 text-center text-[11px] text-paper/60">바로 옆 빈칸을 눌러도 움직인다</p>
                {items.length > 0 && <div className="mt-3 rounded border border-edge/15 p-2" aria-label="개척 아이템">
                  <p className="text-[11px] text-paper/65">개척 아이템 · 턴을 쓰지 않는다{buffs.length ? ` · ${buffs[0].text}` : ''}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">{items.map(([id, n]) => <button key={id} type="button" className="flat-btn-ghost inline-flex items-center gap-1 text-[11px]" title={itemOf(id).effectText} disabled={busy} onClick={() => act({ type: 'item', itemId: id })}><ItemIcon item={itemOf(id)} size={22} />{itemOf(id).name} ×{n}</button>)}</div>
                </div>}
                <button type="button" className="flat-btn-ghost mt-3 w-full justify-center text-xs" disabled={busy} onClick={() => setAsk(true)}>골목에서 나오기</button>
              </>}
              {at && <p className="mt-2 text-xs text-paper/75">{at.name}{at.rescue ? ` — 남은 시도 ${at.attemptsLeft}번 · 구할 확률 ${RESCUE_RATE}%` : at.boon ? ` — ${BOONS[at.boon].text}. 같은 칸에 서면 받을 수 있다.` : ' — 마주치면 싸움이 시작된다.'}</p>}
            </div>
          </div>
          <ol className="mt-3 flex h-32 flex-col-reverse gap-1 overflow-y-auto overscroll-contain rounded border border-edge/15 p-2 text-xs text-paper/75" aria-label="구조 기록" aria-live="polite">{[...mine.log].reverse().map((t, i) => <li key={mine.log.length - i}>{t}</li>)}</ol>
        </>}

        {!active && <div className="mt-3 flex flex-wrap gap-2">
          {elsewhere ? <>
            <p className="w-full text-sm text-paper/80">「{session.name}」 개척을 아직 마치지 않았다. 마쳐야 골목으로 뛰어들 수 있다.</p>
            <button type="button" className="flat-btn text-sm" disabled={!!session.encounter} onClick={() => act({ type: 'leave' })}>그 개척을 마친다</button>
          </> : goal && !goal.done
            ? <button type="button" className="flat-btn text-sm disabled:opacity-40" data-rescue-enter disabled={player.mp < RESCUE_COST} onClick={() => { setPicked(null); act({ type: 'enter', siteId: RESCUE_ID }) }}>{player.mp < RESCUE_COST ? `의지력 ${RESCUE_COST}이 필요하다 (지금 ${player.mp})` : `${mine ? '다시 ' : ''}골목으로 뛰어든다 (의지력 ${RESCUE_COST})`}</button>
            : <p className="w-full text-sm text-paper/80">{goal?.done ? '골목의 사람들을 모두 구했다.' : '지금은 골목에 구할 사람이 없다.'}</p>}
          <button type="button" className="flat-btn-ghost text-sm" onClick={out}>물치항으로 돌아간다</button>
        </div>}
      </div>
      {ask && <div className="fixed inset-0 z-[120] grid place-items-center bg-black/65 p-4" role="alertdialog" aria-modal="true"><div className="ink-panel w-full max-w-sm rounded-xl p-5 text-center"><p>골목에서 나올까? 구한 사람 수는 그대로 남고, 다시 뛰어들 때 의지력 {RESCUE_COST}을 쓴다.</p><div className="mt-4 flex justify-center gap-3"><button type="button" className="flat-btn" onClick={() => { setAsk(false); act({ type: 'leave' }) }}>나온다</button><button type="button" className="flat-btn-ghost" onClick={() => setAsk(false)}>더 구한다</button></div></div></div>}
    </section>
  )
}
