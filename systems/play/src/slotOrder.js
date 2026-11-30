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

