// 비령 V.01-75 — 전설 물고기: 어종마다 움직임의 개수(쉼 · 버팀 · 돌진 · 잠수)와 전체 수가 정해져 있고, 순서만 잡을 때마다 섞인다.
//  · 어종마다 기믹이 하나씩 다르다. 깊은 낚시터일수록 어렵다(연못 < 계곡 < 강 < 호수 < 폭포).
//  · mix: [쉼, 버팀, 돌진, 잠수] · start: 처음 거리 · g: 기믹
export const LEGENDS = {
  // 연못
  f084: { start: 15, mix: [3, 5, 4, 2], g: 'five', name: '다섯 빛깔', desc: '다섯 수마다 빛깔이 바뀌며 줄이 거꾸로 듣는다. 그 차례엔 당기면 느슨해지고, 풀면 팽팽해진다.' },
  f081: { start: 13, mix: [5, 4, 3, 2], g: 'lady', name: '아씨의 시샘', desc: '같은 행동을 세 번 잇달아 하면 물 밑에서 아씨가 줄을 낚아챈다(팽팽함 +2).' },
  f082: { start: 12, mix: [4, 6, 2, 1], g: 'shell', name: '등딱지', desc: '버틸 때는 등딱지에 숨어, 당겨도 끌려오지 않는다.' },
  f083: { start: 9, mix: [3, 4, 4, 3], g: 'dream', name: '몽유', desc: '보이는 움직임 가운데 하나는 꿈이다. 셋 중 하나꼴로 틀리게 보인다.' },
  // 계곡
  f164: { start: 10, mix: [4, 4, 5, 2], g: 'cloud', name: '구름', desc: '한 수 걸러 한 번씩, 다음 움직임이 구름에 가려 보이지 않는다.' },
  f163: { start: 13, mix: [5, 5, 4, 1], g: 'rage', name: '붉은 눈', desc: '줄이 8보다 팽팽할 때 돌진하면 줄이 1 더 팽팽해진다.' },
  f162: { start: 11, mix: [5, 3, 5, 2], g: 'tiger', name: '범의 도약', desc: '돌진할 때 줄을 풀지 않으면 거리가 1 더 벌어진다.' },
  f166: { start: 11, mix: [4, 4, 3, 3], g: 'echo', name: '메아리', desc: '바로 앞 차례에 팽팽해진 줄이 절반만큼 한 번 더 울린다.' },
  f165: { start: 13, mix: [5, 6, 3, 1], g: 'rock', name: '등에 진 바위', desc: '처음 두 번 당길 때는 바위만 떨어지고 끌려오지 않는다.' },
  // 강
  f230: { start: 10, mix: [5, 4, 5, 2], g: 'shade', name: '그림자', desc: '거리가 절반 아래로 가까워지면 움직임이 보이지 않는다.' },
  f231: { start: 11, mix: [4, 6, 4, 2], g: 'wheel', name: '수레바퀴', desc: '네 수마다 바퀴가 구르며 거리가 1 벌어진다.' },
  f232: { start: 12, mix: [5, 3, 6, 1], g: 'gold', name: '황금 비늘', desc: '줄이 4보다 느슨하면 비늘에 미끄러져 당겨도 끌려오지 않는다.' },
  f233: { start: 10, mix: [3, 4, 5, 5], g: 'mud', name: '뻘 속으로', desc: '잠수할 때 줄을 풀면 뻘에 박혀 거리가 1 더 벌어진다.' },
  f234: { start: 10, mix: [4, 4, 5, 2], g: 'mill', name: '물레방아', desc: '세 수마다 물레방아가 돌아 줄이 저절로 1 팽팽해진다.' },
  // 호수
  f310: { start: 12, mix: [4, 5, 5, 2], g: 'salt', name: '소금기', desc: '다섯 수마다 소금에 줄이 삭아, 줄이 버티는 한계가 1씩 준다.' },
  f311: { start: 11, mix: [5, 4, 5, 2], g: 'slick', name: '미끄러운 은비늘', desc: '잇달아 당기면 두 번째부터는 1 덜 끌려온다.' },
  f312: { start: 12, mix: [3, 4, 7, 3], g: 'breath', name: '아기 고래의 숨', desc: '세 수마다 숨을 쉬러 떠오른다. 그때 당기면 1 더, 다른 때 돌진 중에 당기면 1 더 멀어진다.' },
  f313: { start: 11, mix: [4, 6, 5, 2], g: 'stars', name: '별자리', desc: '거리가 절반이 되는 순간, 등의 별이 켜지며 거리가 2 벌어진다(한 번).' },
  f314: { start: 14, mix: [6, 5, 5, 2], g: 'spout', name: '용오름', desc: '돌진한 다음 차례에는 줄이 1 더 팽팽해진다.' },
  // 폭포
  f377: { start: 16, mix: [4, 4, 8, 1], g: 'gate', name: '등용문', desc: '돌진할 때 당기면 폭포를 거스르는 힘에 2 끌려온다. 대신 쉴 때는 1 덜 끌려온다.' },
  f378: { start: 13, mix: [6, 4, 7, 2], g: 'coil', name: '또아리', desc: '네 번 당길 때마다 줄을 감아, 줄이 버티는 한계가 1씩 준다.' },
  f379: { start: 14, mix: [7, 5, 5, 2], g: 'light', name: '눈부신 비늘', desc: '빛에 눈이 부셔 바로 다음 움직임은 보이지 않고, 그 뒤의 움직임만 보인다.' },
  f380: { start: 18, mix: [6, 6, 4, 2], g: 'weight', name: '산신의 무게', desc: '가까워질수록 무거워진다. 거리가 4 이하면 버틸 때 당겨도 끌려오지 않는다.' },
  f381: { start: 13, mix: [6, 6, 5, 3], g: 'ghost', name: '헛것', desc: '움직임은 한 수 앞만 보이고, 넷 중 하나는 헛것이다.' },
}
export const legendOf = (f) => LEGENDS[f] ?? null
const K = ['rest', 'hold', 'rush', 'dive']
export const legendTurns = (L) => L.mix.reduce((a, b) => a + b, 0)
/** 정해진 개수를 섞는다. 돌진이 셋 이상 잇달거나 첫 수부터 돌진하지는 않게 */
export function legendSeq(L, rng = Math.random) {
  const pool = L.mix.flatMap((n, i) => Array(n).fill(K[i]))
  for (let t = 0; t < 60; t++) {
    const a = [...pool]
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
    if (a[0] === 'rush') continue
    if (a.some((m, i) => m === 'rush' && a[i + 1] === 'rush' && a[i + 2] === 'rush')) continue
    return a
  }
  return pool
}
/** 화면에 보이는 움직임(기믹이 속이는 것까지). null 은 보이지 않는 것 */
export function legendShown(L, seq, rng = Math.random) {
  const wrong = (m) => K[(K.indexOf(m) + 1 + Math.floor(rng() * 3)) % 4]
  if (L.g === 'dream') return seq.map((m) => (rng() < 1 / 3 ? wrong(m) : m))
  if (L.g === 'ghost') return seq.map((m) => (rng() < 1 / 4 ? wrong(m) : m))
  if (L.g === 'cloud') return seq.map((m, i) => (i % 2 ? null : m))
  return seq
}
/** 지금 보이는 앞 움직임 n 개 */
export function legendAhead(L, st, shown, n) {
  if (L.g === 'ghost') n = Math.min(n, 1)
  if (L.g === 'shade' && st.dist * 2 <= st.start) return []
  const out = shown.slice(st.turn, st.turn + n)
  if (L.g === 'light' && out.length) out[0] = null
  return out
}
/** 한 차례의 결과를 기믹에 맞춰 고친다. { dd, dt, limit, note } · g: 기믹이 기억하는 것 */
export function legendStep(L, st, move, action, dd, dt) {
  const g = { ...(st.g ?? {}) }, n = st.turn + 1
  let limit = st.limit, note = ''
  g.same = g.act === action ? (g.same ?? 1) + 1 : 1; g.act = action
  if (action === 'pull') g.pulls = (g.pulls ?? 0) + 1
  const near = (v) => Math.min(0, v)
  switch (L.g) {
    case 'five': if (n % 5 === 0) { dt = -dt; note = '빛깔이 바뀌며 줄이 거꾸로 들었다' } break
    case 'lady': if (g.same >= 3) { dt += 2; g.same = 0; note = '아씨가 줄을 낚아챘다' } break
    case 'shell': if (move === 'hold' && action === 'pull') { dd = Math.max(0, dd); note = '등딱지에 숨었다' } break
    case 'rage': if (move === 'rush' && st.ten >= 8) { dt += 1; note = '붉은 눈이 타오른다' } break
    case 'tiger': if (move === 'rush' && action !== 'give') { dd += 1; note = '범처럼 뛰어올랐다' } break
    case 'echo': { const e = Math.floor(Math.max(0, g.last ?? 0) / 2); g.last = dt; if (e) { dt += e; note = '메아리가 줄을 울렸다' } break }
    case 'rock': if (action === 'pull' && g.pulls <= 2) { dd = Math.max(0, dd); note = '바위가 떨어졌다' } break
    case 'wheel': if (n % 4 === 0) { dd += 1; note = '수레바퀴가 굴렀다' } break
    case 'gold': if (action === 'pull' && st.ten < 4) { dd = Math.max(0, dd); note = '금비늘에 미끄러졌다' } break
    case 'mud': if (move === 'dive' && action === 'give') { dd += 1; note = '뻘에 박혔다' } break
    case 'mill': if (n % 3 === 0) { dt += 1; note = '물레방아가 돌았다' } break
    case 'salt': if (n % 5 === 0) { limit -= 1; note = '소금에 줄이 삭았다' } break
    case 'slick': if (action === 'pull' && g.same >= 2) { dd = near(dd + 1); note = '은비늘이 미끄럽다' } break
    case 'breath': if (n % 3 === 0) { if (action === 'pull') { dd -= 1; note = '숨 쉬러 떠올랐다' } } else if (move === 'rush' && action === 'pull') { dd += 1; note = '어미 쪽으로 달아난다' } break
    case 'stars': if (!g.lit && (st.dist + dd) * 2 <= st.start && st.dist + dd > 0) { dd += 2; g.lit = true; note = '등의 별이 켜졌다' } break
    case 'spout': if (g.prev === 'rush') { dt += 1; note = '용오름이 줄을 감았다' } break
    case 'gate': if (action === 'pull') { if (move === 'rush') { dd -= 2; note = '폭포를 거슬러 튀어 올랐다' } else if (move === 'rest') dd = near(dd + 1) } break
    case 'coil': if (action === 'pull' && g.pulls % 4 === 0) { limit -= 1; note = '줄에 또아리를 틀었다' } break
    case 'weight': if (st.dist <= 4 && move === 'hold' && action === 'pull') { dd = Math.max(0, dd); note = '산처럼 무겁다' } break
    default: break
  }
  g.prev = move
  return { dd, dt, limit, note, g }
}
