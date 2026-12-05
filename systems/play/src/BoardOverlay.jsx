// 비령 V.01-24 — 패 놀이터 단체 게임 알림 창. 신청을 받았거나 판이 진행 중이면, 패 놀이터 화면 밖(본관 · 기숙사 · 첫 화면 어디든)에서도
// 화면 오른쪽 아래에 판을 띄워 수락 · 거절하고 그대로 이어서 둘 수 있게 한다. 패 놀이터 [놀이하기]를 보고 있을 때는 거기서 보이므로 숨긴다.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { subscribe, getState } from './boardNet.js'
import OmokGame from '@vault/ui/components/locations/OmokGame.jsx'
import YutGame from '@vault/ui/components/locations/YutGame.jsx'
import RummikubGame from '@vault/ui/components/locations/RummikubGame.jsx'
import YachtGame from '@vault/ui/components/locations/YachtGame.jsx'

const onBoardScreen = () => { const el = document.querySelector('section[aria-label="패 놀이터 · 놀이하기"]'); return !!(el && el.offsetParent) }

function Overlay() {
  const net = useSyncExternalStore(subscribe, getState)
  const [here, setHere] = useState(onBoardScreen())
  const [small, setSmall] = useState(false)
  useEffect(() => { const t = setInterval(() => setHere(onBoardScreen()), 800); return () => clearInterval(t) }, [])
  const inv = net.omokInvite || net.yutInvite || net.rummiInvite || net.yachtInvite
  useEffect(() => { if (inv) setSmall(false) }, [inv?.lid, inv?.from?.id])
  const has = inv || net.omok || net.yut || net.rummi || net.yacht
  if (!has || here) return null
  if (small) return (
    <button type="button" onClick={() => setSmall(false)} className="flat-btn !py-1 text-xs" style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 9000 }} data-board-overlay-mini>
      🎲 진행 중인 판 열기
    </button>
  )
  return (
    <div data-board-overlay style={{ position: 'fixed', right: 8, bottom: 8, zIndex: 9000, width: 'min(560px, calc(100vw - 16px))', maxHeight: 'calc(100vh - 16px)', overflow: 'auto' }}
      className="rounded-2xl border border-gold/30 bg-ink/95 p-3 shadow-2xl">
      <div className="flex items-center justify-between">
        <b className="font-serif text-sm text-gold">패 놀이터</b>
        <button type="button" onClick={() => setSmall(true)} className="flat-btn-ghost !py-0.5 text-xs">접기</button>
      </div>
      {(net.omokInvite || net.omok) && <OmokGame />}
      {(net.yutInvite || net.yut) && <YutGame />}
      {(net.rummiInvite || net.rummi) && <RummikubGame />}
      {(net.yachtInvite || net.yacht) && <YachtGame />}
    </div>
  )
}

if (typeof document !== 'undefined') {
  const start = () => {
    if (document.getElementById('bry-board-overlay')) return
    const el = document.createElement('div')
    el.id = 'bry-board-overlay'; el.className = 'play-scope'
    el.style.cssText = 'position:fixed;inset:auto 0 0 auto;width:0;height:0;overflow:visible;background:none;z-index:9000'
    document.body.append(el)
    createRoot(el).render(<Overlay />)
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start)
}
