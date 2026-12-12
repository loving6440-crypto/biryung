// 비령 V.01-31 — 영능력 · 아이템 목록 찾기. 전투 화면(혼자 · 일행)과 보스 전투 가져가기 고르기에서 쓴다.
// 이름 · 설명 · 자세한 효과 글에 낱말이 모두 들어 있는 것만 남긴다(띄어 쓴 낱말마다).
import { useState } from 'react'

const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim()
const textOf = (x) => norm([x?.label, x?.name, x?.note, x?.detail, x?.desc, x?.effectText, ...(x?.tags ?? [])].filter(Boolean).join(' '))

/** 검색어(q)에 맞는가 — 빈 검색어는 언제나 참 */
export const matchQ = (x, q) => { const words = norm(q).split(' ').filter(Boolean); if (!words.length) return true; const t = textOf(x); return words.every((w) => t.includes(w)) }

/** [q, 입력칸] — 목록이 몇 개 이상일 때만 입력칸을 보인다 */
export function useFind(count, placeholder = '이름이나 효과로 찾기', min = 5) {
  const [q, setQ] = useState('')
  const box = count >= min || q ? (
    <div className="mt-2 flex items-center gap-2" data-find-box>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="w-full rounded-lg border border-edge/25 bg-ink-muted/60 px-2 py-1 text-sm text-paper placeholder:text-paper/35" />
      {q && <button type="button" className="shrink-0 text-xs text-paper/60" onClick={() => setQ('')}>지우기</button>}
    </div>
  ) : null
  return [q, box]
}

/** V.01-31 제작법 즐겨찾기 — 이 브라우저에 사람마다 저장(가벼운 편의 기능) */
const favKey = (player) => `bry-recipe-fav:${globalThis.BiryeongAuth?.session?.() || player?.createdAt || 'local'}`
const readFav = (player) => { try { return new Set(JSON.parse(localStorage.getItem(favKey(player)) || '[]')) } catch { return new Set() } }
export function useRecipeFav(player) {
  const [fav, setFav] = useState(() => readFav(player))
  const toggle = (id) => setFav((cur) => {
    const next = new Set(cur); if (next.has(id)) next.delete(id); else next.add(id)
    try { localStorage.setItem(favKey(player), JSON.stringify([...next])) } catch { /* 저장이 막힌 브라우저 */ }
    return next
  })
  return [fav, toggle]
}
