// 비령 V.01-73 붉은여우 부적 — 일행 한 사람을 고르고, 그 사람이 이번 전투에 지닌 영능력 하나를 고른다. 고른 영능력은 그 전투가 끝날 때까지 내 목록에 선다.
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { PSYCHICS } from '@vault/game/battle.js'

export default function FoxPicker({ members, onPick, onClose }) {
  const [who, setWho] = useState(members.length === 1 ? members[0].id : null)
  const m = members.find((x) => x.id === who)
  const list = (m?.lend ?? []).map((id) => PSYCHICS.find((p) => p.id === id)).filter(Boolean)
  return createPortal(
    <div className="modal-scrim fixed inset-0 z-[96] grid place-items-center p-4" onClick={onClose} data-fox-picker>
      <div role="dialog" aria-modal="true" aria-label="붉은여우 부적" className="ink-panel flex max-h-[85vh] w-full max-w-md flex-col rounded-xl p-4" onClick={(e) => e.stopPropagation()}>
        <p className="font-serif text-lg text-gold">붉은여우 부적</p>
        <p className="mt-1 text-xs text-paper/75">누구의 영능력을 빌릴지 고른다. 고른 영능력 하나를 이 전투가 끝날 때까지 쓴다(의지력은 똑같이 든다).</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{members.map((x) => <button key={x.id} type="button" aria-pressed={x.id === who} data-fox-who={x.id} className={`yn-btn !min-h-0 !py-1 !text-xs ${x.id === who ? 'yn-yes' : 'yn-off'}`} onClick={() => setWho(x.id)}>{x.name}</button>)}</div>
        {!members.length && <p className="mt-3 text-sm text-paper/70">함께 서 있는 일행이 없다.</p>}
        {m && !list.length && <p className="mt-3 text-sm text-paper/70">{m.name}은(는) 이번 전투에 빌려줄 영능력을 지니고 있지 않다.</p>}
        <ul className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto">{list.map((p) => <li key={p.id}><button type="button" data-fox-psy={p.id} className="w-full rounded-lg bg-edge/[0.08] px-3 py-2 text-left hover:bg-gold-fill/20" onClick={() => onPick(m.id, p.id)}><b className="text-sm text-gold">{p.label}</b><span className="mt-0.5 block text-[11px] leading-relaxed text-paper/75">{p.detail || p.note}</span></button></li>)}</ul>
        <button type="button" className="flat-chip mt-3 self-start" onClick={onClose}>그만둔다</button>
      </div>
    </div>, document.getElementById('playPortal') ?? document.body)
}
