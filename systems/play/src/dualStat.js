// V.01-42 육조를 올리는 아이템은 전투 · 개척 어디서든 쓴다 — 전투 중에 쓰면 전투용 스탯, 개척 중에 쓰면 개척용 스탯이 오른다.
//   예전엔 전투용(battleStat)과 개척용(hunt.stat)이 따로 나뉘어 있었고 수치(+2~+6)가 만렙 40 · 보정 포함 50~70 기준에서 너무 작았다.
//   · 전투 중: 혼자든 일행이든 그 전투 동안 (V.01-53)
//   · 개척 중: 이번 개척 동안 (개척 아이템 칸에서 쓴다 · 턴을 쓰지 않는다)
//   · 둘 다 아닐 때(평소)에는 쓸 수 없다 — 스탯 버프가 공짜로 20분 붙던 문제도 같이 막는다.
const SK = { insight: '안목', aggression: '호전', endurance: '인내', control: '절제', agility: '신속', comprehension: '이해' }
const ALL6 = (v) => Object.fromEntries(Object.keys(SK).map((k) => [k, v]))
// id → [스탯, 개척에서만 붙는 덤(턴 등), 어디서든 붙는 덤(체력 등)]
export const DUAL_STAT = {
  'nw-crystal-whetstone': [{ aggression: 8, insight: 4 }],
  'nw-wolf-howl-charm': [{ aggression: 10 }],
  'cinnabar-paste': [{ control: 10, insight: 4 }],
  'antler-tonic': [{ aggression: 8, endurance: 6 }, null, { hp: 20 }],
  'nw-antler-syrup-pill': [{ endurance: 10, aggression: 6 }, null, { hp: 30 }],
  'white-wolf-amulet': [{ aggression: 12, agility: 6 }],
  'nw-oyster-pine-grill': [{ endurance: 8 }, { turns: 3 }],
  'greens-sujebi': [{ insight: 6, endurance: 6 }, { turns: 4 }],
  'arrowroot-tea': [{ endurance: 10, control: 6 }],
  'grilled-deodeok': [{ insight: 8, comprehension: 8 }],
  'hawk-quill': [{ insight: 10, agility: 10, comprehension: 6 }, { turns: 2 }],
  'somdari-tea': [ALL6(8), { turns: 5 }],
}
const line = (st) => (Object.keys(st).length === 6 && new Set(Object.values(st)).size === 1 ? `모든 육조 +${Object.values(st)[0]}` : Object.entries(st).map(([k, v]) => `${SK[k]} +${v}`).join(' · '))
export function applyDualStat(items) {
  for (const it of items) {
    const row = DUAL_STAT[it.id]
    if (!row) continue
    const [st, huntExtra, both] = row
    const e = { battleStat: { ...st }, hunt: { ...(huntExtra ?? {}), stat: { ...st } }, ...(both ?? {}) }
    it.effect = e
    it.battle = true
    it.dualStat = true
    delete it.only
    it.tags = [...new Set([...(it.tags ?? []), '전투 중 사용 가능', '#턴소모無', '#개척'])]
    const extra = [huntExtra?.turns ? `개척 행동 턴 +${huntExtra.turns}` : '', both?.hp ? `체력 +${both.hp}` : ''].filter(Boolean)
    it.effectText = `전투 중: ${line(st)} (그 전투 동안) / 개척 중: 이번 개척 동안 ${line(st)}${extra.length ? ` / ${extra.join(' · ')}` : ''} — 전투나 개척 중에만 쓴다`
  }
  return items
}

// V.01-53 적힌 효과는 혼자든 일행이든 똑같이 — 설명도 그에 맞춘다
export function applySoloParity(items) {
for (const it of items) {
  if (!it.effectText) continue
  it.effectText = it.effectText
    .replace(/\(다인 전투는 그 전투 동안, 단독 전투는 20분\)/g, '(그 전투 동안)')
    .replace(/^일행 전투 중에만: /, '전투 중: ')
    .replace(/^일행 추가전투 중에만: /, '추가전투 중에만: ')
  const e = it.effect ?? {}
  if (!e.partyBoost && !e.borrowPsychic) it.effectText = it.effectText.replace(' (일행 전투에서만 쓸 수 있다)', '')
  if (e.partyHp || e.partyMp || e.partyStat || e.partyCleanse || e.partyCharms) {
    if (!/혼자/.test(it.effectText)) it.effectText += ' (혼자 싸울 땐 나에게)'
  }
}
}
