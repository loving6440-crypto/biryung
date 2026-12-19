// 비령 V.01-58 날씨 — 하루를 새벽 · 아침 · 점심 · 저녁 · 밤으로 나누고, 앞 시간대의 날씨에서 자연스럽게 이어지게 바뀐다.
// 서버 없이도 모든 학생에게 같은 날씨가 보이도록, 날짜 · 시간대로 정해지는 난수로 굴린다(같은 시각이면 누구나 같은 날씨).
// 급식실의 일기예보(Forecast.jsx)와 낚시(fishing.js)가 같이 쓴다.

export const SLOTS = [
  { id: 'dawn', name: '새벽', from: 3, to: 6 },
  { id: 'morning', name: '아침', from: 6, to: 11 },
  { id: 'noon', name: '점심', from: 11, to: 17 },
  { id: 'evening', name: '저녁', from: 17, to: 20 },
  { id: 'night', name: '밤', from: 20, to: 27 }, // 20시 ~ 다음 날 3시
]
export const WEATHERS = ['맑음', '흐림', '비', '천둥', '안개']
export const WEATHER_ICON = { 맑음: '☀', 흐림: '☁', 비: '☂', 천둥: '⚡', 안개: '≋' }
export const WEATHER_NIGHT_ICON = { 맑음: '☾' }

const pad = (n) => String(n).padStart(2, '0')
// 모두에게 같은 날씨가 보이도록 한국 시각(UTC+9)으로 센다
const keyUTC = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
export const kst = (t) => new Date(t + 9 * 3600000)
const keyOf = (t) => keyUTC(kst(t))
const hashOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const rand = (s) => (hashOf(s) % 100000) / 100000

/** 지금 시각이 속한 「날」과 시간대. 새벽 0~3시는 전날의 밤으로 친다. */
export function slotAt(now = Date.now()) {
  const h = kst(now).getUTCHours()
  if (h < 3) return { day: keyOf(now - 86400000), idx: 4, slot: SLOTS[4] }
  const idx = SLOTS.findIndex((s) => h >= s.from && h < s.to)
  return { day: keyOf(now), idx, slot: SLOTS[idx] }
}

// 앞 시간대 날씨 → 다음 시간대 날씨의 확률(%). 안개는 새벽 · 아침에만 낀다. 천둥은 점심 · 저녁에 더 잘 친다.
function nextWeather(prev, idx, r) {
  const fogOk = idx <= 1, stormy = idx === 2 || idx === 3
  const T = {
    맑음: { 맑음: 68, 흐림: 24, 안개: fogOk ? 10 : 0 },
    흐림: { 맑음: 30, 흐림: 42, 비: 22, 안개: fogOk ? 9 : 0 },
    비: { 비: 48, 흐림: 34, 천둥: stormy ? 20 : 5, 맑음: 3 },
    천둥: { 비: 60, 천둥: 18, 흐림: 22 },
    안개: fogOk ? { 안개: 35, 맑음: 40, 흐림: 25 } : { 맑음: 55, 흐림: 45 },
  }[prev] ?? { 맑음: 60, 흐림: 40 }
  const tot = Object.values(T).reduce((a, b) => a + b, 0)
  let x = r * tot
  for (const [w, p] of Object.entries(T)) { x -= p; if (x < 0) return w }
  return '맑음'
}

const cache = new Map()
const EPOCH = Date.UTC(2026, 0, 1)
const dayIdx = (day) => { const [y, m, d] = day.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000) }
const dayAt = (j) => keyUTC(new Date(EPOCH + j * 86400000))
/** 그날의 다섯 시간대 날씨. 2026년 1월 1일부터 시간대마다 이어 굴리므로, 어제 밤 날씨에서 오늘 새벽이 그대로 이어진다(모두에게 같다). */
export function dayWeather(day) {
  if (cache.has(day)) return cache.get(day)
  const days = dayIdx(day)
  if (days < 0) { let w = '맑음'; const list = SLOTS.map((_, i) => (w = nextWeather(w, i, rand(`${day}:${i}:biryeong-weather`)))); cache.set(day, list); return list }
  // 캐시에 있는 가장 가까운 앞날부터 이어 굴린다
  let k = days - 1, w = '맑음'
  for (; k >= 0; k--) { const dk = dayAt(k); if (cache.has(dk)) { w = cache.get(dk)[4]; break } }
  for (let j = k + 1; j <= days; j++) {
    const dk = dayAt(j)
    const list = []
    for (let i = 0; i < SLOTS.length; i++) { w = nextWeather(w, i, rand(`${dk}:${i}:biryeong-weather`)); list.push(w) }
    cache.set(dk, list)
  }
  return cache.get(day)
}

/** 지금 날씨 + 비 갠 뒤 여부 */
export function weatherAt(now = Date.now()) {
  const { day, idx, slot } = slotAt(now)
  const list = dayWeather(day)
  const w = list[idx]
  const rainy = (x) => x === '비' || x === '천둥'
  let prev = idx > 0 ? list[idx - 1] : null
  if (prev == null) { const y = slotAt(now - 6 * 3600000); prev = dayWeather(y.day)[4] }
  return { day, idx, slot, weather: w, afterRain: !rainy(w) && rainy(prev), list }
}

/** 오늘과 내일의 일기예보 */
export function forecast(now = Date.now()) {
  const cur = slotAt(now)
  const tomorrow = dayAt(dayIdx(cur.day) + 1)
  return { today: { day: cur.day, list: dayWeather(cur.day) }, tomorrow: { day: tomorrow, list: dayWeather(tomorrow) }, now: cur.idx }
}
