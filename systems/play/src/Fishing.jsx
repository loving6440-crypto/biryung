// 비령 V.01-57 낚시 화면 — 낚시터(앞마당 연못 · 청화계곡 · 청화강 · 청화호수 · 폭포 아래 소)에서 [낚싯대를 드리운다].
// 손낚시(찌 읽기 → 줄다리기) · 자리낚시 · 통발 · 어망 · 어보 · 낚시꾼의 좌판. 규칙은 fishing.js, 저장은 usePlayHost 의 fishAct.
import { useEffect, useRef, useState } from 'react'
import { bridge } from './bridge.js'
import * as F from './fishing.js'
import ItemIcon from './PixelItemIcon.jsx'
import { itemOf } from '@vault/game/items.js'

const TIER_CLS = { c: 'text-paper/80', u: 'text-sky-300', r: 'text-gold', l: 'text-crimson', j: 'text-paper/50', g: 'text-crimson' }
const left = (ms) => { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분` }
const Btn = ({ on, children, ghost, disabled, ...rest }) => (
  <button type="button" disabled={disabled} onClick={on} className={`${ghost ? 'flat-btn-ghost' : 'flat-btn'} disabled:opacity-40`} {...rest}>{children}</button>
)

function Bar({ value, max, cls = 'bg-gold', mark }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))
  return (
    <div className="relative h-3 w-full overflow-hidden rounded-full bg-edge/15">
      <div className={`h-full ${cls}`} style={{ width: `${pct}%`, transition: 'width .25s' }} />
      {mark != null && <div className="absolute top-0 h-full w-0.5 bg-crimson" style={{ left: `${(mark / Math.max(1, max)) * 100}%` }} />}
    </div>
  )
}

export default function Fishing({ spot }) {
  const api = bridge.api
  const [, setTick] = useState(0)
  const refresh = () => setTick((x) => x + 1)
  const [tab, setTab] = useState('fish')
  const [msg, setMsg] = useState('')
  const p = api?.player
  if (!api?.fishAct || !p) return <p className="text-sm text-paper/60">낚시는 게임 화면에서만 할 수 있다.</p>
  const S = F.SPOTS[spot]
  const open = F.spotOpen(spot, api.fishChapterDone, api.fishAdmin)
  const f = F.stateOf(p), lv = F.levelOf(f.xp), tide = F.tideOf()
  const act = (kind, a) => { const r = api.fishAct(kind, a); if (r?.error) setMsg(r.error); else setMsg(''); refresh(); return r }
  return (
    <section aria-label={`${S?.name ?? ''} 낚시`} data-fishing={spot} className="mt-4 ink-panel rounded-xl p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-serif text-lg text-gold">{S?.name} · 낚시</p>
        <p className="text-[11px] text-paper/60" data-fish-tide>지금 {tide.band} · {tide.weather}{tide.afterRain ? '(비 갠 뒤)' : ''} · 달 {tide.moon.label} · 일기예보는 급식실</p>
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-paper/70" data-fish-level>
        <span className="shrink-0">낚시 숙련 {lv}</span>
        <div className="flex-1"><Bar value={(f.xp || 0) - F.xpForLevel(lv)} max={Math.max(1, F.xpForLevel(lv + 1) - F.xpForLevel(lv))} /></div>
        <span className="shrink-0">어보 {F.dexCount(p).caught}/{F.dexCount(p).total}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5" role="tablist">
        {[['fish', '낚시'], ['basket', `어망 ${f.basket?.length ?? 0}`], ['dex', '어보'], ['shop', '좌판']].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setMsg('') }} className={tab === id ? 'flat-btn' : 'flat-btn-ghost'}>{label}</button>
        ))}
      </div>
      {msg && <p role="alert" className="mt-2 rounded-lg bg-crimson/15 px-3 py-1.5 text-xs text-crimson">{msg}</p>}
      <div className="mt-3">
        {tab === 'fish' && (open ? <FishTab spot={spot} p={p} lv={lv} act={act} refresh={refresh} /> : <p className="text-sm text-paper/70">아직 이곳에는 낚싯대를 드리울 수 없다. (본편 {S.chapter}장을 마치면 열린다)</p>)}
        {tab === 'basket' && <BasketTab p={p} act={act} />}
        {tab === 'dex' && <DexTab p={p} first={spot} />}
        {tab === 'shop' && <ShopTab p={p} act={act} />}
      </div>
    </section>
  )
}

function FishTab({ spot, p, lv, act, refresh }) {
  const f = F.stateOf(p), inv = p.inventory ?? {}
  const rod = F.bestRod(inv)
  const baits = F.baitsOf(spot).filter((b) => (inv[b.id] || 0) > 0) // V.01-60 이 낚시터에서 쓰는 미끼만
  const [bait, setBait] = useState(baits[0]?.id ?? '')
  const [dist, setDist] = useState('mid')
  const [stage, setStage] = useState(f.pending && f.pending.spot === spot ? 'resume' : 'ready')
  const [result, setResult] = useState(null)
  useEffect(() => { if (!baits.find((b) => b.id === bait) && baits[0]) setBait(baits[0].id) }, [baits.length])
  const pd = F.stateOf(bridge.api.player).pending
  const unl = F.unlocksOf(lv)
  const S = F.SPOTS[spot]
  const castNow = () => { const r = act('cast', { spot, dist, bait }); if (!r?.error) { setResult(r.kept ? '두꺼비 신령의 덕으로 미끼가 남았다.' : null); setStage('bob') } }
  if (stage === 'bob' && pd) return <BobStage pd={pd} act={act} onDone={(next, info) => { setStage(next); setResult(info ?? null) }} />
  if (stage === 'tug' && pd) return <TugStage pd={pd} rod={rod} act={act} onDone={(info) => { setStage('result'); setResult(info) }} />
  if (stage === 'guard' && pd) return <GuardStage pd={pd} act={act} onDone={(info) => { setStage('result'); setResult(info) }} />
  return (
    <div className="space-y-4">
      {stage === 'resume' && pd && (
        <div className="rounded-lg bg-gold/10 p-3 text-sm text-paper/85">드리워 둔 낚싯대가 있다. <Btn on={() => setStage('bob')}>찌를 다시 본다</Btn></div>
      )}
      {stage === 'result' && result && <ResultCard r={result} onOk={() => { setStage('ready'); setResult(null); refresh() }} />}
      {stage !== 'result' && (
        <div className="space-y-2" data-fish-cast>
          <p className="text-[11px] tracking-widest text-paper/55">손낚시</p>
          <p className="text-xs text-paper/70">낚싯대: {rod ? `${rod.name} (${rod.note})` : '없음 — 좌판에서 대나무 낚싯대를 살 수 있다'}{rod && rod.level < S.rod ? ` · 이곳은 ${F.RODS[S.rod - 1].name} 이상` : ''}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-paper/60">미끼</span>
            {baits.length ? baits.map((b) => (
              <button key={b.id} type="button" onClick={() => setBait(b.id)} aria-pressed={bait === b.id} title={b.note}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 ${bait === b.id ? 'bg-gold-fill/30' : 'bg-edge/10'}`}><ItemIcon id={b.id} size={20} />{b.name} ×{inv[b.id]}</button>
            )) : <span className="text-paper/60">이곳에서 쓰는 미끼가 없다(좌판 · 조리실 · 공작소)</span>}
          </div>
          <p className="text-[11px] text-paper/55" data-fish-baits>이곳의 미끼: {F.baitsOf(spot).map((b) => `${b.name} ${inv[b.id] || 0}`).join(' · ')} — 어종마다 무는 미끼가 하나씩 정해져 있다(어보에서 확인).</p>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-paper/60">거리</span>
            {[['near', '가까이'], ['mid', '가운데'], ['far', '멀리']].map(([id, l]) => (
              <button key={id} type="button" disabled={id === 'far' && !unl.far} onClick={() => setDist(id)} aria-pressed={dist === id}
                className={`rounded-lg px-2 py-1 disabled:opacity-40 ${dist === id ? 'bg-gold-fill/30' : 'bg-edge/10'}`}>{l}{id === 'far' && !unl.far ? ' (숙련 5)' : ''}</button>
            ))}
          </div>
          <Btn on={castNow} disabled={!rod || !bait} data-fish-throw="">찌를 던진다</Btn>
          <p className="text-[11px] text-paper/50">멀리 던질수록 큰 것과 귀한 것이 걸리지만 잡동사니도 늘어난다. 밤에는 괴이가 더 잘 걸린다.</p>
        </div>
      )}
      <IdlePanel spot={spot} p={p} lv={lv} act={act} />
      <TrapPanel spot={spot} p={p} act={act} />
    </div>
  )
}

function BobStage({ pd, act, onDone }) {
  const stats = bridge.api.fishStats?.() ?? {}
  const [i, setI] = useState(-1)
  const [phase, setPhase] = useState('wait') // wait | bob
  const doneRef = useRef(false)
  const win = F.biteWindow(stats)
  useEffect(() => {
    let t
    const run = (k) => {
      if (doneRef.current) return
      if (k >= pd.bobs.length) { doneRef.current = true; const r = act('miss', { how: 'miss' }); onDone('result', { lost: true, text: `찌가 쑥 들어갔다가 다시 떠올랐다. 놓쳤다…${r?.back ? ' (미끼는 남았다)' : ''}` }); return }
      t = setTimeout(() => {
        setI(k); setPhase('bob')
        t = setTimeout(() => { setPhase('wait'); run(k + 1) }, pd.bobs[k].real ? win : 450)
      }, pd.bobs[k].gap)
    }
    run(0)
    return () => { clearTimeout(t) }
  }, [])
  const b = pd.bobs[i]
  const hook = () => {
    if (doneRef.current) return
    if (phase !== 'bob' || !b) { doneRef.current = true; act('miss', { how: 'fake' }); onDone('result', { lost: true, text: '너무 일찍 챘다. 미끼만 날아갔다.' }); return }
    if (!b.real) { doneRef.current = true; act('miss', { how: 'fake' }); onDone('result', { lost: true, text: '가짜 입질이었다. 미끼만 날아갔다.' }); return }
    doneRef.current = true
    if (pd.kind === 'junk') { const r = act('land'); onDone('result', { got: r?.got, newRec: false }) }
    else if (pd.kind === 'guard') onDone('guard')
    else onDone('tug')
  }
  const real = phase === 'bob' && b?.real
  return (
    <div className="space-y-3 text-center" data-fish-bob>
      <p className="text-xs text-paper/60">찌를 보고 있다. 진짜 입질일 때 [챈다]!</p>
      <div className="mx-auto flex h-28 w-full max-w-xs items-center justify-center rounded-xl bg-[#0c1826]">
        <span className={`font-serif text-3xl ${real ? 'text-crimson' : phase === 'bob' ? 'text-paper' : 'text-paper/40'}`} style={{ transform: phase === 'bob' ? (b?.real ? (b.kind === 'up' ? 'translateY(-14px)' : 'translateY(14px)') : 'translateY(4px)') : 'none', transition: 'transform .15s' }}>
          {phase === 'bob' ? (b?.real ? (b.kind === 'up' ? '쏙!' : '쑥!') : '톡') : '〰'}{real && pd.mark ? ' ✦' : ''}
        </span>
      </div>
      <Btn on={hook} data-fish-hook="">챈다</Btn>
    </div>
  )
}

function TugStage({ pd, rod, act, onDone }) {
  const stats = bridge.api.fishStats?.() ?? {}
  const lv = F.levelOf(F.stateOf(bridge.api.player).xp)
  const [st, setSt] = useState(() => ({ dist: pd.start, start: pd.start, ten: F.TUG_START, turn: 0, turns: F.turnsOf(pd, lv), limit: F.limitOf(pd, stats, rod, lv), saves: rod?.save ?? 0, seq: pd.seq, f: pd.f, end: null, last: null }))
  const ahead = F.seeAhead(stats)
  const shown = F.aheadOf(pd, st, ahead), lg = F.legendInfo(pd) // V.01-75 전설의 기믹
  const go = (a) => {
    if (st.end) return
    const n = F.tugStep(st, a, stats, rod)
    setSt(n)
    if (n.end) setTimeout(() => {
      if (n.end === 'land') { const r = act('land'); onDone({ got: r?.got, newRec: r?.newRec, big: r?.big, first: r?.first }) }
      else { act('lose'); onDone({ lost: true, text: F.END_TEXT[n.end] }) }
    }, 700)
  }
  return (
    <div className="space-y-3" data-fish-tug>
      <p className="text-sm text-paper/85">무언가 걸렸다! <span className="text-paper/60">({F.TEMPER_NAME[pd.temper] ?? '?'})</span></p>
      {lg && <div className="border border-gold/50 px-3 py-2 text-xs text-paper/85" data-fish-legend=""><b className="text-gold">{lg.name}</b> <span className="text-paper/60">모두 {lg.turns}수 · 돌진 {lg.rush}번(순서는 매번 다르다)</span><p className="pt-0.5">{lg.desc}</p></div>}
      <div className="space-y-1 text-[11px] text-paper/70">
        <p>거리 {st.dist}칸</p><Bar value={st.dist} max={st.start + 3} cls="bg-sky-400/70" />
        <p className="pt-1">줄 긴장도 {st.ten} / {st.limit}</p><Bar value={st.ten} max={st.limit + 1} cls={st.ten >= st.limit - 1 ? 'bg-crimson' : 'bg-gold'} />
        <p className="pt-1">남은 차례 {Math.max(0, st.turns - st.turn)}</p>
      </div>
      <p className="text-xs text-paper/75" data-fish-ahead>{ahead ? `다음 움직임: ${shown.length ? shown.map((m) => F.MOVE_NAME[m] ?? '？').join(' → ') : '보이지 않는다'}` : '물고기의 움직임이 보이지 않는다. (안목 15부터 보인다)'}</p>
      {st.last && <p className="text-xs text-paper/60">물고기: {F.MOVE_NAME[st.last.move]} · 나: {{ pull: '당겼다', give: '풀어 주었다', hold: '버텼다' }[st.last.action]}{st.last.notes.length ? ` · ${st.last.notes.join(' · ')}` : ''}</p>}
      {st.end ? <p className="font-serif text-gold">{F.END_TEXT[st.end]}</p> : (
        <div className="flex flex-wrap gap-2">
          <Btn on={() => go('pull')} data-fish-pull="">당긴다</Btn>
          <Btn on={() => go('give')} ghost data-fish-give="">풀어 준다</Btn>
          <Btn on={() => go('hold')} ghost data-fish-hold="">버틴다</Btn>
        </div>
      )}
      <p className="text-[11px] text-paper/50">쉼엔 당기고, 돌진엔 풀어 주고, 잠수엔 버티는 게 대개 안전하다. 긴장도가 한계를 넘으면 줄이 끊기고, 0이 되면 바늘이 빠진다.</p>
    </div>
  )
}

function GuardStage({ pd, act, onDone }) {
  return (
    <div className="space-y-3" data-fish-guard>
      <p className="text-sm text-paper/85">찌가 거꾸로 섰다. 물빛이 검게 변한다⋯⋯.</p>
      <p className="font-serif text-crimson">{pd.known ? `정체: ${pd.name}` : '정체를 알 수 없는 것이 걸렸다.'}</p>
      <div className="flex gap-2">
        <Btn on={() => { const r = act('guard', { choice: 'release' }); onDone({ text: r?.text ?? '놓아주었다.' }) }}>놓아준다</Btn>
        <Btn ghost on={() => { const r = act('guard', { choice: 'pull' }); onDone({ text: r?.text ?? '', gain: r?.gain, fight: r?.fight }) }}>끌어올린다</Btn>
      </div>
    </div>
  )
}

function ResultCard({ r, onOk }) {
  const g = r.got
  return (
    <div className="rounded-xl bg-[#0c1826] p-4" data-fish-result>
      {g ? (
        <>
          <p className={`font-serif text-xl ${TIER_CLS[g.tier] ?? ''}`}>{g.name}{g.v ? ' ✦' : ''}</p>
          <p className="mt-1 text-xs text-paper/70">{F.TIER_NAME[g.tier]}{g.cm ? ` · ${g.cm}cm` : ''}{r.big ? ' · 대물!' : ''}{r.first ? ' · 어보에 새로 올랐다' : r.newRec ? ' · 새 기록!' : ''}{g.item ? ' · 소지품으로 들어갔다' : ''}</p>
          {g.note && <p className="mt-1 text-xs text-paper/60">{g.note}</p>}
          <p className="mt-1 text-[11px] text-paper/50">어망에 넣었다. 어망에서 팔거나 손질하거나 놓아줄 수 있다.</p>
        </>
      ) : <p className="text-sm text-paper/80">{r.text}{r.gain ? ` (얻은 것: ${Object.entries(r.gain).map(([id, n]) => `${itemOf(id)?.name ?? id} ×${n}`).join(', ')})` : ''}{r.fight ? ' — 싸움이 시작된다!' : ''}</p>}
      {!r.fight && <div className="mt-3"><Btn on={onOk}>다시</Btn></div>}
    </div>
  )
}

function IdlePanel({ spot, p, lv, act }) {
  const f = F.stateOf(p), inv = p.inventory ?? {}, now = Date.now()
  const [bait, setBait] = useState(F.baitsOf(spot).find((b) => (inv[b.id] || 0) > 0)?.id ?? '')
  const id = f.idle
  return (
    <div className="space-y-2 border-t border-edge/15 pt-3" data-fish-idle>
      <p className="text-[11px] tracking-widest text-paper/55">자리낚시 — 걸어 두고 나중에 거둔다(전설 · 괴이는 걸리지 않는다)</p>
      {id ? (
        <p className="text-xs text-paper/80">{F.SPOTS[id.spot].name}에 미끼 {id.n}개를 걸어 두었다. {now >= id.until ? '' : `${left(id.until - now)} 남음`}
          {now >= id.until && <> <Btn on={() => act('idleCollect')}>거둔다</Btn></>}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={bait} onChange={(e) => setBait(e.target.value)} className="rounded bg-edge/10 px-2 py-1 text-paper">
            {F.baitsOf(spot).filter((b) => (inv[b.id] || 0) > 0).map((b) => <option key={b.id} value={b.id}>{b.name} ×{inv[b.id]}</option>)}
          </select>
          {F.IDLE_CHOICES.map((c) => <Btn key={c.min} ghost disabled={c.lv > lv || (inv[bait] || 0) < c.n} on={() => act('idle', { spot, minutes: c.min, bait })}>{c.min >= 60 ? `${c.min / 60}시간` : `${c.min}분`} · 미끼 {c.n}{c.lv > lv ? ` (숙련 ${c.lv})` : ''}</Btn>)}
        </div>
      )}
    </div>
  )
}

function TrapPanel({ spot, p, act }) {
  const f = F.stateOf(p), tr = f.traps?.[spot], inv = p.inventory ?? {}
  const ms = F.trapLeft(tr)
  return (
    <div className="space-y-2 border-t border-edge/15 pt-3" data-fish-trap>
      <p className="text-[11px] tracking-widest text-paper/55">통발 — 6시간 뒤 거둔다(낚시터마다 하루 한 번)</p>
      {tr?.at ? (
        <p className="text-xs text-paper/80">통발을 넣어 두었다. {ms > 0 ? `${left(ms)} 남음` : ''}{ms <= 0 && <> <Btn on={() => act('trapCollect', { spot })}>거둔다</Btn></>}</p>
      ) : (
        <div className="flex items-center gap-2 text-xs"><Btn ghost disabled={!(inv[F.TRAP_ITEM] > 0)} on={() => act('trap', { spot })}>통발을 넣는다</Btn><span className="text-paper/55">통발 ×{inv[F.TRAP_ITEM] || 0} (공작소)</span></div>
      )}
    </div>
  )
}

function BasketTab({ p, act }) {
  const basket = F.stateOf(p).basket ?? []
  const [sel, setSel] = useState([])
  const toggle = (i) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
  const run = (op, idxs) => { const r = act('basket', { op, idxs }); if (!r?.error) setSel([]) }
  const value = sel.reduce((a, i) => a + (basket[i] ? F.priceOf(basket[i]) : 0), 0)
  if (!basket.length) return <p className="text-sm text-paper/60">어망이 비어 있다.</p>
  return (
    <div className="space-y-3" data-fish-basket>
      <div className="flex flex-wrap gap-2">
        <Btn disabled={!sel.length} on={() => run('sell', sel)}>판다{sel.length ? ` (${value}냥)` : ''}</Btn>
        <Btn ghost disabled={!sel.length} on={() => run('clean', sel)}>손질한다</Btn>
        <Btn ghost disabled={!sel.length} on={() => run('release', sel)}>놓아준다</Btn>
        <Btn ghost on={() => run('sell', basket.map((c, i) => (c.t === 'l' ? -1 : i)).filter((i) => i >= 0))}>전설 빼고 모두 판다</Btn>
      </div>
      <p className="text-[11px] text-paper/50">손질: 흔함 · 드묾 → 생선 살, 귀함 → 고급 생선 살(가끔 생선 뼈), 새우 · 가재 → 새우 미끼 2. 전설은 손질하지 않는다. 몇몇 잡동사니는 재료가 된다.</p>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {basket.map((c, i) => (
          <li key={`${c.at}-${i}`}>
            <button type="button" onClick={() => toggle(i)} aria-pressed={sel.includes(i)} className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs ${sel.includes(i) ? 'bg-gold-fill/30' : 'bg-edge/10'}`}>
              <span className={TIER_CLS[c.t]}>{c.name}</span>
              <span className="text-paper/55">{F.TIER_NAME[c.t]}{c.cm ? ` · ${c.cm}cm` : ''} · {F.priceOf(c)}냥</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function DexTab({ p, first }) {
  const view = F.dexView(p)
  const [sp, setSp] = useState(first)
  const cur = view.find((v) => v.spot === sp) ?? view[0]
  return (
    <div className="space-y-3" data-fish-dex>
      <div className="flex flex-wrap gap-1.5">{view.map((v) => <button key={v.spot} type="button" onClick={() => setSp(v.spot)} className={v.spot === cur.spot ? 'flat-btn' : 'flat-btn-ghost'}>{v.name}</button>)}</div>
      <p className="text-[11px] text-paper/50">★ 낚음 · ★★ 대물(그 어종 크기 위쪽 10%) · ★★★ 열 마리(전설은 놓아주기). 못 낚은 어종은 이름 대신 미끼 · 날씨 · 시간대만 보인다. 업적 / 도감의 [물고기] 칸에서도 볼 수 있다.</p>
      <p className="text-[11px] text-paper/60">{cur.name}의 미끼: {cur.baits.join(' · ')}</p>
      {cur.tiers.map(({ t, list }) => (
        <div key={t}>
          <p className={`text-xs ${TIER_CLS[t]}`}>{F.TIER_NAME[t]} ({list.filter((x) => x.rec).length}/{list.length})</p>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {list.map((x) => (
              <li key={x.f} className="flex items-center justify-between rounded bg-edge/[0.06] px-2 py-1 text-[11px]" title={x.rec ? x.note : ''}>
                <span className={x.rec ? 'text-paper' : 'text-paper/45'}>{x.rec ? `${x.name}${x.v ? ' ✦' : ''}` : '???'}</span>
                <span className="text-right text-paper/55">{x.rec ? `${F.starText(x.stars)} · 최대 ${x.rec.best}cm · ${x.rec.n}마리 · ` : ''}{x.bait} · {x.weather ? `${x.weather} · ` : ''}{x.time}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div>
        <p className="text-xs text-paper/50">잡동사니 ({cur.junk.filter((j) => j.n).length}/{cur.junk.length})</p>
        <p className="mt-1 text-[11px] leading-relaxed text-paper/55">{cur.junk.map((j) => (j.n ? `${j.name} ×${j.n}` : '???')).join(' · ')}</p>
      </div>
    </div>
  )
}

function ShopTab({ p, act }) {
  return (
    <div className="space-y-2" data-fish-shop>
      <p className="text-xs text-paper/70">낚시꾼의 좌판. 떡밥은 조리실, 부적 미끼 · 통발 · 청죽 · 용수염 낚싯대는 공작소에서 만든다.</p>
      {F.SHOP.map((s) => (
        <div key={s.id} className="flex items-center justify-between rounded-lg bg-edge/[0.07] px-3 py-2 text-sm">
          <span className="flex items-center gap-2"><ItemIcon id={s.id} size={24} />{itemOf(s.id)?.name ?? s.id} <span className="text-xs text-paper/55">{s.price}냥 · 가진 것 {(p.inventory ?? {})[s.id] || 0}</span></span>
          <span className="flex gap-1.5"><Btn ghost on={() => act('buy', { id: s.id, n: 1 })}>1개</Btn>{s.id !== 'nw-rod-bamboo' && <Btn ghost on={() => act('buy', { id: s.id, n: 10 })}>10개</Btn>}</span>
        </div>
      ))}
      <p className="text-[11px] text-paper/50">소지금 {p.money || 0}냥</p>
    </div>
  )
}
