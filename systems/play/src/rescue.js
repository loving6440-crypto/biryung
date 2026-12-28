// 비령 V.01-71 물치항 구조 터(본편 6장 「신 넷」) — 개척 판을 그대로 쓰되 물건 대신 사람을 구한다.
//  · 한 번 뛰어들 때 의지력 20. 그 안에서 30턴 동안 움직이고 구한다(사람을 구할 때마다 의지력을 또 쓰지 않는다).
//  · 무너진 담벼락 · 벽이 쏟아진 집 · 쏟아진 지붕 · 범람한 물이 길을 막는다. 옆 칸에서 한 자리에 두 번까지 — 50% 고정 확률로 1~2명.
//  · 20% 산신의 가호 · 20% 용왕신의 가호(영물) · 20% 해풍괴(요괴 · 4단계).
// 개척 터 목록(HUNT_SITES)에는 감춰서(열거되지 않게) 올린다 — 재료 · 도감 · 매입가 · 터 고르기가 이 터를 세지 않는다.

export const RESCUE_ID = 'mulchi-alley'
export const RESCUE_COST = 20
export const RESCUE_RATE = 50
export const RESCUE_TRIES = 2
export const HAZARDS = {
  wall: { name: '무너진 담벼락', symbol: '▤', background: '#b9b0a2', color: '#3b332a', who: '담 밑에서' },
  house: { name: '벽이 쏟아진 집', symbol: '⌂', background: '#d9b48f', color: '#4a2a12', who: '집 안에서' },
  roof: { name: '쏟아진 지붕', symbol: '▲', background: '#8f9bb0', color: '#1b2536', who: '지붕 밑에서' },
  flood: { name: '범람한 물', symbol: '≈', background: '#9fd0e6', color: '#0c4763', who: '물속에서' },
}
export const BOONS = {
  san: { name: '산신의 가호', turns: 5, text: '무너지던 흙이 멈췄다. 행동 턴 +5' },
  yong: { name: '용왕신의 가호', mp: 20, text: '밀려들던 물이 물러났다. 의지력 +20' },
}
// # 장애물 · . 길 (왼쪽 아래 A10 에서 시작)
export const RESCUE_MAPS = [
  ['.#..#.#..#', '..#....#..', '#..#.#..#.', '.#...#.#..', '..#.#....#', '#...#.#.#.', '.#.#......', '...#.#.#.#', '#.#..#....', '....#..#.#'],
  ['#...#..#..', '..#...#..#', '#..#.#..#.', '..#....#..', '#...#.#..#', '..#.#...#.', '#.......#.', '..#.#.#...', '.#..#..#.#', '...#..#...'],
  ['..#.#...#.', '#.....#...', '..#.#..#.#', '#...#.#...', '..#.....#.', '#..#.#.#..', '..#..#...#', '#...#..#..', '..#...#..#', '.#..#...##'],
]
export const isRescue = (session) => session?.siteId === RESCUE_ID
/** 요괴 자리만 비워 둔 터 정의. 뛰어들 때마다 makeRescueSite 가 골목을 새로 짠다. */
export const RESCUE_SITE = { id: RESCUE_ID, name: '물치항 골목', region: '물치항', path: 'mulchi', cost: RESCUE_COST, start: { x: 0, y: 9 }, maxTurns: 30, nodes: [], spirits: [] }
export function registerRescue(SITES) { if (!SITES[RESCUE_ID]) Object.defineProperty(SITES, RESCUE_ID, { value: RESCUE_SITE, enumerable: false }) }

export function makeRescueSite(enemy = null, rng = Math.random) {
  const map = RESCUE_MAPS[Math.floor(rng() * RESCUE_MAPS.length)], keys = Object.keys(HAZARDS), nodes = []
  map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return
    const hazard = keys[Math.floor(rng() * keys.length)]
    nodes.push({ id: `${String.fromCharCode(65 + x)}${y + 1}`, kind: 'obstacle', x, y, level: 1, rescue: true, hazard, name: HAZARDS[hazard].name, tries: RESCUE_TRIES })
  }))
  return {
    ...RESCUE_SITE, nodes,
    spirits: Object.entries(BOONS).map(([boon, b]) => ({ chance: 0.2, kind: 'spirit', name: b.name, level: 1, boon })),
    ghost: enemy ? { chance: 0.2, kind: 'ghost', name: enemy.name, level: 4, enemy, rewardSpirit: 0, rewardItems: [] } : null,
  }
}

/** huntField.js attemptHunt 가 구조 터의 칸을 만나면 여기로 온다. (칸의 거리 · 턴 확인은 이미 끝난 뒤) */
export function attemptRescue(player, node, { endTurn, addLog }, now = Date.now(), rng = Math.random) {
  const s = player.huntExpedition
  const spend = (nodes) => nodes.map((n) => (n.id === node.id ? { ...n, attemptsLeft: node.boon ? 0 : n.attemptsLeft - 1 } : n))
  if (node.boon) {
    const b = BOONS[node.boon], text = `${b.name} — ${b.text}`
    const next = b.mp ? { ...player, mp: Math.min(player.mpMax ?? player.mp + b.mp, player.mp + b.mp) } : player
    return { player: endTurn(next, addLog({ ...s, maxTurns: s.maxTurns + (b.turns || 0), nodes: spend(s.nodes) }, text), now), logs: [`구조: ${text}`], success: true, rewards: {}, rescued: 0 }
  }
  const rescued = rng() * 100 < RESCUE_RATE ? 1 + Math.floor(rng() * 2) : 0
  const text = rescued ? `${node.name}: ${HAZARDS[node.hazard]?.who ?? ''} ${rescued}명을 끌어냈다!` : `${node.name}: 손이 닿지 않았다.${node.attemptsLeft > 1 ? ' 한 번 더 해 볼 수 있다.' : ''}`
  return { player: endTurn(player, addLog({ ...s, rescued: (s.rescued || 0) + rescued, nodes: spend(s.nodes) }, text), now), logs: [`구조: ${text}`], success: rescued > 0, rewards: {}, rescued }
}
