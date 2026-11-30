// V.01 칸 옮기기 — 드래그 + 휴대폰용 두 번 누르기
import { useState } from 'react'

/** 드래그해서 바꾸기 + 휴대폰용 두 번 눌러 바꾸기 */
export function useDragSwap(onSwap) {
  const [tapMode, setTapMode] = useState(false)
  const [from, setFrom] = useState(null)
  const [over, setOver] = useState(null)
  const props = (pos, canDrag = true) => ({
    draggable: canDrag,
    'data-slot': pos,
    onDragStart: canDrag ? (e) => { e.dataTransfer.setData('text/plain', String(pos)); e.dataTransfer.effectAllowed = 'move'; setFrom(pos) } : undefined,
    onDragEnd: () => { setFrom(null); setOver(null) },
    onDragOver: (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== pos) setOver(pos) },
    onDragLeave: () => setOver((o) => (o === pos ? null : o)),
    onDrop: (e) => { e.preventDefault(); const f = Number(e.dataTransfer.getData('text/plain')); setFrom(null); setOver(null); if (Number.isInteger(f) && f !== pos) onSwap(f, pos) },
  })
  /** 칸 옮기기 모드에서 누르기: 처음 누른 칸 → 다음 누른 칸과 바꾼다. 처리했으면 true */
  const tap = (pos, filled = true) => {
    if (!tapMode) return false
    if (from == null) { if (filled) setFrom(pos); return true }
    if (from !== pos) onSwap(from, pos)
    setFrom(null); return true
  }
  const ring = (pos) => (from === pos ? ' ring-2 ring-gold' : over === pos ? ' ring-2 ring-gold/50' : '')
  return { tapMode, setTapMode: (v) => { setTapMode(v); setFrom(null) }, from, props, tap, ring }
}
