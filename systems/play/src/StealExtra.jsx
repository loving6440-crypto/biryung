// V.01-61 두 번째 수정 시트의 영능력 중 고를 값이 있는 것 — 혼자 전투(Battle.jsx)와 일행 전투(MultiBattle.jsx)가 같이 쓴다.
//   메마른 바람(쓸 의지력) · 가뭄의 해(남길 체력) · 목구멍의 거미(켜기/끄기) · 환상수 · 백귀야행(대상) · 손바닥놀이(보스 전 상시 능력)
import { useState } from 'react'

export const EXTRA_IDS = ['steal-gangcheol', 'steal-hanbal', 'steal-hanbal-2', 'steal-yacha-nachal', 'steal-gumiho-2', 'steal-baekgwi']
export const hasExtra = (id) => EXTRA_IDS.includes(id)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const box = 'h-7 w-16 rounded-lg bg-shade/50 text-center text-sm text-paper outline-none ring-1 ring-edge/20 focus:ring-gold/50'

/**
 * @param s 영능력 · disabled 내 차례가 아니거나 봉인 · onUse(extra) 제출
 * @param me { php, phpMax, mp, mpMax, ps } · members 일행 전투면 [{ id, name, status }] · meId 내 id
 */
export default function StealExtra({ s, disabled, onUse, me = {}, members = null, meId = null }) {
  const hp = Math.floor(me.php || 0), mp = Math.floor(me.mp || 0)
  const hpMax = Math.floor(me.phpMax || hp || 1)
  const [amt, setAmt] = useState(s.id === 'steal-hanbal-2' ? Math.max(1, hp) : 10)
  const [target, setTarget] = useState(meId)
  const btn = 'flat-btn mt-2 justify-center disabled:opacity-40'
  if (s.id === 'steal-yacha-nachal') return <p className="mt-2 text-[11px] text-paper/60" data-steal-passive={s.id}>보스 전투 전 영능력 고르기에서 켜고 끄는 상시 능력이다.</p>
  if (s.id === 'steal-hanbal') {
    const on = !!me.ps?.bryBorrow
    return <button type="button" data-psychic-toggle={s.id} aria-pressed={on} disabled={disabled} onClick={() => onUse({})} className={`${btn} ${on ? 'bg-gold-fill text-ink' : ''}`}>{on ? '켜짐 (끄기)' : '켜기 (턴을 쓰지 않는다)'}</button>
  }
  if (s.id === 'steal-gangcheol') {
    const max = clamp(mp, 1, 99), v = clamp(amt, 1, max)
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input aria-label="쓸 의지력" inputMode="numeric" value={v} onChange={(e) => setAmt(clamp(parseInt(e.target.value.replace(/\D/g, ''), 10) || 1, 1, 99))} className={box} />
        <span className="text-[11px] text-paper/60">의지력 1~99 · 3턴 행동불능 뒤 {v * 10}+일반 공격 피해</span>
        <button type="button" data-psychic-use={s.id} disabled={disabled || mp < 1} onClick={() => onUse({ amount: v })} className={btn}>사용</button>
      </div>
    )
  }
  if (s.id === 'steal-hanbal-2') {
    const total = hp + mp, max = Math.max(1, Math.min(hpMax, total)), v = clamp(amt, 1, max)
    const restMp = me.mpMax ? Math.min(me.mpMax, total - v) : total - v
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-paper/70">남길 체력</span>
        <input aria-label="남길 체력" inputMode="numeric" value={v} onChange={(e) => setAmt(clamp(parseInt(e.target.value.replace(/\D/g, ''), 10) || 1, 1, max))} className={box} />
        <span className="text-[11px] text-paper/60">→ 체력 {v} · 의지력 {restMp} (합 {total})</span>
        <button type="button" data-psychic-use={s.id} disabled={disabled} onClick={() => onUse({ amount: v })} className={btn}>사용</button>
      </div>
    )
  }
  // 대상이 있는 것(환상수 · 백귀야행)
  if (s.id === 'steal-baekgwi' && !members) return <p className="mt-2 text-[11px] text-paper/60">일행 전투에서만 쓸 수 있다.</p>
  const list = (members || []).filter((x) => x.status === 'alive')
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      {members && (
        <select aria-label="영능력 대상" value={target || meId} onChange={(e) => setTarget(e.target.value)} className="rounded bg-shade p-1.5 text-sm text-paper">
          {list.map((x) => <option key={x.id} value={x.id}>{x.name}{x.id === meId ? ' (나)' : ''}</option>)}
        </select>
      )}
      <button type="button" data-psychic-use={s.id} disabled={disabled} onClick={() => onUse(members ? { target: target || meId } : {})} className={btn}>사용</button>
    </div>
  )
}
