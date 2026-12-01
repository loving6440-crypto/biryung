// V.01 소지품 · 보관함 칸을 직접 옮기고 바꾸기(드래그 — 휴대폰은 [칸 옮기기]를 켜고 두 칸을 차례로 누른다).

/** 칸 배치: order(저장된 칸 → 열쇠 배열, 빈 칸은 null)를 따르고, 거기 없는 묶음은 앞의 빈 칸부터 채운다. */
export function arrange(keys, order, total) {
  const n = Math.max(total, keys.length)
  const slots = Array(n).fill(null), left = new Set(keys)
  ;(Array.isArray(order) ? order : []).forEach((k, p) => { if (p < n && k && left.has(k)) { slots[p] = k; left.delete(k) } })
  for (const k of keys) if (left.has(k)) { const p = slots.indexOf(null); if (p < 0) slots.push(k); else slots[p] = k; left.delete(k) }
  return slots
}
export const swapAt = (arr, a, b) => { const x = [...arr]; [x[a], x[b]] = [x[b] ?? null, x[a] ?? null]; return x }
/** id 목록을 저장된 순서대로(모르는 것은 원래 순서로 뒤에) */
export function sortIds(ids, order) {
  const at = new Map((Array.isArray(order) ? order : []).map((k, i) => [k, i]))
  return [...ids].sort((a, b) => (at.has(a) ? at.get(a) : 1e6 + ids.indexOf(a)) - (at.has(b) ? at.get(b) : 1e6 + ids.indexOf(b)))
}


// V.01 자동 정렬 — [분류순]: 정해 둔 분류 순서대로, 같은 분류끼리는 가나다 / [가나다순]: 이름 가나다
export const SORT_CATS = ['무구', '신체', '장신구', '장비', '강화 패', '도구', '음식', '음료', '공예품', '소모품', '재료', '기타']
export function sortCat(it) {
  const t = it?.tags ?? [], k = it?.kind
  if (k === 'gear') return t.includes('무구') ? '무구' : t.includes('신체') ? '신체' : t.includes('장신구') ? '장신구' : '장비'
  if (k === 'tool') return t.some((x) => /강화|교환/.test(x)) ? '강화 패' : '도구'
  return { food: '음식', drink: '음료', craft: '공예품', consumable: '소모품', material: '재료' }[k] ?? '기타'
}
const ko = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'ko')
/** keys: 'id' 또는 'id:묶음번호'. itemOf(id) 로 물건을 찾는다. 빈 칸 없이 앞에서부터 채운 새 순서를 돌려준다. */
export function sortKeys(keys, mode, itemOf) {
  const split = (k) => { const s = String(k), i = s.lastIndexOf(':'); return i > 0 && /^\d+$/.test(s.slice(i + 1)) ? [s.slice(0, i), Number(s.slice(i + 1))] : [s, 0] }
  const rank = (it) => { const c = SORT_CATS.indexOf(sortCat(it)); return c < 0 ? SORT_CATS.length : c }
  return [...keys].filter(Boolean).sort((a, b) => {
    const [ia, na] = split(a), [ib, nb] = split(b), A = itemOf(ia), B = itemOf(ib)
    if (mode === 'cat') { const r = rank(A) - rank(B); if (r) return r }
    return ko(A?.name ?? ia, B?.name ?? ib) || ko(ia, ib) || na - nb
  })
}
