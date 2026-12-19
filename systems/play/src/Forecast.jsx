// 비령 V.01-58 급식실 일기예보 — 오늘 · 내일의 새벽 · 아침 · 점심 · 저녁 · 밤 날씨와 달. 날씨 규칙은 weather.js
import { useEffect, useState } from 'react'
import { SLOTS, WEATHER_ICON, WEATHER_NIGHT_ICON, forecast } from './weather.js'
import { moonOf } from './fishing.js'

const icon = (w, i) => ((i === 0 || i === 4) && WEATHER_NIGHT_ICON[w]) || WEATHER_ICON[w] || '·'
const label = (day) => { const [, m, d] = day.split('-').map(Number); return `${m}월 ${d}일` }

function Row({ title, day, list, now }) {
  return (
    <div>
      <p className="text-[11px] tracking-widest text-paper/55">{title} · {label(day)}</p>
      <ol className="mt-1.5 grid grid-cols-5 gap-1.5">
        {SLOTS.map((s, i) => (
          <li key={s.id} data-forecast-slot={s.id} className={`rounded-lg px-1 py-2 text-center ${now === i ? 'bg-gold-fill/25 ring-1 ring-gold/50' : 'bg-edge/[0.07]'}`}>
            <p className="text-[10px] text-paper/60">{s.name}{now === i ? ' · 지금' : ''}</p>
            <p className="font-serif text-xl text-gold" aria-hidden="true">{icon(list[i], i)}</p>
            <p className="text-[11px] text-paper/85">{list[i]}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function Forecast() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t) }, [])
  const f = forecast(now), moon = moonOf(now)
  return (
    <section aria-label="일기예보" data-forecast className="ink-panel mb-4 rounded-xl p-4">
      <p className="font-serif text-lg text-gold">오늘의 일기예보</p>
      <p className="mt-1 text-xs text-paper/65">급식실 게시판에 붙은 일기예보. 새벽(3~6시) · 아침(6~11시) · 점심(11~17시) · 저녁(17~20시) · 밤(20~3시)으로 나뉘고, 날씨는 앞 시간대에서 이어져 바뀐다. 오늘 밤의 달: {moon.label}.</p>
      <div className="mt-3 space-y-3">
        <Row title="오늘" day={f.today.day} list={f.today.list} now={f.now} />
        <Row title="내일" day={f.tomorrow.day} list={f.tomorrow.list} now={-1} />
      </div>
      <p className="mt-2 text-[11px] text-paper/50">비 오는 날 · 비 갠 뒤 · 안개 · 천둥, 보름 · 그믐에만 나오는 물고기가 있다.</p>
    </section>
  )
}
