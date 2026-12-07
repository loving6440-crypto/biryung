// 비령 V.01-27 — 급식실 교내 신문. 관리자가 날짜별로 미리 써 둔 신문이 그날(한국 시각) 급식실 맨 위에 실리고,
// 학생들은 그 아래 익명 사연을 단다. 관리자에게는 [신문 쓰기]가 보여 며칠 치를 한 번에 써서 저장할 수 있다.
import { useState } from 'react'

const cafe = () => globalThis.__BRY_CAFE
const addDay = (d, n) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10) }
const kst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10)

/** 그날 신문 본문(없으면 아무것도 안 그린다) */
export function PaperArticle({ paper }) {
  if (!paper || !(paper.title || paper.body)) return null
  return (
    <article className="mt-3 rounded-lg border border-gold/30 bg-shade/30 px-3 py-3" data-cafe-paper>
      {paper.title && <h3 className="font-serif text-base text-gold">{paper.title}</h3>}
      {paper.body && <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-paper/85">{paper.body}</p>}
      <p className="mt-2 text-[11px] text-paper/45">이 신문을 읽고 떠오른 이야기를 오른쪽 투고함에 달아 주세요.</p>
    </article>
  )
}

/** 관리자: 며칠 치 신문을 한 번에 쓰고 저장 */
export function PaperEditor({ onSaved }) {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState([])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  if (!cafe()?.admin?.()) return null

  const start = async () => {
    setOpen(true); setNote('불러오는 중…')
    const r = await cafe().papers()
    if (!r.ok) { setNote(r.message || '불러오지 못했어요.'); return }
    const list = (r.papers || []).map((p) => ({ ...p, was: p.date }))
    if (!list.length) list.push({ date: r.today || kst(), title: '', body: '' })
    setRows(list); setNote('')
  }
  const set = (i, k, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)))
  const add = () => setRows((rs) => [...rs, { date: rs.length ? addDay(rs[rs.length - 1].date, 1) : kst(), title: '', body: '' }])
  const save = async () => {
    const dates = rows.map((r) => r.date)
    if (dates.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))) { setNote('날짜를 모두 골라 주세요.'); return }
    if (new Set(dates).size !== dates.length) { setNote('같은 날짜가 두 번 있어요.'); return }
    // 날짜를 바꾼 줄은 옛 날짜를 지운다(제목 · 본문을 비워 보낸다)
    const gone = rows.filter((r) => r.was && r.was !== r.date && !dates.includes(r.was)).map((r) => ({ date: r.was, title: '', body: '' }))
    setBusy(true)
    const r = await cafe().savePapers([...gone, ...rows.map(({ date, title, body }) => ({ date, title, body }))])
    setBusy(false)
    if (r.ok) { setNote(`${rows.length}일 치를 저장했어요.`); setRows((rs) => rs.filter((x) => x.title.trim() || x.body.trim()).map((x) => ({ ...x, was: x.date }))); onSaved?.() } else setNote(r.message || '저장하지 못했어요.')
  }

  if (!open) return <button type="button" className="flat-btn-ghost text-xs" onClick={start} data-paper-edit>신문 쓰기(관리자)</button>
  return (
    <div className="mt-3 rounded-lg border border-gold/40 bg-ink/60 p-3" data-paper-editor>
      <div className="flex items-center justify-between">
        <b className="text-sm text-gold">교내 신문 쓰기 · 관리자</b>
        <button type="button" className="text-xs text-paper/60" onClick={() => setOpen(false)}>닫기</button>
      </div>
      <p className="mt-1 text-[11px] text-paper/55">날짜마다 그날 급식실에 실릴 신문을 적어 두세요. 그날이 오기 전에는 관리자에게만 보여요. 제목과 본문을 모두 비우고 저장하면 그날 신문이 지워져요.</p>
      <div className="mt-2 max-h-[60vh] space-y-3 overflow-y-auto pr-1">
        {rows.map((r, i) => (
          <div key={i} className="rounded border border-edge/25 p-2" data-paper-row>
            <div className="flex items-center gap-2">
              <input type="date" value={r.date} onChange={(e) => set(i, 'date', e.target.value)} className="rounded border border-edge/25 bg-ink-muted/60 px-1 py-0.5 text-xs text-paper" aria-label="날짜" />
              <button type="button" className="ml-auto text-[11px] text-paper/50" onClick={() => { set(i, 'title', ''); set(i, 'body', '') }}>비우기</button>
            </div>
            <input value={r.title} onChange={(e) => set(i, 'title', e.target.value.slice(0, 80))} placeholder="제목" aria-label="제목"
              className="mt-1 w-full rounded border border-edge/25 bg-ink-muted/60 px-2 py-1 text-sm text-paper" />
            <textarea value={r.body} onChange={(e) => set(i, 'body', e.target.value.slice(0, 4000))} rows={4} placeholder="본문" aria-label="본문"
              className="mt-1 w-full rounded border border-edge/25 bg-ink-muted/60 px-2 py-1 text-sm text-paper" />
            <p className="text-right text-[10px] text-paper/40">{r.body.length} / 4000</p>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" className="flat-btn-ghost text-xs" onClick={add}>+ 다음 날 추가</button>
        <button type="button" className="flat-btn ml-auto text-xs disabled:opacity-40" disabled={busy || !rows.length} onClick={save} data-paper-save>모두 저장</button>
      </div>
      {note && <p className="mt-1 text-[11px] text-gold" role="status">{note}</p>}
    </div>
  )
}
