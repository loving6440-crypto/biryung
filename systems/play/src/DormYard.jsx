// 비령 V.01-22 생활관 앞마당 — 마당을 둘러보고 자리를 살핀다(본편 5장 · 7장에서 찾아간다).
import { useEffect, useState } from 'react'
import { YARD } from './storyPlaces.js'
import Fishing from './Fishing.jsx' // V.01-57 연못 낚시

export default function DormYard({ onVisit }) {
  const [spot, setSpot] = useState(null)
  useEffect(() => { onVisit?.('dorm:yard') }, [])
  const look = (s) => { setSpot(s.id); onVisit?.(`dorm:yard:${s.id}`) }
  const cur = YARD.spots.find((s) => s.id === spot)
  return (
    <section aria-label="앞마당" data-dorm-yard>
      <h2 className="font-serif text-2xl text-gold">앞마당</h2>
      <p className="mt-2 text-sm leading-relaxed text-paper/80">{YARD.intro}</p>
      <p className="mt-4 text-[11px] tracking-widest text-paper/55">살펴볼 자리</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="살펴볼 자리">
        {YARD.spots.map((s) => (
          <button key={s.id} type="button" data-yard-spot={s.id} aria-pressed={spot === s.id} onClick={() => look(s)}
            className={`tilt rounded-xl px-4 py-2 text-sm text-paper ${spot === s.id ? 'bg-gold-fill/30' : 'bg-edge/[0.07] hover:bg-gold-fill/20'}`}>{s.name}</button>
        ))}
      </div>
      {cur && <div className="ink-panel mt-4 rounded-xl p-5"><p className="mb-2 text-[11px] tracking-widest text-gold">앞마당 · {cur.name}</p><p className="text-sm leading-relaxed text-paper/85">{cur.text}</p></div>}
      {cur?.id === 'pond' && <Fishing spot="pond" />}
    </section>
  )
}
