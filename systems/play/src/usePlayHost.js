// 비령 play — 플레이어 상태와 처리 함수.
//
// 초록동색 C.01 의 Game.jsx 가 하던 일(플레이어 상태 보관 · 1초 틱 · 전투/개척/제작/수업/매점… 처리)을
// 서버 · 퀘스트 · 동아리 · 다인 전투 없이 옮겨 온 것이다. 규칙 계산은 전부 보관고의 game 모듈을 그대로 쓴다.
// 새 화면을 붙일 때는 여기 handlers 에서 필요한 처리 함수를 꺼내 쓰면 된다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPlayer } from '@vault/game/character.js'
import { ENH_STATS, canUseItem, isHuntItem, enhanceWeapon, exchangeGoblinTokens, specialEnhanceWeapon, removeWeaponSpecial, discardInventoryItem, giveWeapon, migrateWeapons, equipItem, equipOf, isStoreOpen, itemOf, unequipSlot, trinketFx, breakTrinket, ENH_MAX, SPECIAL_ENHANCEMENTS } from '@vault/game/items.js'
import { cancelCraft, recipeOf, startCraft, buyRecipe as buyRecipeAt } from '@vault/game/crafting.js'
import { cook } from '@vault/game/cooking.js'
import { markLineSeen } from '@vault/game/npcLines.js'
import { maxStack, canAddInventory, claimPending, limitNewGains } from '@vault/game/inventoryCapacity.js'
import { lostFindChance, LOST_FIND_ITEMS } from './lostFind.js'
import * as Beasts from './beasts.js'
import * as Fishing from './fishing.js' // V.01-57 낚시
import { legendOf } from './legends.js' // V.01-75
import * as Room from './roomRules.js' // V.01-76 기숙사 꾸미기
import { shareOf as roomShare } from './roomRules.js'
import { kst as kstOf } from './weather.js'
const ROOM_BUFF = 'dorm-room'
globalThis.__BRY_ITEM_NAME = (id) => itemOf(id)?.name ?? id
import { sfx as __sfx } from '@vault/game/sfx.js' // vD.06.1 [테마 관리]의 효과음 끄기가 실행 화면에도 닿게
globalThis.BiryeongSfx = __sfx
try { if (localStorage.getItem('biryeong-sfx') === 'off') __sfx.setMuted(true) } catch { /* 저장소 없음 */ } // vD.05 신수들의 터: 새끼 신수 기르기
import { protectBags, putInBag, takeFromBag, bagCount, bagRoom, bagContents, BAG_SLOTS, nameBag, bagName } from '@vault/game/bag.js'
import { STAT_KEYS, STAT_META, STAT_MAX, STAT_UPGRADE_COST_PER_POINT } from '@vault/game/constants.js'
import { LESSON_WAIT_MINUTES } from '@vault/game/courseInfo.js'
import { enemyById } from '@vault/game/battle.js'
import { SKINS, isSkinOpen } from '@vault/game/skins2048.js'
import { SKINS_RUNNER, isRunnerSkinOpen } from '@vault/game/skinsRunner.js'
import { bumpWeekly, bumpDaily, questEvent, markWeeklySet, ensureDaily } from '@vault/game/activityCounters.js'
import { ensureClubWeek, boardOf, claimClub } from './clubQuests.js'
import { clubState, leaveDone, waitText, CLUB_WAIT_MS } from './clubMembership.js'
import { npcEvent, placeView, activeList, acceptQuest, abandonQuest, finishQuest, goalText as npcGoalText } from './npcQuests.js'
import { buyGardenSeed, plantGardenSeed, harvestGardenPlot, gardenPlots, harvestReady, GARDEN_GROW_MS } from '@vault/game/garden.js'
import { HUNT_SITES } from '@vault/game/huntSites.js'
import { RESCUE_ID, isRescue, makeRescueSite } from './rescue.js' // V.01-71 물치항 구조 터
import { enterHuntSite, moveOnHunt, attemptHunt, leaveHuntSite, resolveHuntEncounter, useHuntItem } from '@vault/game/huntField.js'
import { touchesBattleState } from '@vault/game/battleItems.js'
import { openSomeonesBag, startWait as startExploreWait, claimWait as claimExploreWait, spendMp as spendExploreMp, goblinPlay, openRicePouches, ricePouchText, readShrineSign, sneakLocker } from '@vault/game/exploreActions.js'
import { deposit, withdraw } from '@vault/game/locker.js'
import { playHoljjak as playHoljjakGame } from '@vault/game/holjjak.js'
import { GOBLIN_GAMES } from '@vault/game/hike.js'
import { clubOf, CLUBS } from '@vault/game/clubs.js'
import { ITEMS } from '@vault/game/items.js'
import { COOK_RECIPES as COOKS_ALL } from '@vault/game/cooking.js'
import { PSYCHICS, BESTIARY_ENEMIES, PS_INFO } from '@vault/game/battle.js'
import { noteKill } from './steal.js'
import { NURSE_STOCK, NURSE_GUARD_MIN } from './ailments.js'
import { AIL, AILMENTS, addAilment, setAilmentSource, afterBattleAilment, huntAilment, effortAilment, cureAilments, shortenAilments, activeAilments, gotText, ailLabel, leftText, WEAK_INFO } from './ailments.js'
import { spiritWinsLeft } from './spiritCap.js'
import { SPIRIT_MAX } from '@vault/game/constants.js'
import { sellItem } from '@vault/game/sell.js'
import { MATERIAL_SOURCES } from '@vault/game/materialLevels.js' // V.01-73
import { benchCraft, knownCraft, markMade, PLACE_RECIPES } from '@vault/game/freeCraft.js'
import { ACHIEVEMENTS } from '@vault/game/achievements.js'
import {
  GYM_DAILY_REWARDS, applyBattleResult, cancelWaits, completeLesson, courseTitle, gymToday, lessonOf, pickFortuneStat,
  sanitizeRestored, clampSpirit, spendAttempt, startTraining, startWait, tickPlayer, startRest, startSleep, markNpc, syncCodex,
  REST_KINDS, acquirePsychic, effectiveStats, startSlowFight, cancelSlowFight, slowFightMinutes, WEAK_MS, cancelGather, cancelHunt,
} from '@vault/game/progress.js'
import { readSave, writeHost } from './store.js'
import { bridge } from './bridge.js'
import { makeStoryEnemy, dropOf, bossRecipes, STORY_FOES } from './storyBoss.js'
import { saveBossSlot as __saveBossSlot } from '@vault/game/bossSlots.js'
import { STORY_ITEMS, STORY_RECIPES } from '../../biryeong/reskin.data.js'
import { baseIdOf, enhTotal, specialEnhOf } from '@vault/game/items.js'
import { notePsyBattle, psyCheck, psyProgressOf } from './psyUnlock.js' // V.01 영능력 얻는 방법

const LOG_MAX = 80
const COOK_IDS = { has: (id) => COOKS_ALL.some((r) => r.id === id) }
/** 제작법 id → 만들어지는 아이템 id (공작소 · 조리실) */
const resultOf = (recipeId) => [...PLACE_RECIPES.workshop, ...PLACE_RECIPES.kitchen].find((r) => r.id === recipeId)?.result ?? null
/** 지금 단 칭호의 기능(메인 화면 app.js 가 알려 준다): { type, v, key? } 또는 null */
const perkOf = () => { try { return window.BiryeongPerk?.() ?? null } catch { return null } }
const perkV = (type) => { const p = perkOf(); return (p && p.type === type ? p.v : 0) + (globalThis.__BRY_ROOM_PERKS ?? []).reduce((n, x) => n + (x.type === type ? x.v : 0), 0) } // V.01-76 칭호 + 내 기숙사 도전과제
const roll = (pct) => pct > 0 && Math.random() * 100 < pct
const TITLE_BUFF = 'title-perk' // 칭호의 육조 보정은 버프 한 줄로 얹는다
const FAR = 4102444800000 // 2100년
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }
const stamp = () => new Date().toTimeString().slice(0, 8)
const josa = (word, pair) => {
  const c = String(word).slice(-1).charCodeAt(0) - 0xac00
  const b = c >= 0 && c <= 11171 ? c % 28 : 0
  return word + (b ? pair[0] : pair[1])
}

/** 메인 화면의 내 프로필 → 게임 캐릭터 */
function playerFromProfile(profile) {
  return syncCodex(createPlayer({ name: profile.name, age: Number.parseInt(profile.age, 10) || 17, grade: profileGrade(profile), avatar: null, stats: profile.stats, greeting: profile.intro ?? '' }))
}
// V.01 숯 99개로 스탯 올리기: 스탯 20까지 · 계정당 10번
const CHARCOAL99_CAP = 20, CHARCOAL99_MAX = 10
/** vD.02.3 학년은 프로필에서 고른 학년(1~3) — 나이와 상관없다(빠른년생 · 한 해 쉰 사람). 고른 적이 없으면 나이로 */
export function profileGrade(profile) {
  const g = Number(profile?.grade)
  if (g >= 1 && g <= 3) return g
  return Math.min(3, Math.max(1, (Number.parseInt(profile?.age, 10) || 17) - 16))
}

/** vC.05 튜토리얼 전에 기억해 둔 체력 · 의지력으로 되돌린다 */
function untutor(p) {
  const { tutorialSnap: snap, ...rest } = p
  if (!snap) return p
  return { ...rest, hp: Math.max(1, Math.min(rest.hpMax, Math.ceil(snap.hp ?? rest.hp))), mp: Math.max(0, Math.min(rest.mpMax, Math.floor(snap.mp ?? rest.mp))) }
}

/** vD.02 두 상태가 체력 · 영력의 소수점만 다른가(내림한 값은 같다) */
function onlyFraction(a, b) {
  if (Math.floor(a.hp) !== Math.floor(b.hp) || Math.floor(a.spirit) !== Math.floor(b.spirit)) return false
  const ka = Object.keys(a), kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  for (const k of ka) if (k !== 'hp' && k !== 'spirit' && a[k] !== b[k]) return false
  return true
}

/** V.01-73 매화 패를 바른 무구를 찬 동안 의지력 상한 150. 벗으면 원래 상한으로 돌아오고, 넘친 의지력은 깎인다. */
function syncPlum(p) {
  if (!p) return p
  const plum = p.weaponSpecial?.[equipOf(p).weapon] === 'plum'
  if (plum && !p.plumBase) return { ...p, plumBase: p.mpMax || 100, mpMax: Math.max(150, p.mpMax || 100) }
  if (plum && p.mpMax < 150) return { ...p, mpMax: 150 }
  if (!plum && p.plumBase) { const { plumBase, ...rest } = p; return { ...rest, mpMax: plumBase, mp: Math.min(plumBase, p.mp ?? 0) } }
  return p
}

/** V.01-73 「만들어 본 것」 — 기록이 생기기(v-B.18) 전에 만든 것을 되살린다: 제작으로만 얻는 물건이 도감에 있으면 만들어 본 것으로 친다(한 번만) */
function backfillMade(p) {
  if (!p || p.madeBackfill) return p
  const made = { ...(p.madeRecipes ?? {}) }, all = [...PLACE_RECIPES.workshop, ...PLACE_RECIPES.kitchen], ways = {}
  for (const r of all) ways[r.result] = (ways[r.result] || 0) + 1
  for (const r of all) if (!made[r.id] && p.codex?.items?.[r.result] && ways[r.result] === 1 && !MATERIAL_SOURCES[r.result]?.length) made[r.id] = 1
  return { ...p, madeRecipes: made, madeBackfill: 1 }
}

export function usePlayHost() {
  const first = useMemo(() => readSave(), [])
  const admin = useMemo(() => { try { return !!window.BiryeongAuth?.isAdmin?.() } catch { return false } }, [])
  const profile = first.profile ?? null
  const [player, setPlayerState] = useState(() => {
    if (!profile) return null
    const restored = first.game ? syncPlum(backfillMade(sanitizeRestored(first.game, first.game.createdAt, admin))) : playerFromProfile(profile)
    // 이름 · 한줄소개는 메인 화면의 프로필을 따른다.
    // vC.05 튜토리얼 도중에 창을 닫았으면, 다음에 들어올 때 튜토리얼 전의 체력 · 의지력으로 돌려놓는다.
    const back = restored?.tutorialSnap ? untutor(restored) : restored
    return { ...back, name: profile.name, greeting: profile.intro ?? '', grade: profileGrade(profile) } // vD.02.3 학년도 프로필을 따른다
  })
  const playerRef = useRef(player)
  // v1.3 본편 제작법 잠금: 보관고 제작 칸 · 제작법 목록(patches.mjs)이 이걸 본다. 관리자는 모두 열린다.
  globalThis.__BRY_OPEN = { has: (id) => !!admin || !!playerRef.current?.storyRecipes?.[id] }
  playerRef.current = player
  const countsRef = useRef({ ...(first.counts ?? {}) })
  const [logs, setLogs] = useState(() => (Array.isArray(first.playLog) ? first.playLog.slice(-LOG_MAX) : []))
  const logsRef = useRef(logs)
  logsRef.current = logs
  const [notice, setNotice] = useState(null) // 화면 위에 잠깐 뜨는 안내 { id, text }
  const [toasts, setToasts] = useState([]) // C.01 업적 달성 알림
  const [invOpen, setInvOpen] = useState(false)
  const [confirm, setConfirm] = useState(null) // { text, run }
  const [bsPick, setBsPick] = useState(null) // vD.02.1 응급 처치 상자: { id, options:[{key,label,desc}] }

  // ── 저장 ──
  const saveTimer = useRef(null)
  const persist = useCallback(() => {
    clearTimeout(saveTimer.current)
    saveTimer.current = null
    if (!playerRef.current) return
    // savedAt: 접속을 끊은 동안에도 영력 회복 · 수련 · 잠이 흐르도록, 마지막으로 적은 시각을 남긴다(다시 열면 그 사이를 한꺼번에 계산).
    writeHost({ game: { ...clampSpirit(playerRef.current), savedAt: Date.now() }, counts: countsRef.current, playLog: logsRef.current.slice(-LOG_MAX) })
    bridge.saved()
  }, [])
  const schedule = useCallback(() => { if (!saveTimer.current) saveTimer.current = setTimeout(persist, 250) }, [persist])
  useEffect(() => {
    const flush = () => persist()
    window.addEventListener('pagehide', flush)
    const beat = setInterval(flush, 20000)
    document.addEventListener('visibilitychange', flush)
    return () => { clearInterval(beat); window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); persist() }
  }, [persist])

  const bump = useCallback((key, n = 1) => { countsRef.current = { ...countsRef.current, [key]: (countsRef.current[key] || 0) + n }; schedule() }, [schedule])
  const peak = useCallback((key, v) => { if ((countsRef.current[key] || 0) < v) { countsRef.current = { ...countsRef.current, [key]: v }; schedule() } }, [schedule])
  /** 서로 다른 것의 수를 센다(counts.sets.<이름>.<키>). 업적의 { pset } 조건이 읽는다. */
  const collect = useCallback((setName, key) => {
    const sets = countsRef.current.sets ?? {}
    if (!key || sets[setName]?.[key]) return
    countsRef.current = { ...countsRef.current, sets: { ...sets, [setName]: { ...(sets[setName] ?? {}), [key]: true } } }
    schedule()
  }, [schedule])

  /** 모든 변경은 여기를 거친다(소지품 칸 수 · 가방 · 영력 상한을 마지막으로 지킨다). */
  const roomSeen = useRef(undefined) // V.01-76
  const regenAt = useRef(0) // vD.02 시간 기운(1분마다 회복)의 마지막 때
  // V.01 시간 기운은 기록(timedAt)에 남긴 때부터 센다 — 화면을 꺼 두었다 다시 켜도 그동안의 회복이 한꺼번에 들어온다
  const regenFrom = (p) => p?.timedAt ?? regenAt.current ?? 0
  const timedRegenDue = (p, now) => ['hpRegen', 'mpRegen'].some((k) => p.timed?.[k]?.until > regenFrom(p)) && now - regenFrom(p) >= 60000
  // V.01-74 육조 40~50 구간: 아이템으로 얻은 영력이 얼마나 남아 있는지(itemSpirit) 따로 센다. 영력을 쓰면 아이템으로 얻은 것부터 빠진다.
  const trackItemSpirit = (prev, p) => {
    const was = prev?.itemSpirit || 0, now = p?.itemSpirit || 0
    if (!p || (!was && !now)) return p
    const spent = Math.max(0, (prev?.spirit || 0) - (p.spirit || 0))
    const left = Math.max(0, Math.min(Math.floor(p.spirit || 0), now === was && !p.keepItemSpirit ? was - spent : now))
    if (left === now && !p.keepItemSpirit) return p
    const { keepItemSpirit, ...rest } = p
    return { ...rest, itemSpirit: left }
  }
  const commit = useCallback((next) => {
    const prev = playerRef.current
    const safe = trackItemSpirit(prev, syncPlum(syncCodex(clampSpirit(protectBags(prev, limitNewGains(prev, next)))))) // 한 번이라도 손에 넣은 아이템은 도감에 남는다
    playerRef.current = safe
    globalThis.__BRY_MPMAX = safe?.mpMax // vB.03: 빼앗은 영능력이 의지력을 되찾을 때 최대치를 넘지 않게(battle.js stolenTurn)
    setPlayerState(safe)
    peak('moneyPeak', Math.floor(safe.money || 0))
    peak('spiritPeak', Math.floor(safe.spirit || 0))
    { const v = STAT_KEYS.map((k) => Math.floor(safe.stats?.[k] || 0)); peak('statMax', Math.max(...v)); peak('statMin', Math.min(...v)); peak('statSum', v.reduce((a, b) => a + b, 0)) } // V.01-73 어떻게 올렸든(점복학 · 숯 · 수련) 지금 보정 없는 수치로 센다
    // V.01 「서로 다른 물건 N종을 한꺼번에 가진다」: 가방 속 물건도 센다
    { const kinds = new Set(Object.keys(safe.inventory ?? {}).filter((k) => safe.inventory[k] > 0)); for (const b of safe.bags ?? []) for (const [k, q] of Object.entries(b ?? {})) if (q > 0) kinds.add(k); peak('itemKinds', kinds.size) }
    schedule()
    return safe
  }, [schedule, peak])

  const addLog = useCallback((message) => {
    setLogs((prev) => [...prev, { id: Date.now() + Math.random(), time: stamp(), message }].slice(-LOG_MAX))
    schedule()
  }, [schedule])
  const addLogs = useCallback((messages) => { (messages ?? []).filter(Boolean).forEach(addLog) }, [addLog])
  const notify = useCallback((text) => { bridge.toast('알림', text) }, [])

  // ── 1초 틱: 영력 회복 · 수련/휴식/수면 · 수업 대기 · 제작 ──
  useEffect(() => {
    if (!playerRef.current) return undefined
    roomSeen.current = undefined
    let last = Math.max(Date.now() - 30 * 86400000, playerRef.current.savedAt ?? Date.now())
    let timer = null
    const tick = () => {
      let cur = playerRef.current
      const now = Date.now()
      const before = cur
      // 칭호 기능: 육조 보정(버프 한 줄) 맞추기
      const pk = perkOf()
      const want = pk?.type === 'stat' ? pk : null
      const has = (cur.buffs ?? []).find((b) => b.src === TITLE_BUFF)
      if ((want?.key ?? null) !== (has?.stat ?? null) || (want?.v ?? 0) !== (has?.amount ?? 0)) {
        const rest = (cur.buffs ?? []).filter((b) => b.src !== TITLE_BUFF)
        cur = { ...cur, buffs: want ? [...rest, { src: TITLE_BUFF, stat: want.key, amount: want.v, until: FAR }] : rest }
      }
      // V.01-76 내 기숙사 도전과제의 기능(방이 그 모양인 동안) — 육조는 버프 한 줄로, 나머지는 perkV 가 더한다
      if (roomSeen.current !== cur.room) { roomSeen.current = cur.room; globalThis.__BRY_ROOM_PERKS = Room.roomPerks(cur) }
      {
        const st = (globalThis.__BRY_ROOM_PERKS ?? []).filter((x) => x.type === 'stat'), had = (cur.buffs ?? []).filter((b) => b.src === ROOM_BUFF)
        const sig = (l, a, b) => l.map((x) => `${x[a]}${x[b]}`).sort().join()
        if (sig(st, 'key', 'v') !== sig(had, 'stat', 'amount')) cur = { ...cur, buffs: [...(cur.buffs ?? []).filter((b) => b.src !== ROOM_BUFF), ...st.map((x) => ({ src: ROOM_BUFF, stat: x.key, amount: x.v, until: FAR }))] }
        const pay = (globalThis.__BRY_ROOM_PERKS ?? []).find((x) => x.type === 'dailyMoney')
        if (pay && countsRef.current.roomPayDay !== today()) { countsRef.current = { ...countsRef.current, roomPayDay: today() }; cur = { ...cur, money: (cur.money || 0) + pay.v }; addLog(`방의 기능: 벽 틈에서 ${pay.v}냥이 나왔다.`) }
      }
      // 칭호 기능: 하루 첫 접속 용돈
      if (pk?.type === 'dailyMoney' && countsRef.current.perkDay !== today()) {
        countsRef.current = { ...countsRef.current, perkDay: today() }
        cur = { ...cur, money: (cur.money || 0) + pk.v }
        addLog(`칭호의 기능: 오늘의 첫 접속으로 ${pk.v}냥을 받았다.`)
      }
      const r = tickPlayer(cur, now, Math.max(0, (now - last) / 1000))
      // vD.02 끊김 줄이기: 자연 회복으로 체력 · 영력의 소수점만 바뀐 초에는 화면 전체를 다시 그리지 않는다(시간은 쌓아 두었다가 눈에 보이게 바뀔 때 한 번에)
      if (cur === before && !r.logs.length && !r.unlocked?.length && r.player !== cur && onlyFraction(cur, r.player) && !timedRegenDue(cur, now)) return
      last = now
      let np = r.player
      if (cur.resting && !np.resting) { const u = psyCheck(np, PSYCHICS); if (u.got.length) { np = u.player; u.logs.forEach(addLog) } } // V.01 형상 기억: 양호실 10회
      { // vD.02 음식의 시간 기운: 1분마다 체력 · 의지력이 조금씩(전투 중에는 쉰다)
        const from = regenFrom(np) || now
        const live = (k) => { const t = np.timed?.[k]; return t && t.until > from ? t : null }
        const ht = live('hpRegen'), mt = live('mpRegen')
        if ((ht || mt) && !battleRef.current && now - from >= 60000) {
          // 지난 때부터 지금까지(기운이 끝난 때까지만) 몇 분이 흘렀는지 — 화면이 꺼져 있던 동안도 센다
          const mins = (t) => (t ? Math.max(0, Math.floor((Math.min(now, t.until) - from) / 60000)) : 0)
          const hg = ht ? (Number(ht.v) || 0) * mins(ht) : 0, mg = mt ? (Number(mt.v) || 0) * mins(mt) : 0
          const step = Math.floor((now - from) / 60000) * 60000
          regenAt.current = from + step
          const hp = hg ? Math.min(np.hpMax, (np.hp || 0) + hg) : np.hp, mp = mg ? Math.min(np.mpMax, (np.mp || 0) + mg) : np.mp
          np = { ...np, hp, mp, timedAt: from + step }
          if (step >= 10 * 60000 && (hg || mg)) addLog(`화면을 꺼 둔 동안에도 음식의 기운이 돌았다.${hg ? ` 체력 +${Math.round(hp - (cur.hp || 0))}` : ''}${mg ? ` 의지력 +${Math.round(mp - (cur.mp || 0))}` : ''}`)
        } else if (!ht && !mt && np.timedAt) { const { timedAt: _t, ...rest } = np; np = rest }
      }
      if (cur.slowFight && !np.slowFight) { const sid = cur.slowFight.enemyId; np = npcEvent(npcEvent(bumpDaily(bumpWeekly(sid ? questEvent(np, { type: 'kill', id: sid }) : np, 'wins', 1, now), 'wins', 1, now), 'win'), 'kill', sid) } // vC.06 느린 싸움도 승리로 센다
      if (np !== cur) {
        const gain = (np.spirit || 0) - (cur.spirit || 0)
        if (cur.training && !np.training && gain > 0) { const ea = effortAilment(np); if (ea.got.length) { np = ea.player; gotText(ea.got, np).forEach(addLog) } } // vC.06 수련을 마치면 가끔 근육통
        const giLv = cur.room?.items?.length && ((cur.training && !np.training) || (cur.sleeping && !np.sleeping) || (cur.resting && !np.resting)) ? Room.giOf(Room.roomOf(cur)).level : 0 // V.01-76 오방 기운
        if (giLv >= 1 && cur.resting && !np.resting) { const dh = (np.hp || 0) - (cur.hp || 0), dm = (np.mp || 0) - (cur.mp || 0), a = Math.ceil(Math.max(0, dh) * 0.05), b = Math.ceil(Math.max(0, dm) * 0.05); np = { ...np, hp: Math.min(np.hpMax, np.hp + a), mp: Math.min(np.mpMax, np.mp + b) } }
        if (giLv >= 4 && cur.training && !np.training && np.weakUntil > now) np = { ...np, weakUntil: Math.max(np.curseUntil > now ? np.curseUntil : 0, np.weakUntil - cur.training.minutes * 6000) }
        if (giLv >= 5 && (cur.training || cur.sleeping) && np.room?.wakeDay !== today()) { np = { ...np, mp: Math.min(np.mpMax, np.mp + 20), room: { ...np.room, wakeDay: today() } }; addLog('오방 조화: 방의 기운이 고르게 돌아 의지력 +20.') }
        if (cur.training && !np.training && gain > 0) { const pct = perkV('trainSpirit') + (giLv >= 2 ? 5 : 0); if (pct) { const more = Math.ceil(gain * pct / 100); np = { ...np, spirit: np.spirit + more }; addLog(`칭호의 기능: 수련으로 영력을 ${more} 더 얻었다.`) } }
        else if (cur.sleeping && !np.sleeping) { const v = perkV('wakeSpirit'); if (v) { np = { ...np, spirit: (np.spirit || 0) + v }; addLog(`칭호의 기능: 개운하게 일어나 영력 +${v}.`) } }
        else if (gain > 0 && !cur.training) { const pct = perkV('regen'); if (pct) np = { ...np, spirit: np.spirit + gain * pct / 100 } }
      }
      if (np !== before) { const safe = clampSpirit(limitNewGains(before, np)); playerRef.current = safe; setPlayerState(safe); schedule() }
      r.logs.forEach(addLog)
      if (r.unlocked?.length) setToasts((t) => [...t, ...r.unlocked.map((id) => ({ key: id + now, ach: ACHIEVEMENTS.find((a) => a.id === id) }))])
    }
    const loop = () => { tick(); timer = setTimeout(loop, 1000) }
    loop()
    return () => clearTimeout(timer)
  }, [addLog, schedule])

  // 종류 단위로 들어온 무구는 한 벌씩으로 정리한다(C.01 과 같다).
  useEffect(() => {
    const cur = playerRef.current
    if (!cur) return
    const fixed = migrateWeapons(cur)
    if (fixed !== cur) commit(fixed)
  }, [player?.inventory, commit])

  const hasPsyCheckPlayer = !!player
  // V.01-28 이미 얻는 방법을 채워 둔 영능력이 있으면 접속할 때 바로 준다
  useEffect(() => {
    if (!hasPsyCheckPlayer) return
    const cur = playerRef.current
    if (!cur) return
    const u = psyCheck(cur, PSYCHICS)
    if (u.got.length) { commit(u.player); u.logs.forEach(addLog) }
  }, [hasPsyCheckPlayer]) // eslint-disable-line react-hooks/exhaustive-deps

  // V.01-26 업적 「나는야 모범생」: 끝난 주에 어느 수업이건 주간 랭킹 3위 안에 들었으면 서버가 알려 준다 → weeklyTop1At 을 찍으면 다음 틱에 업적이 뜬다
  const hasPlayer = !!player
  useEffect(() => {
    if (!hasPlayer) return
    let stop = false
    const check = async () => {
      const A = globalThis.BiryeongAuth, cur = playerRef.current
      if (stop || !cur || cur.weeklyTop1At || !A?.call || !A?.token?.()) return
      try {
        const r = await A.call('bry_rank_top3_mine', { p_token: A.token() })
        if (!stop && r?.at && playerRef.current && !playerRef.current.weeklyTop1At) commit({ ...playerRef.current, weeklyTop1At: Date.now() })
      } catch { /* 다음에 다시 */ }
    }
    const first = setTimeout(check, 4000), every = setInterval(check, 30 * 60000)
    return () => { stop = true; clearTimeout(first); clearInterval(every) }
  }, [hasPlayer, commit])

  // ── 진행 중인 대기 활동 끊기 ──
  const interruptAll = useCallback((why) => {
    let p = playerRef.current
    const ended = []
    if (p.training) { p = { ...p, training: null }; ended.push('수련') }
    if (p.resting) { p = { ...p, resting: null }; ended.push('휴식') }
    if (p.sleeping) { p = { ...p, sleeping: null }; ended.push('잠') }
    const w = cancelWaits(p); if (w.ids.length) { p = w.player; w.ids.forEach((id) => ended.push(`${courseTitle(id)} 수업 대기`)) }
    if (p.crafting) { p = cancelCraft(p); ended.push('제작') }
    if (p.slowFight) { p = cancelSlowFight(p); ended.push('느린 싸움') }
    if (p.gathering) { p = cancelGather(p); ended.push('채집') }
    if (p.hunting) { p = cancelHunt(p); ended.push('수렵') }
    if (!ended.length) return
    commit(p)
    addLog(`${why} ${ended.join(' · ')}을(를) 멈췄다. (보상 없음)`)
  }, [commit, addLog])
  const busyLabel = (p) => (p.training ? '수련' : p.sleeping ? '잠' : p.resting ? '휴식' : Object.values(p.lessons ?? {}).some((l) => l.waitUntil) ? '수업 대기' : p.crafting ? '제작' : p.slowFight ? '느린 싸움' : null)
  // V.01 대기 중 경고에 남은 시간: 하고 있는 대기 가운데 가장 늦게 끝나는 것
  const busyLeftText = (p, now = Date.now()) => {
    const ends = []
    for (const k of ['training', 'sleeping', 'resting', 'crafting', 'slowFight', 'gathering', 'hunting']) {
      const a = p?.[k]; if (!a) continue
      const end = Number(a.until ?? a.endsAt ?? (a.startedAt != null && a.minutes != null ? a.startedAt + a.minutes * 60000 : NaN))
      if (Number.isFinite(end)) ends.push(end)
    }
    for (const l of Object.values(p?.lessons ?? {})) if (l?.waitUntil) ends.push(Number(l.waitUntil))
    const ms = Math.max(0, ...ends.filter(Number.isFinite)) - now
    if (!(ms > 0)) return ''
    const m = Math.ceil(ms / 60000), hh = Math.floor(m / 60), mm = m % 60
    return hh ? `${hh}시간${mm ? ` ${mm}분` : ''}` : `${mm}분`
  }
  /** 대기 활동 중이면 먼저 물어본다. */
  const guard = useCallback((run) => {
    const b = busyLabel(playerRef.current)
    if (b) { const left = busyLeftText(playerRef.current); setConfirm({ text: `지금 ${b} 중이다.${left ? ` (끝나기까지 ${left} 남음)` : ''} 그만두고 진행할까? (보상은 받지 못한다)`, run: () => { interruptAll('새 동작을 시작해'); run() } }) }
    else run()
  }, [interruptAll])

  const battleRef = useRef(false)
  const afflictRef = useRef({ itemSeal: false, healBlock: false, downed: false })
  const [reviveOn, setReviveOn] = useState(false)
  const reviveRef = useRef(false); reviveRef.current = reviveOn
  const [boostOn, setBoostOn] = useState(false)
  const boostRef = useRef(false); boostRef.current = boostOn
  const [battleUsedItems, setBattleUsedItems] = useState([])
  const usedRef = useRef([]); usedRef.current = battleUsedItems
  const [soloItemFx, setSoloItemFx] = useState(null)
  const battleVitalsRef = useRef(null)
  const battleDownedRef = useRef(false)
  const battleScannedRef = useRef(false)
  const [battleActive, setBattleActive] = useState(false)

  const effStats = useMemo(() => (player ? effectiveStats(player) : null), [player])

  // ───── 수련 · 수면 · 휴식 ─────
  const beginTraining = (minutes) => guard(() => { bump('trainings'); const n = commit(startTraining(playerRef.current, minutes)); addLog(`기숙사에서 ${minutes}분 수련을 시작했다. (끝까지 마치면 영력 +${n.training.reward})`) })
  const endTraining = () => { if (!playerRef.current.training) return; commit({ ...playerRef.current, training: null }); addLog('스스로 멈춰 수련을 포기했다. (보상 없음)') }
  const beginSleep = () => guard(() => { bump('sleeps'); { const n = startSleep(playerRef.current); commit(Room.giOf(Room.roomOf(n)).level >= 3 ? { ...n, sleeping: { ...n.sleeping, minutes: n.sleeping.minutes - 10 } } : n) } addLog('기숙사에서 잠들었다. (5시간 · 일어나면 체력과 의지력이 가득 찬다)') })
  const endSleep = () => { if (!playerRef.current.sleeping) return; commit({ ...playerRef.current, sleeping: null }); addLog('스스로 일어났다. (회복 없음)') }
  const beginRest = (kind, minutes) => guard(() => { commit(startRest(playerRef.current, kind, minutes)); addLog(`양호실에서 ${minutes}분 동안 ${REST_KINDS[kind].label}를 시작했다.`) })
  const endRest = () => { if (!playerRef.current.resting) return; commit({ ...playerRef.current, resting: null }); addLog('스스로 멈춰 휴식을 그만뒀다. (회복 없음)') }

  const STAT_SOFT = 40, ITEM_SPIRIT_MSG = '영력을 주는 아이템은 해당 레벨 구간에 사용할 수 없습니다.'
  const upgradeStat = (key) => {
    const cur = playerRef.current
    const now = cur.stats[key]
    const cost = now * STAT_UPGRADE_COST_PER_POINT
    if ((!admin && now >= STAT_MAX) || cur.spirit < cost) return
    // V.01-74 40부터 50까지는 아이템으로 얻은 영력을 쓸 수 없다. 40이 안 된 육조가 있으면 거기에 먼저 쓰고, 모두 40을 넘겼으면 아이템으로 얻은 몫만 빼고 센다.
    const high = !admin && now >= STAT_SOFT, held = cur.itemSpirit || 0
    if (high && held > 0 && STAT_KEYS.some((k) => (cur.stats?.[k] ?? 0) < STAT_SOFT)) { notify(ITEM_SPIRIT_MSG); addLog(`${ITEM_SPIRIT_MSG} (아이템으로 얻은 영력 ${held}이(가) 남아 있다. 40이 안 된 다른 육조를 먼저 올리자.)`); return ITEM_SPIRIT_MSG }
    if (high && cur.spirit - held < cost) { notify(ITEM_SPIRIT_MSG); return ITEM_SPIRIT_MSG }
    const done = commit({ ...cur, spirit: cur.spirit - cost, stats: { ...cur.stats, [key]: now + 1 }, ...(high && held > 0 ? { keepItemSpirit: true } : {}) })
    const back = Math.floor(cost * perkV('statRefund') / 100)
    if (back > 0) { commit({ ...playerRef.current, spirit: playerRef.current.spirit + back }); addLog(`칭호의 기능: 단련에 쓴 영력 ${back}이(가) 되돌아왔다.`) }
    bump('statUps'); peak('statMax', now + 1); peak('statSum', STAT_KEYS.reduce((a, k) => a + Math.floor(done.stats[k] || 0), 0)); peak('statMin', Math.min(...STAT_KEYS.map((k) => Math.floor(done.stats[k] || 0))))
    addLog(`${STAT_META[key].label}이(가) ${now} → ${now + 1}로 올랐다. (영력 -${cost})`)
  }

  // ───── 수업 ─────
  const lessonActions = useMemo(() => ({
    spendAttempt: (id) => { const next = spendAttempt(playerRef.current, id); if (!next) return false; commit(next); return true },
    complete: (id) => { const r = completeLesson(playerRef.current, id); bridge.quest('lesson', id); if (!r.logs.length) return; const ls = perkV('lessonSpirit'); commit(npcEvent(ls ? { ...r.player, spirit: (r.player.spirit || 0) + ls } : r.player, 'lesson')); /* vC.06: completeLesson 이 이미 일 · 주간 수업 수를 센다(예전엔 두 번 셌다) */ if (ls) addLog(`칭호의 기능: 수업 보상으로 영력 +${ls}.`); r.logs.forEach(addLog); bump('lessons'); collect('courses', id) },
    wait: (id) => { const next = startWait(playerRef.current, id); if (!next) return; commit(next); addLog(`${courseTitle(id)}: 수업을 기다리기 시작했다. (${LESSON_WAIT_MINUTES}분)`) },
    pickStat: (key) => { const next = pickFortuneStat(playerRef.current, key); if (!next) return; commit(next); addLog(`점복학 보너스: ${STAT_META[key].label}이(가) 1 올랐다.`) },
  }), [commit, addLog, bump])
  const setSkin2048 = (id) => { const k = SKINS.find((x) => x.id === id); if (k && isSkinOpen(k, playerRef.current, admin)) commit({ ...playerRef.current, skin2048: id }) }
  const setSkinRunner = (id) => { const k = SKINS_RUNNER.find((x) => x.id === id); if (k && isRunnerSkinOpen(k, playerRef.current, admin)) commit({ ...playerRef.current, skinRunner: id }) }

  // ───── 매점 ─────
  const buyItem = (id, qty = 1) => {
    const item = itemOf(id); const cur = playerRef.current; const n = Math.max(1, Math.min(99, Math.floor(qty)))
    if (!item || item.price == null || (!admin && cur.money < item.price * n) || !isStoreOpen()) return
    if (!canAddInventory(cur.inventory, { [id]: n })) { addLog('소지품이 가득 찼다. 정리한 뒤 다시 사 줘.'); return }
    bump('buys', n)
    const off = admin ? item.price * n : Math.floor(item.price * n * perkV('discount') / 100)
    commit(bumpWeekly({ ...cur, money: cur.money - item.price * n + off, inventory: { ...cur.inventory, [id]: (cur.inventory?.[id] || 0) + n } }, 'shopBuy'))
    bridge.quest('buy', id) // vD.03.2 적응 퀘스트(매점에서 사 보기)
    addLog(`매점에서 ${item.name} ${n}개를 샀다. (-${item.price * n - off}냥${admin ? ' · 관리자' : off ? ` · 칭호의 기능으로 ${off}냥 덜 냈다` : ''})`)
  }
  /** vD.02.1 응급 처치 상자로 풀 수 있는 것: 전투 중 상태(battle 이 알려 준 칸) + 몸의 이상 */
  const bsOptions = (p, battleBs = []) => {
    const now = Date.now()
    const out = (battleBs || []).map((k) => ({ key: k, label: `[${k === 'curse' ? '저주' : k === 'bound' ? '속박' : PS_INFO[k]?.label ?? k}]`, desc: k === 'curse' ? '매 턴 막을 수 없는 피해' : k === 'bound' ? '움직임이 묶였다' : PS_INFO[k]?.desc ?? '' }))
    for (const a of activeAilments(p, now)) out.push({ key: a.id, ail: true, label: `[${a.def.name}]${a.stack > 1 ? ` ${a.stack}겹` : ''}`, desc: `몸의 이상 · ${a.def.effect ?? ''}` })
    return out
  }
  /** vD.02.1 다인 전투에서 고른 몸의 이상을 푼다(StoryParty 가 부른다) */
  const cureAilOne = (key) => { const keys = [].concat(key); const c = playerRef.current; const r = cureAilments(c, keys); if (r.cured?.length) { commit(r.player); addLog(`응급 처치: ${r.cured.map(ailLabel).join(' · ')} 나았다.`) } }
  /** vD.02 시간 기운 이름 */
  const TIMED_LABEL = { hpRegen: (v) => `1분마다 체력 +${v}`, mpRegen: (v) => `1분마다 의지력 +${v}`, huntOdds: (v) => `개척 성공률 +${v}%`, huntBonus: (v) => `개척 추가 보상 확률 +${v}%`, winMoney: (v) => `전투 승리 냥 +${v}%` }
  /** vD.02 양호실 물품 사기(매점 영업시간과 상관없다) */
  const nurseBuy = (id, qty = 1) => {
    const st = NURSE_STOCK.find((x) => x.id === id), item = itemOf(id), cur = playerRef.current
    const n = Math.max(1, Math.min(99, Math.floor(Number(qty) || 1)))
    if (!st || !item) return { error: '양호실에서 팔지 않는 물건이다.' }
    if (!admin && (cur.money || 0) < st.price * n) { addLog('냥이 모자라다.'); return { error: '냥이 모자라다.' } }
    if (!canAddInventory(cur.inventory, { [id]: n })) { addLog('소지품이 가득 찼다. 정리한 뒤 다시 사 줘.'); return { error: '소지품이 가득 찼다.' } }
    const off = admin ? st.price * n : Math.floor(st.price * n * perkV('discount') / 100)
    commit(bumpWeekly({ ...cur, money: (cur.money || 0) - st.price * n + off, inventory: { ...cur.inventory, [id]: (cur.inventory?.[id] || 0) + n } }, 'shopBuy'))
    addLog(`양호실에서 ${item.name} ${n}개를 샀다. (-${st.price * n - off}냥${off ? (admin ? ' · 관리자' : ` · 칭호의 기능으로 ${off}냥 덜 냈다`) : ''})`)
    return { ok: true }
  }
  const buyRecipe = (recipeId) => {
    if (!isStoreOpen()) return
    const r = buyRecipeAt(playerRef.current, recipeId, admin)
    if (r.error) { addLog(r.error); return }
    commit(bumpWeekly(r.player, 'shopBuy'))
    addLog(`매점에서 [${itemOf(r.recipe.result)?.name ?? r.recipe.result}] 제작법을 익혔다. (-${r.recipe.price}냥)`)
  }
  const sellToStore = (itemId, qty) => { const r = sellItem(playerRef.current, itemId, qty); if (r.error) return r; bump('sells', r.qty); const more = Math.ceil(r.gained * perkV('sell') / 100); commit(more ? { ...r.player, money: (r.player.money || 0) + more } : r.player); addLog(`매점에 ${r.item.name} ${r.qty}개를 팔았다. (+${r.gained + more}냥${more ? ` · 칭호의 기능 +${more}냥` : ''})`); return r }

  // ───── 제작 · 조리 ─────
  /** 제작 뒤처리: 3단계 공정의 수율(한 번에 여러 개) · 칭호 기능(덤 하나) */
  const makeBonus = { n: 0 } // V.01-25 방금 만든 것에 덤으로 붙은 바탕 재료 수
  const afterMake = (p, place, recipeId, qty = 1) => {
    makeBonus.n = 0
    const r = (PLACE_RECIPES[place] ?? []).find((x) => x.id === recipeId)
    if (!r) return p
    let extra = r.yield > 1 ? (r.yield - 1) * qty : 0
    if (extra) addLog(`공정 수율: ${itemOf(r.result)?.name} ${extra}개가 더 나왔다.`)
    // V.01-25 조리실 요리는 전부, 공작소는 바탕 재료(한지 · 오색실처럼 완성품이 아닌 '재료')만 한 번 만들 때 1d3개가 나온다
    const tags = itemOf(r.result)?.tags ?? []
    if (place === 'kitchen' || (tags.includes('재료') && !tags.includes('완성품'))) { // 요리는 무엇이든, 공작소는 바탕 재료만
      let b = 0
      for (let i = 0; i < Math.max(1, qty); i++) b += Math.floor(Math.random() * 3)
      if (b) { extra += b; makeBonus.n = b; addLog(`${place === 'kitchen' ? '조리(1d3)' : '바탕 재료(1d3)'}: ${itemOf(r.result)?.name} ${b}개가 더 나왔다.`) }
    }
    if (roll(perkV(place === 'kitchen' ? 'cookBonus' : 'craftBonus'))) { extra += 1; addLog(`칭호의 기능: ${itemOf(r.result)?.name} 하나가 덤으로 나왔다.`) }
    if (r.tier >= 3) bump('crafts3', qty) // V.01-63 4단계(영물 공정)도 상급 제작으로 센다
    if (r.result.startsWith('nw-')) collect('newItems', r.result) // v1.5 새 아이템 — 업적 「새 장부」 · 「장부를 다 채웠다」
    return extra ? { ...p, inventory: { ...p.inventory, [r.result]: (p.inventory?.[r.result] || 0) + extra } } : p
  }
  const madeOne = (p, recipeId, qty = 1) => { bridge.quest(COOK_IDS.has(recipeId) ? 'cook' : 'craft', recipeId); bridge.quest('make', { id: resultOf(recipeId), qty }); bump('crafts'); collect('recipes', recipeId); return npcEvent(markMade(bumpDaily(bumpWeekly(p, 'craft'), 'craft'), recipeId), 'make', resultOf(recipeId), qty) } // vC.06 인물의 부탁(만들기)
  const craftItem = (recipeId, qty = 1) => {
    if (battleRef.current) return { error: '전투 중이다.' }
    const cur = playerRef.current
    if (cur.crafting) return { error: '이미 제작 중이다.' }
    const r = startCraft(cur, recipeId, qty, admin)
    if (r.error) return r
    const done = commit(madeOne(afterMake(r.player, 'workshop', recipeId, r.qty), recipeId, r.qty))
    addLog(`공작소에서 ${r.item?.name ?? itemOf(recipeOf(recipeId)?.result)?.name ?? ''} ${r.qty}개를 제작했다.`)
    return { ...r, qty: r.qty + makeBonus.n, player: done }
  }
  const endCraft = () => { if (!playerRef.current.crafting) return; commit(cancelCraft(playerRef.current)); addLog('스스로 멈춰 제작을 멈췄다. (재료도 완성품도 돌아오지 않는다)') }
  const cookItem = (recipeId) => {
    if (battleRef.current) return { error: '전투 중이다.' }
    const r = cook(playerRef.current, recipeId, admin)
    if (r.error) return r
    bump('cooks')
    const done = commit(madeOne(afterMake(r.player, 'kitchen', recipeId, 1), recipeId))
    addLog(`조리실에서 ${josa(r.item.name, ['을', '를'])} 만들었다.`)
    return { ...r, qty: 1 + makeBonus.n, player: done }
  }
  const benchCraftAct = (place, slots) => {
    if (battleRef.current) return { error: '전투 중이다.' }
    const cur = playerRef.current
    if (place === 'workshop' && cur.crafting) return { error: '이미 제작 중이다.' }
    const r = benchCraft(cur, slots, place, admin)
    if (r.error) return r
    if (!r.failed && place === 'kitchen') bump('cooks')
    if (r.failed) bump('craftFails')
    const done = commit(r.failed ? r.player : madeOne(afterMake(r.player, place, r.recipe?.id, r.qty), r.recipe?.id, r.qty))
    const where = place === 'kitchen' ? '조리실' : '공작소'
    addLog(r.failed ? `${where}에서 제작법에 없는 조합을 시도했다. 재료가 엉망이 되어 ${josa(r.item.name, ['이', '가'])} 남았다.` : `${where}에서 ${r.qty > 1 ? `${r.item.name} ${r.qty}개를` : josa(r.item.name, ['을', '를'])} 만들었다.`)
    return { ...r, qty: r.failed ? r.qty : (r.qty || 1) + makeBonus.n, player: done }
  }
  const knownCraftAct = (place, recipeId, qty) => {
    if (battleRef.current) return { error: '전투 중이다.' }
    const cur = playerRef.current
    if (place === 'workshop' && cur.crafting) return { error: '이미 제작 중이다.' }
    const r = knownCraft(cur, place, recipeId, qty, admin)
    if (r.error) return r
    bridge.quest(place === 'kitchen' ? 'cook' : 'craft', recipeId); bridge.quest('make', { id: resultOf(recipeId), qty: r.qty }); bump('crafts'); collect('recipes', recipeId); if (place === 'kitchen') bump('cooks')
    const done = commit(npcEvent(bumpDaily(bumpWeekly(afterMake(r.player, place, recipeId, r.qty), 'craft'), 'craft'), 'make', resultOf(recipeId), r.qty))
    addLog(`${place === 'kitchen' ? '조리실' : '공작소'}에서 ${r.item.name} ${r.qty}개를 만들었다.`)
    return { ...r, qty: (r.qty || 1) + makeBonus.n, player: done }
  }

  // ───── 무구 ─────
  const enhance = (weaponId, stat) => { if (battleRef.current) return { error: '전투 중이다.' }; const r = enhanceWeapon(playerRef.current, weaponId, stat, admin); if (r.error) return r; bump('enhances'); bridge.quest('enhance', baseIdOf(weaponId)); const done = commit(bumpWeekly(r.player, 'enhance')); addLog(`${itemOf(weaponId).name}을(를) 강화했다. (${STAT_META[stat].label} +${r.to})`); return { ...r, player: done } }
  const specialEnhance = (weaponId, specialId) => { if (battleRef.current) return { error: '전투 중이다.' }; const r = specialEnhanceWeapon(playerRef.current, weaponId, specialId, admin); if (r.error) return r; commit(r.player); bridge.quest('enhance', baseIdOf(weaponId)); addLog(`${r.special.title}${itemOf(weaponId).name}에 특수 강화가 붙었다.`); return r }
  const tokenExchange = (baseId) => { if (battleRef.current) return { error: '전투 중이다.' }; const r = exchangeGoblinTokens(playerRef.current, baseId, admin); if (r.error) return r; commit(r.player); addLog(`도깨비 증표를 ${r.weapon.name}(으)로 바꿨다.`); return r }
  const removeSpecial = (weaponId) => { if (battleRef.current) return { error: '전투 중이다.' }; const r = removeWeaponSpecial(playerRef.current, weaponId, admin); if (r.error) return r; commit(r.player); addLog(`${itemOf(weaponId)?.name}의 특수 강화를 해제했다.`); return r }

  /** 칭호 기능(덤): 방금 늘어난 물건 가운데 하나를 확률로 하나 더 얻는다. */
  const bonusGain = (prev, next, pct, what) => {
    if (!roll(pct)) return next
    const id = Object.keys(next.inventory ?? {}).find((k) => (next.inventory[k] || 0) > (prev.inventory?.[k] || 0))
    if (!id) return next
    addLog(`칭호의 기능: ${what}에서 ${itemOf(id)?.name ?? id} 하나를 더 얻었다.`)
    return { ...next, inventory: { ...next.inventory, [id]: next.inventory[id] + 1 } }
  }

  // ───── 텃밭 ─────
  const gardenAction = (action) => {
    const cur = playerRef.current
    if (action.type === 'compost') { // V.01-47 텃밭에서 바로 거름 주기 · V.01-49 결과를 텃밭 화면에 보여 준다
      const id = action.id || 'nw-garden-compost', it = itemOf(id)
      if (!((cur.inventory?.[id] || 0) > 0)) return { error: `${it?.name ?? '거름'}이(가) 없다.` }
      const n = gardenPlots(cur).filter((pl) => pl && !harvestReady(pl, Date.now())).length
      if (!n) return { error: '지금 자라고 있는 작물이 없다. 씨앗을 심은 뒤에 뿌린다.' }
      useItem(id)
      return { message: it?.effect?.gardenTo ? `${it.name}을(를) 뿌렸다. 자라는 밭 ${n}곳이 심은 지 ${it.effect.gardenTo}분 만에 여문다.` : `${it?.name ?? '거름'}을(를) 뿌렸다. 자라는 밭 ${n}곳이 ${it?.effect?.gardenSpeed ?? 30}분 빨리 여문다.` }
    }
    if (action.type === 'harvestAll') { // V.01-33 한 번에 수확: 다 여문 밭을 모두(소지품이 차면 거기까지)
      let p = cur, n = 0, err = null
      const logs = []
      for (let slot = 0; slot < gardenPlots(cur).length; slot++) {
        const pl = gardenPlots(p)[slot]
        if (!pl || !harvestReady(pl, Date.now())) continue
        const r = harvestGardenPlot(p, slot, Date.now())
        if (r.error) { err = r.error; break }
        p = bonusGain(p, r.player, perkV('harvestBonus'), '수확'); n++
        if (r.log) logs.push(r.log)
      }
      if (!n) { const e = err || '다 여문 밭이 없다.'; addLog(e); return { error: e } }
      for (let i = 0; i < n; i++) bump('harvests')
      commit(syncCodex(p))
      logs.forEach(addLog)
      const msg = `다 여문 밭 ${n}곳을 한 번에 수확했다.${err ? ` (${err})` : ''}`
      addLog(msg); return { message: msg }
    }
    if (action.type === 'plantAll') { // V.01-32 한 번에 심기: 고른 씨앗을 빈 밭마다(가진 만큼)
      let p = cur, n = 0, err = null
      for (let slot = 0; slot < gardenPlots(cur).length; slot++) {
        if (gardenPlots(p)[slot]) continue
        const r = plantGardenSeed(p, slot, action.seedId, Date.now())
        if (r.error) { err = err || r.error; if ((p.inventory?.[action.seedId] ?? 0) < 1) break; continue }
        p = r.player; n++
      }
      if (!n) { const e = err || '빈 밭이 없다.'; addLog(e); return { error: e } }
      commit(syncCodex(p))
      const msg = `빈 밭 ${n}곳에 ${itemOf(action.seedId)?.name ?? '씨앗'}을(를) 한 번에 심었다. (수확까지 1시간)`
      addLog(msg); return { message: msg }
    }
    const r = action.type === 'buy' ? buyGardenSeed(cur, action.seedId, Math.max(1, Math.min(99, Math.floor(Number(action.n) || 1)))) // vD.02 여러 개
      : action.type === 'plant' ? plantGardenSeed(cur, action.slot, action.seedId, Date.now())
        : action.type === 'harvest' ? harvestGardenPlot(cur, action.slot, Date.now())
          : { error: '알 수 없는 텃밭 행동입니다.' }
    if (r.error) { addLog(r.error); return { error: r.error } }
    if (action.type === 'harvest') bump('harvests')
    commit(syncCodex(action.type === 'harvest' ? bonusGain(cur, r.player, perkV('harvestBonus'), '수확') : r.player))
    if (r.log) addLog(r.log)
    return { message: r.log }
  }

  // ───── 개척 ─────
  const huntActionRef = useRef(null)
  // V.01-71 해풍괴: 이야기 상대 표(tier 4)의 요괴에서 몸을 빌린다(쓰러뜨린 기록은 따로)
  const haepung = () => { const f = globalThis.BIRYEONG_QUESTS?.foes?.haepung; const base = BESTIARY_ENEMIES.filter((e) => e.tier === (f?.tier ?? 4) && !e.boss && (e.partySize ?? 1) <= 1)[f?.i ?? 1]; return base ? { ...base, id: 'haepung', name: f?.name ?? '해풍괴', desc: f?.blurb ?? base.desc } : null }
  const huntAction = (action) => {
    const run = () => {
      try {
        const cur = playerRef.current
        const now = Date.now()
        const stats = effectiveStats(cur, now)
        const result = action.type === 'enter' ? enterHuntSite(cur, action.siteId === RESCUE_ID ? makeRescueSite(haepung()) : HUNT_SITES[action.siteId], now)
          : action.type === 'move' ? moveOnHunt(cur, action.position, now)
            : action.type === 'attempt' ? attemptHunt(cur, action.nodeId, stats, now)
              : action.type === 'leave' ? leaveHuntSite(cur, now)
                : action.type === 'item' ? useHuntItem(cur, itemOf(action.itemId), now)
                  : null
        if (!result) return
        if (result.error) { addLog(result.error); notify(result.error); return }
        if (action.type === 'enter') { bump('pioneers'); if (action.siteId !== RESCUE_ID) collect('sites', action.siteId); bridge.quest('site', action.siteId) }
        if (action.type === 'attempt' && isRescue(cur.huntExpedition)) { if (result.rescued) bridge.quest('rescue', result.rescued) } else if (action.type === 'attempt') { bump('gathers'); bridge.quest('gather', action.nodeId) } // V.01-71
        const counted = action.type === 'enter' ? npcEvent(bumpDaily(bumpWeekly(result.player, 'pioneer', 1, now), 'pioneer', 1, now), 'pioneer') : action.type === 'attempt' && !isRescue(cur.huntExpedition) ? bonusGain(cur, result.player, perkV('gatherBonus'), '개척') : result.player
        let withAil = counted, ailGot = []
        if (action.type === 'attempt') { const site = HUNT_SITES[cur.huntExpedition?.siteId]; const ha = huntAilment(counted, site, { finished: counted.huntExpedition?.status === 'finished' }); withAil = ha.player; ailGot = ha.got } // vC.06 개척에서 걸리는 몸의 이상
        const next = commit(syncCodex(withAil))
        if (result.logs?.length) addLogs(result.logs)
        if (ailGot.length) gotText(ailGot, next).forEach(addLog)
        if (action.type === 'attempt' && next.huntExpedition?.status === 'finished') addLog(isRescue(next.huntExpedition) ? '행동 횟수를 모두 써서 골목에서 물러났다. 구한 사람 수는 그대로다.' : '개척 행동 횟수를 모두 사용하여 탐색을 마쳤다. 획득한 자원은 유지된다.')
      } catch (error) {
        console.error('[비령] 개척 처리 오류', action, error)
        notify('개척 처리 중 오류가 났다. 진행 상태는 유지했다.')
      }
    }
    if (action.type === 'enter') guard(run); else run()
  }
  huntActionRef.current = huntAction
  /** 전투 승리 기록(업적용): 횟수 · 가장 높은 단계 · 보스 · 서로 다른 상대 */
  // vC.01 영능력(쇠 갉아먹기)으로 상대에게서 앗아온 영력. 승리 횟수로 세지는 않지만, 하루 영력 전투 3번을 다 받은 뒤에는 늘지 않는다.
  const stealSpirit = (n) => {
    const cur = playerRef.current; if (!(n > 0) || !cur) return
    // 하루 영력 전투 3번을 다 받은 뒤에는 앗아와도 내 영력은 늘지 않는다(상대의 영력만 줄어든다) — 하루 제한을 비껴가지 않게.
    if (spiritWinsLeft(cur) <= 0) { addLog(`상대의 영력 ${Math.floor(n)}을(를) 앗았지만, 오늘 전투로 얻는 영력은 모두 받아 흩어져 버렸다.`); return }
    commit({ ...cur, spirit: (cur.spirit || 0) + Math.floor(n) }); addLog(`상대의 영력 ${Math.floor(n)}을(를) 앗아왔다.`)
  }
  globalThis.__BRY_SPIRIT_STEAL = stealSpirit
  // V.01 한 판이 끝나면 전투 화면(Battle.jsx · MultiBattle.jsx)이 그 판의 기록을 넘긴다 → 영능력 얻는 방법을 쌓고, 채우면 준다
  globalThis.__BRY_PSY_STAT = (stat, meta) => {
    const cur = playerRef.current
    if (!cur) return
    const r = notePsyBattle(cur, stat, meta, PSYCHICS)
    if (r.player !== cur) commit(r.player)
    for (const t of r.logs) { addLog(t); bridge.toast?.('영능력', t) }
    if (r.got.length) persist()
  }
  const countWin = (enemy, { godok = false } = {}) => {
    bump('battleWins')
    if (!enemy) return
    // vB.03 적의 영능력 빼앗기: 같은 적을 30번(보스는 20번마다) 쓰러뜨리면 그 영능력이 내 것이 된다.
    const st = noteKill(playerRef.current, enemy, Math.random, PSYCHICS)
    if (st.player !== playerRef.current) commit(st.player)
    st.logs.forEach(addLog)
    st.got.forEach((id) => bridge.toast('영능력을 빼앗았다', `「${PSYCHICS.find((p) => p.id === id)?.label ?? id}」 — ${enemy.name}에게서 빼앗았다. 전투의 영능력 목록에서 쓸 수 있다.`))
    // V.01 고독으로 쓰러뜨린 판은 「클리어 업적」(그 적을 깨야 하는 업적)에 들지 않는다 — 영능력 빼앗기(위)에는 든다
    if (godok) { addLog('(고독으로 쓰러뜨린 판은 적을 깨는 업적에 들지 않는다.)'); return }
    collect('beaten', enemy.id)
    if (enemy.tier) peak('tierMax', enemy.tier)
    if (enemy.role === '보스') { bump('bossWins'); collect('bosses', enemy.id) }
  }
  const finishHuntBattle = (result) => {
    clearBattleBuffs() // V.01-53
    const r = resolveHuntEncounter(playerRef.current, result)
    if (r.error) { addLog(r.error); return }
    { const c0 = playerRef.current, gain = r.player.spirit - c0.spirit // V.01-38 모란: 간파 없이 이긴 개척 조우도 영력 2배
      if (result.win && gain > 0 && !battleScannedRef.current && c0.weaponSpecial?.[equipOf(c0).weapon] === 'peony') { r.player = { ...r.player, spirit: r.player.spirit + gain }; r.logs = [...(r.logs ?? []), `모란의 특수 강화: 간파 없이 이겨 영력 +${gain} 더.`] } }
    const lost = !result.win && !result.fled
    if (result.fled) bump('fled') // V.01-47 개척 조우에서 물러나도 센다
    const hp = Number.isFinite(result.hp) ? result.hp : r.player.hp
    const vit = pineRestore({ ...r.player, hp: Math.max(1, Math.min(r.player.hpMax, Math.ceil(hp))) }, !!result.win) // V.01-31 개척 · 수렵 조우에서도 솔의 특수 강화
    { const en = result.enemy ?? enemyById(playerRef.current.huntExpedition?.encounter?.enemy?.id); const ab = afterBattleAilment(lost ? { ...vit, weakUntil: Date.now() + WEAK_MS } : vit, en, { lost, hpFrac: vit.hp / (vit.hpMax || 100) }); commit(ab.player); if (ab.got.length) gotText(ab.got, ab.player).forEach(addLog) } // vC.06 몸의 이상
    if (r.logs?.length) addLogs(r.logs)
    if (result.win) { countWin(result.enemy ?? enemyById(playerRef.current.huntExpedition?.encounter?.enemy?.id)); const c1 = playerRef.current; const eid = (result.enemy ?? playerRef.current.huntExpedition?.encounter?.enemy)?.id; commit(npcEvent(npcEvent(bumpDaily(bumpWeekly(eid ? questEvent(c1, { type: 'kill', id: eid }) : c1, 'wins'), 'wins'), 'win'), 'kill', eid)) } // vC.06
    if (lost) { addLog(`${result.enemy?.name ?? '요괴'}에게 쓰러졌다. [쇠약] 모든 육조 스탯이 5할로 줄었다. (12시간)`); wakeInInfirmary() }
  }
  // vC.06 지면 묻지 않고 곧장 양호실에서 눈을 뜬다. (패배 글자가 잠깐 보이도록 0.9초 뒤에 옮긴다)
  const wakeInInfirmary = () => {
    notify('쓰러졌다… 눈을 떠 보니 양호실 침대 위다.')
    setTimeout(() => { addLog('양호실에서 눈을 떴다. 침대에 누워 쉬면 체력과 의지력이 찬다.'); bridge.nav('at/infirmary/rest') }, 900)
  }

  // ───── 전투 ─────
  const soloFoeRef = useRef(null) // vD.06.1 배경음악: 혼자 하는 전투의 상대(보스면 보스 곡)
  const startBattle = (enemyId) => {
    soloFoeRef.current = typeof enemyId === 'object' ? enemyId : enemyById(enemyId)
    interruptAll('새 동작을 시작해')
    const cur = playerRef.current
    beginVitals()
    commit({ ...cur, seen: { ...cur.seen, [enemyId]: (cur.seen?.[enemyId] || 0) + 1 } })
    setBattleUsedItems([])
  }
  // V.01-31 전투를 시작할 때의 체력 · 의지력(솔의 특수 강화) · 쓰러짐 · 간파 여부를 모든 전투(혼자 · 개척 · 이야기 · 일행)에서 같이 센다
  const beginVitals = () => { const cur = playerRef.current; battleVitalsRef.current = { hp: cur.hp, mp: cur.mp }; battleDownedRef.current = false; battleScannedRef.current = false }
  /** 솔의 특수 강화: 쓰러지지 않고 이기면 전투 직전 체력 · 의지력으로 */
  const pineRestore = (p, win) => {
    if (!win || battleDownedRef.current || !battleVitalsRef.current || p.weaponSpecial?.[equipOf(p).weapon] !== 'pine') return p
    const v = battleVitalsRef.current
    const next = { ...p, hp: Math.max(p.hp, Math.min(p.hpMax, v.hp)), mp: Math.max(p.mp, Math.min(p.mpMax, v.mp)) }
    if (next.hp !== p.hp || next.mp !== p.mp) setTimeout(() => addLog('솔의 특수 강화: 쓰러지지 않고 이겨 전투 직전의 체력 · 의지력으로 돌아왔다.'), 0)
    return next
  }
  // V.01-53 전투 중에 쓴 육조 아이템(battleStat)의 기운은 그 전투가 끝나면 사라진다 — 일행 전투와 같게
  const clearBattleBuffs = () => { const c = playerRef.current; if (c && (c.buffs ?? []).some((b) => b.battleOnly)) commit({ ...c, buffs: c.buffs.filter((b) => !b.battleOnly) }) }
  /** 혼자 싸울 때 「일행 전원」 효과는 나에게: 일행 전투(mbattle)와 같은 결과가 나게 효과 칸을 바꾼다 */
  const soloEffect = (e0) => {
    const e = { ...e0 }
    if (e.partyHp) { e.hp = (e.hp || 0) + e.partyHp; delete e.partyHp }
    if (e.partyMp) { e.mp = (e.mp || 0) + e.partyMp; delete e.partyMp }
    if (e.partyStat) { const bs = { ...(e.battleStat ?? {}) }; for (const [k, v] of Object.entries(e.partyStat)) bs[k] = (bs[k] || 0) + v; e.battleStat = bs; delete e.partyStat }
    if (e.partyCleanse) { e.cleanse = true; delete e.partyCleanse }
    if (e.partyCharms) { e.charms = (e.charms || 0) + e.partyCharms; delete e.partyCharms }
    return e
  }
  // V.01-38 매화의 특수 강화: 전투 중 의지력은 따로 센 150이라, 끝나도 내 의지력은 그대로 둔다
  const plumMp = (cur, m) => Math.max(0, Math.min(cur.mpMax, Math.round(m ?? cur.mp)))
  const finishBattle = ({ win, fled, enemy, hp: endHp, godok = false, story = null }) => {
    roomFightEnd(enemy?.id, !!win) // V.01-76
    clearBattleBuffs()
    if (fled) { bump('fled'); addLog(`${enemy.name}과의 전투에서 물러났다. (보상도 손실도 없다)`); return }
    const cur = playerRef.current
    const special = cur.weaponSpecial?.[equipOf(cur).weapon]
    // V.01-31 이야기 전투는 하루 3번 영력 횟수에 들지 않는다 — 영력은 처음 깰 때만, 다시 하면 냥만
    const r = story && win
      ? (() => { const base = applyBattleResult({ ...cur, gym: null, _battleNoScanWin: !battleScannedRef.current }, true, enemy.reward); const g = story.first ? base.granted : 0; return { ...base, player: { ...base.player, gym: cur.gym, spirit: base.player.spirit - (base.granted - g) }, granted: g } })()
      : applyBattleResult({ ...cur, _battleNoScanWin: !battleScannedRef.current }, win, enemy.reward)
    let p = r.player
    // vD.02 내 체력보다 큰 피해로 쓰러지면 마지막 피해가 체력에 들어가지 않던 문제 — 지면 체력 1로 깨어난다
    if (!win) p = { ...p, hp: Math.max(1, Math.min(p.hp, Number.isFinite(endHp) ? Math.ceil(endHp) : 1)) }
    if (win && enemy?.id) p = questEvent(p, { type: 'kill', id: enemy.id })
    if (win) p = npcEvent(npcEvent(bumpDaily(bumpWeekly(p, 'wins'), 'wins'), 'win'), 'kill', enemy?.id) // vC.06 동아리 활동 · 인물의 부탁: 전투 승리(영력을 받든 안 받든)
    p = pineRestore(p, win)
    delete p._battleNoScanWin
    { const t = p.timed?.winMoney; if (win && t && t.until > Date.now() && (r.money ?? r.granted)) { const add = Math.ceil((r.money ?? r.granted) * (Number(t.v) || 0) / 100); if (add) { p = { ...p, money: (p.money || 0) + add }; setTimeout(() => addLog(`음식의 기운: 전투 보상 +${add}냥.`), 0) } } } // vD.02
    if (win && (r.granted || r.money)) { // vB.04: 냥 덤은 이길 때마다, 영력 덤은 영력을 받은 승리(하루 3번)에만
      const m = Math.ceil((r.money ?? r.granted) * perkV('winMoney') / 100), s = Math.ceil(r.granted * perkV('winSpirit') / 100)
      if (m || s) { p = { ...p, money: (p.money || 0) + m, spirit: (p.spirit || 0) + s }; addLog(`칭호의 기능: 전투 보상 ${[m ? `${m}냥` : '', s ? `영력 ${s}` : ''].filter(Boolean).join(' · ')} 추가.`) }
    }
    if (!win) bump('losses')
    { const ab = afterBattleAilment(p, enemy, { lost: !win, hpFrac: (p.hp || 0) / (p.hpMax || 100) }); if (ab.got.length) { p = ab.player; setTimeout(() => gotText(ab.got, ab.player).forEach(addLog), 0) } } // vC.06 몸의 이상
    commit(p)
    if (win) { bridge.quest('win', enemy?.id); countWin(enemy, { godok }); addLog(r.granted ? `${enemy.name}을(를) 쓰러뜨렸다! 영력 +${r.granted}, 돈 +${r.granted}냥.` : `${enemy.name}을(를) 쓰러뜨렸다! 돈 +${r.money || 0}냥. (오늘 전투로 얻는 영력 3번은 모두 받았다)`) }
    else { addLog(`${enemy.name}에게 패했다.${r.lost ? ` 영력 -${r.lost}.` : ''} [쇠약] 모든 육조 스탯이 5할로 줄었다. (12시간)`); wakeInInfirmary() }
  }
  const startSlowFightAction = (enemyId) => guard(() => {
    const r = startSlowFight(playerRef.current, enemyId)
    if (r.error) { addLog(r.error); return }
    commit(r.player)
    const enemy = enemyById(enemyId)
    addLog(`느린 싸움: ${enemy?.name}을(를) 상대로 ${slowFightMinutes(enemy)}분을 기다리기 시작했다.`)
  })
  const endSlowFight = () => { if (!playerRef.current.slowFight) return; commit(cancelSlowFight(playerRef.current)); addLog('스스로 멈춰 느린 싸움을 멈췄다. (보상을 받지 못한다)') }
  const downed = () => { const cur = playerRef.current; const next = acquirePsychic(cur, 'survival'); if (next === cur) return; commit(next); addLog('✦ 영능력 《생존본능》을 얻었다.') }
  globalThis.__BRY_PSY_DOWN = () => { battleDownedRef.current = true; downed() } // V.01-28 일행 전투(MultiBattle)에서 쓰러졌을 때 · V.01-31 솔의 특수 강화도 끊긴다
  const changeHp = (value) => { const cur = playerRef.current; const hp = Math.max(1, Math.min(cur.hpMax, Math.ceil(value))); if (hp !== Math.floor(cur.hp)) commit({ ...cur, hp }) }
  const changeMp = (delta) => { const cur = playerRef.current; commit({ ...cur, mp: Math.max(0, Math.min(cur.mpMax, cur.mp + delta)) }) }
  const seeSpecial = (enemyId) => { const cur = playerRef.current; if (!cur.specials?.[enemyId]) commit({ ...cur, specials: { ...cur.specials, [enemyId]: true } }) }
  const breakHeadband = () => { const cur = playerRef.current; if (trinketFx(cur) !== 'headband') return; commit(breakTrinket(cur, equipOf(cur).trinket)); addLog('기합의 띠가 끊어졌다. (장신구 칸이 비었다)') }
  const giveItem = (id, n = 1) => { const cur = playerRef.current; commit({ ...cur, inventory: { ...cur.inventory, [id]: (cur.inventory?.[id] || 0) + n } }) }
  const TUTORIAL_LABEL = { basic: '#1 기본 전투', psychic: '#2 영능력', gear: '#3 무구와 아이템', group: '#4 단체 전투' }
  const onTutorialDone = (key) => { const cur = playerRef.current; if (cur.tutorialDone?.[key]) return; collect('tutorials', key); bridge.quest('tutorial', key); commit({ ...cur, tutorialDone: { ...(cur.tutorialDone ?? {}), [key]: true } }); addLog(`전투 튜토리얼 '${TUTORIAL_LABEL[key] ?? key}'을 마쳤다.`) }
  // vC.05 튜토리얼: 열 때의 체력 · 의지력을 기억해 두고, 튜토리얼 동안에는 100 / 100(최대치)으로 보이게 한다. 닫으면 기억해 둔 값으로 돌아간다.
  //   튜토리얼 전투는 내 실제 체력 · 의지력을 쓰지 않으므로(안에서 100으로 따로 센다), 끝나면 정확히 처음 값으로 돌아간다.
  const onTutorialActive = (on) => {
    const cur = playerRef.current
    if (!cur) return
    if (on && !cur.tutorialSnap) commit({ ...cur, tutorialSnap: { hp: cur.hp, mp: cur.mp }, hp: cur.hpMax, mp: cur.mpMax })
    else if (!on && cur.tutorialSnap) commit(untutor(cur))
  }
  const onClaimTutorialReward = (weaponId) => {
    const cur = playerRef.current
    if (cur.tutorialRewardTaken || !['basic', 'psychic', 'gear', 'group'].every((k) => cur.tutorialDone?.[k])) return
    commit({ ...giveWeapon(cur, weaponId).player, tutorialRewardTaken: true })
    addLog(`전투 튜토리얼을 모두 마쳐 [${itemOf(weaponId)?.name ?? weaponId}]을(를) 얻었다.`)
  }
  const onActive = (on) => {
    battleRef.current = on
    setBattleActive(on)
    if (!on) { setBoostOn(false); setReviveOn(false); afflictRef.current = { itemSeal: false, healBlock: false, downed: false } }
  }
  const onAfflict = (a) => { afflictRef.current = a || { itemSeal: false, healBlock: false, downed: false } }

  // ───── NPC (빈 자리면 화면에서 부르지 않는다) ─────
  const meetNpc = (id) => { const cur = playerRef.current; const next = markNpc(cur, id); if (next !== cur) commit(next) }
  const lineSeen = (npcId, cond) => { const cur = playerRef.current; const next = markLineSeen(cur, npcId, cond); if (next !== cur) commit(next) }
  const giveNpc = (npcId, itemId = 'chewy') => {
    if (battleRef.current) return { error: '전투 중이다.' }
    const cur = playerRef.current
    if (!(cur.inventory?.[itemId] > 0)) return { error: '건넬 물건이 없다.' }
    const inv = { ...cur.inventory, [itemId]: cur.inventory[itemId] - 1 }
    if (inv[itemId] <= 0) delete inv[itemId]
    const lv = (cur.affinity?.[npcId] || 0) + (itemOf(itemId)?.giftAffinity || 1)
    commit({ ...cur, inventory: inv, affinity: { ...(cur.affinity ?? {}), [npcId]: lv } })
    addLog(`${itemOf(itemId).name}을(를) 건넸다. 호감도가 올랐다. (${lv})`)
    return { level: lv }
  }

  // ───── 소지품 ─────
  const equip = (id) => { if (battleRef.current) return { error: '전투 중에는 장비를 바꿀 수 없다.' }; const r = equipItem(playerRef.current, id); if (r.error) return r; if (!canAddInventory(r.player.inventory)) return { error: '소지품이 가득 찼다. 공간을 확보한 뒤 바꿔 주세요.' }; commit(r.player); addLog(`[${itemOf(id).name}]을(를) 착용했다.`); bridge.quest('equip', baseIdOf(id)); return {} }
  // V.01-73 장비 세트 3칸: 지금 찬 것을 저장해 두고 한 번에 갈아입는다(가방 속에 있으면 꺼낸다)
  const gearSet = (kind, i) => {
    if (battleRef.current) return { error: '전투 중에는 장비를 바꿀 수 없다.' }
    if (!(i >= 0 && i < 3)) return { error: '그런 칸은 없다.' }
    const cur = playerRef.current, sets = Array.from({ length: 3 }, (_, k) => cur.gearSets?.[k] ?? null)
    if (kind === 'save') { const e = equipOf(cur); sets[i] = { weapon: e.weapon ?? null, body: e.body ?? null, trinket: e.trinket ?? null }; commit({ ...cur, gearSets: sets }); addLog(`지금 착용한 장비를 ${i + 1}번 세트에 저장했다.`); persist(); return { ok: `${i + 1}번 세트에 저장했다.` } }
    if (kind === 'clear') { sets[i] = null; commit({ ...cur, gearSets: sets }); persist(); return { ok: `${i + 1}번 세트를 비웠다.` } }
    const set = sets[i]; if (!set) return { error: `${i + 1}번 세트가 비어 있다.` }
    let p = cur; const lack = []
    for (const slot of ['weapon', 'body', 'trinket']) {
      const id = set[slot], now = equipOf(p)[slot] ?? null
      if (id === now) continue
      if (!id) { if (slot === 'body') continue; const r = unequipSlot(p, slot); if (!r.error) p = r.player; continue }
      if (!(p.inventory?.[id] > 0)) for (let b = 0; b < bagCount(p); b++) if (bagContents(p, b)[id] > 0) { const inBag = { ...bagContents(p, b), [id]: bagContents(p, b)[id] - 1 }; if (inBag[id] <= 0) delete inBag[id]; const bags = Array.from({ length: bagCount(p) }, (_, k) => bagContents(p, k)); bags[b] = inBag; p = { ...p, bags, inventory: { ...p.inventory, [id]: 1 } }; break }
      const r = equipItem(p, id); if (r.error) { lack.push(itemOf(id)?.name ?? id); continue }
      p = r.player
    }
    if (!canAddInventory(p.inventory)) return { error: '소지품이 가득 찼다. 공간을 확보한 뒤 바꿔 주세요.' }
    commit(p); addLog(`${i + 1}번 장비 세트로 갈아입었다.`); persist()
    for (const slot of ['weapon', 'body', 'trinket']) if (set[slot]) bridge.quest('equip', baseIdOf(set[slot]))
    return lack.length ? { error: `${lack.join(', ')}은(는) 소지품 · 가방에 없어 빼고 갈아입었다.` } : { ok: `${i + 1}번 세트로 갈아입었다.` }
  }
  const unequip = (slot) => { if (battleRef.current) return { error: '전투 중에는 장비를 바꿀 수 없다.' }; const cur = playerRef.current; const was = equipOf(cur)[slot]; const r = unequipSlot(cur, slot); if (r.error) return r; if (!canAddInventory(r.player.inventory)) return { error: '소지품이 가득 찼다. 공간을 확보한 뒤 벗어 주세요.' }; commit(r.player); addLog(`[${itemOf(was).name}]을(를) 벗었다.`); return {} }
  const discardItem = (itemId, qty) => { if (battleRef.current) return { error: '전투 중에는 버릴 수 없다.' }; const r = discardInventoryItem(playerRef.current, itemId, qty); if (r.error) return r; commit(r.player); addLog(`${r.name} ${r.amount}개를 버렸다.`); return r }
  const claimInventoryPending = (id, amount) => { const r = claimPending(playerRef.current, id, amount); if (r.error) { notify(r.error); return r }; commit(r.player); addLog(`수령 대기 물품 ${itemOf(id)?.name ?? id} ${amount}개를 소지품에 넣었다.`); return r }
  // V.01 가방에 이름 붙이기(한 번만) · 소지품 · 보관함 칸 순서
  const nameBagAt = (i, name) => {
    const r = nameBag(playerRef.current, i, name)
    if (r.error) { notify(r.error); return r }
    commit(r.player); addLog(`가방${bagCount(r.player) > 1 ? ` ${i + 1}` : ''}에 「#${bagName(r.player, i)}」 이름을 붙였다.`); persist()
    return { ok: true }
  }
  // V.01-23 보스전 가져갈 아이템: 소지품에 모자란 만큼 가방에서 꺼낸다(성공하면 { ok }, 칸이 모자라면 { error })
  globalThis.BiryeongBagPull = (want = {}, why = '보스전에 가져가려고') => {
    let p = playerRef.current; const got = []
    for (const [id, n0] of Object.entries(want)) {
      let need = Math.max(0, (Number(n0) || 0) - ((p.inventory ?? {})[id] || 0))
      for (let b = 0; b < bagCount(p) && need > 0; b++) {
        const k = Math.min(need, bagContents(p, b)[id] || 0); if (!k) continue
        const r = takeFromBag(p, b, id, k); if (r.error) return { error: r.error }
        p = r.player; need -= k; got.push(`${itemOf(id)?.name ?? id} ×${k}`)
      }
      if (need > 0) return { error: `「${itemOf(id)?.name ?? id}」이(가) 모자라다.` }
    }
    if (got.length) { commit(p); addLog(`${why} 가방에서 ${got.join(', ')}을(를) 꺼냈다.`); persist() }
    return { ok: true }
  }
  globalThis.BiryeongReorder = (...a) => reorderSlots(...a)
  globalThis.BiryeongBagNames = () => Array.from({ length: bagCount(playerRef.current) }, (_, i) => bagName(playerRef.current, i))
  const reorderSlots = (kind, order, grade) => {
    const cur = playerRef.current
    const clean = (Array.isArray(order) ? order : []).slice(0, 200).map((k) => (typeof k === 'string' && k.length < 80 ? k : null))
    if (kind === 'inv') commit({ ...cur, invOrder: clean })
    else if (kind === 'locker' && grade) commit({ ...cur, lockerOrder: { ...(cur.lockerOrder ?? {}), [grade]: clean } })
    else if (kind === 'bag' && Number.isInteger(grade) && grade >= 0 && grade < bagCount(cur)) { const bo = Array.from({ length: bagCount(cur) }, (_, k) => cur.bagOrder?.[k] ?? null); bo[grade] = clean; commit({ ...cur, bagOrder: bo }) } // V.01 가방 속 칸
    return { ok: true }
  }
  const bagAction = (a) => {
    if (battleRef.current) return { error: '전투 중에는 가방을 열 수 없다.' }
    const cur = playerRef.current
    if (a.type === 'putSmart') { // vD.02 여러 가방에 들어가는 만큼 넣고, 칸이 모자라 남는 것은 소지품에 그대로(버려지지 않는다)
      let p = cur; const got = [], left = []
      for (const [id, want0] of a.items ?? []) {
        let want = Math.max(0, Math.min(Math.floor(Number(want0) || 0), p.inventory?.[id] || 0)), done = 0
        // V.01 고른 가방이 있으면 그 가방에만 · 아니면 같은 물건이 이미 든 가방부터(개수가 합쳐진다)
        const all = Array.from({ length: bagCount(p) }, (_, i) => i)
        const order = Number.isInteger(a.bag) && a.bag >= 0 && a.bag < all.length ? [a.bag] : [...all.filter((i) => (bagContents(p, i)[id] || 0) > 0), ...all.filter((i) => !(bagContents(p, i)[id] > 0))]
        for (const i of order) { if (want <= 0) break; const k = Math.min(want, bagRoom(bagContents(p, i), id)); if (k > 0) { const r = putInBag(p, i, id, k); if (!r.error) { p = r.player; want -= k; done += k } } }
        if (done) got.push(`${itemOf(id)?.name ?? id} ${done}개`)
        if (want) left.push(`${itemOf(id)?.name ?? id} ${want}개`)
      }
      if (!got.length) { notify(`가방에 칸이 모자란다. (가방 하나에 ${BAG_SLOTS}칸)`); return { error: '가방에 칸이 모자란다.' } }
      commit(p)
      addLog(`가방${Number.isInteger(a.bag) ? ` ${a.bag + 1}` : ''}에 ${got.join(', ')}를 넣었다.${left.length ? ` (칸이 모자라 ${left.join(', ')}는 소지품에 남았다)` : ''}`)
      return { ok: true }
    }
    const r = a.type === 'put' ? putInBag(cur, a.bag, a.id, a.n) : a.type === 'take' ? takeFromBag(cur, a.bag, a.id, a.n) : { error: '알 수 없는 가방 동작' }
    if (r.error) { notify(r.error); return r }
    commit(r.player)
    addLog(`가방${a.bag > 0 ? ` ${a.bag + 1}` : ''}${a.type === 'put' ? '에' : '에서'} ${itemOf(a.id)?.name} ${a.n}개를 ${a.type === 'put' ? '넣었다' : '꺼냈다'}.`)
    return { ok: true }
  }

  /** 아이템 쓰기 (C.01 useItem 의 혼자 하는 부분. 다인 전투 분기는 뺐다.) */
  const useItem = async (id, target, nWant = 1) => {
    const item = itemOf(id)
    const cur = playerRef.current
    if (!item) return
    const ok = canUseItem(item, {
      inBattle: battleRef.current, isParty: false, countNow: cur.inventory?.[id] || 0, reviveOn: reviveRef.current, boostOn: boostRef.current,
      usedThisBattle: usedRef.current.includes(id) || (!!item.effect?.revive && usedRef.current.some((u) => itemOf(u)?.effect?.revive)),
      downed: battleRef.current && !!afflictRef.current.downed, inHunt: cur.huntExpedition?.status === 'active',
    })
    if (!ok.ok) { notify(ok.why); return }
    if (isHuntItem(item)) { huntActionRef.current?.({ type: 'item', itemId: id }); return }
    if (item.effect?.cureOneBs) { // vD.02.1 응급 처치 상자: 걸린 나쁜 상태 하나를 골라 푼다(여럿이면 고른다) · vD.02.3 cureOneBs: 2 면 둘까지
      const max = Math.max(1, Number(item.effect.cureOneBs) || 1)
      const options = bsOptions(cur, battleRef.current ? afflictRef.current.bs : [])
      if (!options.length) { notify('현재는 사용할 필요가 없습니다.'); return }
      const want = target == null ? [] : [].concat(target).flatMap((t) => String(t).split(','))
      const chosen = options.length <= max ? options : options.filter((o) => want.includes(o.key)).slice(0, max)
      if (!chosen.length) { setBsPick({ id, options, max }); return }
      setBsPick(null)
      const pick = { ail: false, key: chosen.map((o) => o.key), label: chosen.map((o) => o.label).join(' · ') }
      if (battleRef.current && afflictRef.current.itemSeal) { notify('주머니를 빼앗겨 지금은 아이템을 쓸 수 없다.'); return }
      let p1 = cur
      const ails = chosen.filter((o) => o.ail).map((o) => o.key), bsKeys = chosen.filter((o) => !o.ail)
      if (ails.length) p1 = cureAilments(p1, ails).player
      const inventory = { ...p1.inventory, [id]: (p1.inventory?.[id] || 0) - 1 }
      if (inventory[id] <= 0) delete inventory[id]
      commit({ ...p1, inventory })
      if (bsKeys.length && battleRef.current) setSoloItemFx({ seq: Date.now() + Math.random(), name: item.name, effect: { cureBs: bsKeys.map((o) => o.key), cureBsLabel: bsKeys.map((o) => o.label.replace(/[[\]]/g, '')).join(' · ') } })
      if (battleRef.current) setBattleUsedItems((arr) => (arr.includes(id) ? arr : [...arr, id]))
      bump('itemsUsed')
      addLog(`${item.name}을(를) 사용했다. (${pick.label} 풀림)`)
      return
    }
    if (item.effect?.gardenSpeed || item.effect?.gardenTo) { // V.01-31 텃밭 거름: 자라는 중인 텃밭을 모두 당긴다 · V.01-48 고급진 거름: 심은 지 N분이면 여문다
      const ms = Number(item.effect.gardenSpeed || 0) * 60000, now = Date.now()
      const to = Number(item.effect.gardenTo || 0) * 60000
      const before = gardenPlots(cur)
      const plots = before.map((pl) => (pl && !harvestReady(pl, now) ? { ...pl, plantedAt: to ? Math.min(pl.plantedAt, pl.plantedAt - (GARDEN_GROW_MS - to)) : pl.plantedAt - ms } : pl))
      const n = plots.filter((pl, i) => pl && pl !== before[i]).length
      if (!n) { notify('지금 자라고 있는 텃밭 작물이 없다.'); return }
      const inventory = { ...cur.inventory, [id]: (cur.inventory?.[id] || 0) - 1 }
      if (inventory[id] <= 0) delete inventory[id]
      commit({ ...cur, inventory, gardenPlots: plots })
      bump('itemsUsed'); addLog(item.effect.gardenTo ? `${item.name}을(를) 뿌렸다. 자라는 텃밭 ${n}곳이 심은 지 ${item.effect.gardenTo}분 만에 여문다.` : `${item.name}을(를) 뿌렸다. 자라는 텃밭 ${n}곳이 ${item.effect.gardenSpeed}분 빨리 여문다.`)
      return
    }
    // vD.02 지금 쓸 필요가 없으면 쓰지 않는다 · 여러 개를 한 번에(체력 · 의지력 · 영력 같은 쌓이는 효과만, 필요한 만큼만)
    const e0 = item.effect ?? {}
    {
      const ks = Object.keys(e0).filter((k) => !['onlyBattle', 'oncePerBattle'].includes(k))
      const nowA = Date.now()
      const ailOn = (a) => (cur.ailments?.[a]?.until || 0) > nowA
      const hpFull = (cur.hp || 0) >= (cur.hpMax || 0), mpFull = (cur.mp || 0) >= (cur.mpMax || 0)
      const restoreOnly = ks.length > 0 && ks.every((k) => ['hp', 'mp', 'hpFull', 'mpFull'].includes(k))
      const needHp = e0.hp || e0.hpFull, needMp = e0.mp || e0.mpFull
      const noNeed = (restoreOnly && (!needHp || hpFull) && (!needMp || mpFull))
        || (ks.length > 0 && ks.every((k) => ['cureAil', 'hp', 'mp'].includes(k)) && e0.cureAil && !e0.cureAil.some(ailOn) && (!needHp || hpFull) && (!needMp || mpFull))
        || (ks.length > 0 && ks.every((k) => ['shortenAil'].includes(k)) && !e0.shortenAil.some(ailOn))
        || (ks.length === 1 && (e0.cureWeak || e0.weakCap != null) && !((cur.weakUntil || 0) > nowA))
      if (noNeed && !e0.giveHp && !e0.giveMp) { notify('현재는 사용할 필요가 없습니다.'); return }
    }
    let n = 1
    const STACKABLE = ['hp', 'mp', 'giveHp', 'giveMp', 'spirit', 'sellMoney', 'mpStats', 'hpCost']
    const ONCE = ['weakCap', 'cureWeak', 'cureAil', 'shortenAil', 'ailGuard', 'hpFull', 'mpFull'] // vD.02.2 한 번만 들면 되는 효과(여러 개를 써도 한 번)
    if (!battleRef.current && nWant > 1 && Object.keys(e0).some((k) => STACKABLE.includes(k)) && Object.keys(e0).every((k) => STACKABLE.includes(k) || ONCE.includes(k))) {
      n = Math.max(1, Math.min(Math.floor(nWant), cur.inventory?.[id] || 0))
      const only = Object.keys(e0)
      if (only.every((k) => ['hp', 'mp'].includes(k))) { // 회복만 하는 것은 모자란 만큼만 쓴다
        const need = Math.max(e0.hp ? Math.ceil(Math.max(0, cur.hpMax - cur.hp) / e0.hp) : 0, e0.mp ? Math.ceil(Math.max(0, cur.mpMax - cur.mp) / e0.mp) : 0)
        if (need >= 1 && need < n) { n = need; notify(`필요한 만큼 ${n}개만 썼다.`) }
      }
    }
    const eRaw = n > 1 ? Object.fromEntries(Object.entries(e0).map(([k, v]) => [k, !STACKABLE.includes(k) ? v : typeof v === 'number' ? v * n : k === 'mpStats' ? Array(n).fill(v).flat() : k === 'giveHp' || k === 'giveMp' ? { ...v, self: (v.self || 0) * n } : v])) : e0 // vD.02.2 쌓이는 효과만 n배
    const e = battleRef.current ? soloEffect(eRaw) : eRaw // V.01-53 혼자 싸울 때 「일행 전원」 효과는 나에게 — 일행 전투와 똑같이
    const healOnly = Object.keys(e).every((k) => ['hp', 'mp', 'giveHp', 'giveMp'].includes(k))
    if (e.spirit && !admin && STAT_KEYS.every((k) => (cur.stats?.[k] ?? 0) >= STAT_SOFT)) { notify(ITEM_SPIRIT_MSG); return } // V.01-74 육조가 모두 40 이상이면 영력을 주는 물건은 쓰지 못한다
    if (battleRef.current && afflictRef.current.itemSeal) { notify('주머니를 빼앗겨 지금은 아이템을 쓸 수 없다.'); return }
    if (battleRef.current && afflictRef.current.healBlock && healOnly && (e.hp || e.giveHp)) { notify('돌림병 탓에 지금은 회복 아이템이 듣지 않는다.'); return }
    if (e0.trainUnder10) { // vD.02.3 숯: 1개 = 10 미만 스탯 +1 · 체력 −30 / 99개 = 어떤 스탯이든 +1 · 체력 −90
      const big = nWant >= 99 && (cur.inventory?.[id] || 0) >= 99
      const n = big ? 99 : 1, cost = big ? 90 : 30
      if (!ENH_STATS.includes(target) || (!big && (cur.stats?.[target] ?? 0) >= 10)) { notify(big ? '올릴 육조를 골라야 한다.' : '스탯이 10 미만인 육조를 골라야 한다. (99개를 한 번에 쓰면 10 이상도 된다)'); return }
      // V.01 숯 99개: 스탯이 20 미만일 때만(20까지) · 계정당 10번까지
      const used99 = Number(cur.charcoal99Used) || 0
      if (big && used99 >= CHARCOAL99_MAX) { notify(`숯 99개로 스탯을 올리는 건 계정당 ${CHARCOAL99_MAX}번까지다. (이미 다 썼다)`); return }
      if (big && (cur.stats?.[target] ?? 0) >= CHARCOAL99_CAP) { notify(`숯 99개로는 스탯을 ${CHARCOAL99_CAP}까지만 올릴 수 있다.`); return }
      if ((cur.hp || 0) <= cost) { notify(`사용하려면 체력이 ${cost}보다 많아야 한다.`); return }
      const inventory = { ...cur.inventory, [id]: cur.inventory[id] - n }
      if (inventory[id] <= 0) delete inventory[id]
      commit({ ...cur, inventory, hp: cur.hp - cost, stats: { ...cur.stats, [target]: (cur.stats[target] ?? 0) + 1 }, ...(big ? { charcoal99Used: used99 + 1 } : {}) })
      addLog(`숯을 ${n}개 사용했다. ${STAT_META[target].label} +1 / 체력 -${cost}.${big ? ` (숯 99개 사용 ${used99 + 1}/${CHARCOAL99_MAX}번)` : ''}`)
      return
    }
    if (e.randomProduct) {
      const r = openSomeonesBag(cur)
      if (r.error) { notify(r.error); return }
      commit(r.player)
      addLog(`${item.name}을(를) 열었다. 안에서 [${itemOf(r.got)?.name ?? r.got}]이(가) 나왔다.`)
      return
    }
    const now0 = Date.now()
    const parts = []
    const added = []
    if (e.buff) added.push({ stat: e.buff.stat, amount: e.buff.amount, ms: e.buff.hours * 3600_000 })
    for (const b of e.buffs ?? []) added.push({ stat: b.stat, amount: b.amount, ms: b.hours * 3600_000 })
    if (e.buffAll) for (const k of STAT_KEYS) added.push({ stat: k, amount: e.buffAll.amount, ms: e.buffAll.hours * 3600_000 })
    if (e.randomBuff) { const pool = [...STAT_KEYS]; for (let i = 0; i < e.randomBuff.count && pool.length; i++) added.push({ stat: pool.splice(Math.floor(Math.random() * pool.length), 1)[0], amount: e.randomBuff.amount, ms: e.randomBuff.hours * 3600_000 }) }
    if (e.battleStat) for (const [k, v] of Object.entries(e.battleStat)) added.push({ stat: k, amount: v, ms: battleRef.current ? 2 * 3600_000 : 20 * 60_000, battleOnly: !!battleRef.current }) // V.01-53 전투 중에 쓰면 그 전투 동안(일행 전투와 같게)
    const buffs = added.length ? [...(cur.buffs ?? []).filter((b) => b.until > now0 && b.src !== id), ...added.map((b) => ({ src: id, stat: b.stat, amount: b.amount, until: now0 + b.ms, ...(b.battleOnly ? { battleOnly: true } : {}) }))] : cur.buffs
    if (added.length) { const hours = Math.round(added[0].ms / 360_000) / 10; parts.push(`${added.map((b) => `${STAT_META[b.stat]?.label ?? b.stat} +${b.amount}`).join(' · ')} (${hours >= 1 ? `${hours}시간` : `${Math.round(added[0].ms / 60_000)}분`})`) }
    const healBlocked = battleRef.current && afflictRef.current.healBlock && !(e.cleanse || e.giveCleanse)
    const giveHp = e.giveHp ? e.giveHp.self : 0
    const giveMp = e.giveMp ? e.giveMp.self : 0
    const weakUntil = Math.max(cur.curseUntil > now0 ? cur.curseUntil : 0, e.cureWeak ? 0 : e.weakCap != null ? Math.min(cur.weakUntil || 0, now0 + e.weakCap) : cur.weakUntil || 0)
    const mpGain = (e.mp || 0) + giveMp + (e.mpStats ? e.mpStats.reduce((s, k) => s + Math.max(0, Math.floor(effectiveStats(cur)[k] || 0)), 0) : 0)
    let hp = cur.hp
    if (!healBlocked && (e.hpFull || e.hp || giveHp)) hp = e.hpFull ? cur.hpMax : Math.min(cur.hpMax, cur.hp + (e.hp || 0) + giveHp)
    if (e.hpCost) hp = Math.max(1, hp - e.hpCost)
    // V.01-61 매화의 특수 강화로 혼자 싸우는 중이면 의지력은 판 안의 150에 든다(일행 전투와 같게) — 바깥 의지력은 그대로
    const plumNow = false // V.01-73 매화도 바깥 의지력을 그대로 쓴다(상한만 150)
    const mp = plumNow ? cur.mp : e.mpFull ? cur.mpMax : mpGain ? Math.min(cur.mpMax, cur.mp + mpGain) : cur.mp
    if (plumNow && (e.mpFull || mpGain)) parts.push(e.mpFull ? '매화의 의지력 완전 회복' : `매화의 의지력 +${mpGain}`)
    if (hp !== cur.hp) parts.push(e.hpFull ? '체력 완전 회복' : `체력 ${hp > cur.hp ? '+' : ''}${Math.round(hp - cur.hp)}`)
    if (mp !== cur.mp) parts.push(e.mpFull ? '의지력 완전 회복' : `의지력 +${Math.round(mp - cur.mp)}`)
    const inventory = { ...cur.inventory, [id]: cur.inventory[id] - n }
    if (inventory[id] <= 0) delete inventory[id]
    if (battleRef.current && e.instantKill) parts.push('함께 싸운 모두(나)가 사흘 동안 [저주]') // V.01-53 혼자 써도 일행 전투와 같게
    const next = commit({ ...cur, ...(battleRef.current && e.instantKill ? { curseUntil: Math.max(cur.curseUntil || 0, now0 + 3 * 24 * 3600_000) } : {}), ...(buffs ? { buffs } : {}), inventory, hp, mp, money: e.sellMoney ? (cur.money || 0) + e.sellMoney : cur.money, weakUntil: battleRef.current && e.instantKill ? Math.max(weakUntil || 0, now0 + 3 * 24 * 3600_000) : weakUntil, ...(e.spirit ? { spirit: (cur.spirit || 0) + e.spirit, itemSpirit: (cur.itemSpirit || 0) + e.spirit } : {}) })
    if (e.spirit) parts.push(`영력 +${(next.spirit || 0) - (cur.spirit || 0)}`)
    if (e.timed) { // vD.02 n분 동안의 기운(같은 기운은 센 쪽 · 긴 쪽으로)
      const c1 = playerRef.current, nowT = Date.now(), k = e.timed.kind
      const t0 = c1.timed?.[k], live = t0 && t0.until > nowT ? t0 : null
      const t = { v: Math.max(Number(e.timed.v) || 0, live?.v || 0), until: Math.max(nowT + (Number(e.timed.min) || 0) * 60000, live?.until || 0) }
      const timed = Object.fromEntries(Object.entries(c1.timed ?? {}).filter(([, x]) => x.until > nowT))
      const regenLive = ['hpRegen', 'mpRegen'].some((x) => timed[x]?.until > nowT)
      const isRegen = k === 'hpRegen' || k === 'mpRegen'
      commit({ ...c1, timed: { ...timed, [k]: t }, ...(isRegen && !regenLive ? { timedAt: nowT } : {}) }) // V.01 기운이 처음 들 때부터 센다
      parts.push(`${e.timed.min}분 동안 ${TIMED_LABEL[k]?.(t.v) ?? k}`)
      if (isRegen && !regenLive) regenAt.current = nowT
    }
    if (e.revive) { setReviveOn(true); parts.push('전투불능 시 1회 부활 대기') }
    if (e.boost) { setBoostOn(true); parts.push('나의 다음 행동 피해 2배 (1턴)') }
    if (e.cureAil || e.shortenAil) { // vC.06 몸의 이상을 낫게 하는 물건
      const c0 = playerRef.current
      const cr = e.cureAil ? cureAilments(c0, e.cureAil) : { player: c0, cured: [] }
      const sh = e.shortenAil ? shortenAilments(cr.player, e.shortenAil) : { player: cr.player, hit: [] }
      commit(sh.player)
      if (e.cureAil) parts.push(cr.cured.length ? `${cr.cured.map(ailLabel).join(' · ')} 나았다` : `${e.cureAil.map(ailLabel).join(' · ')}에 걸려 있지 않았다`)
      if (e.shortenAil) parts.push(sh.hit.length ? `${sh.hit.map(ailLabel).join(' · ')} 남은 시간 5분` : `${e.shortenAil.map(ailLabel).join(' · ')}에 걸려 있지 않았다`)
      if (e.ailGuard) { // vD.02 양호실 물품: 20분 동안 다시 걸리지 않는다
        const c1 = playerRef.current, now1 = Date.now()
        const g = Object.fromEntries(Object.entries(c1.ailGuard ?? {}).filter(([, t]) => t > now1))
        for (const a of e.ailGuard) g[a] = now1 + NURSE_GUARD_MIN * 60000
        commit({ ...c1, ailGuard: g }); parts.push(`${e.ailGuard.map(ailLabel).join(' · ')}에 ${NURSE_GUARD_MIN}분 동안 걸리지 않는다`)
      }
    }
    if (e.cureWeak) parts.push('[쇠약] 즉시 회복')
    else if (e.weakCap != null) parts.push('[쇠약] 남은 시간이 1시간으로 줄었다')
    if (e.sellMoney) parts.push(`${e.sellMoney}냥 획득`)
    if (battleRef.current && (touchesBattleState(e) || e.giveCleanse || e.enemyVulnerability || e.instantKill || (plumNow && (e.mpFull || mpGain)))) setSoloItemFx({ seq: Date.now() + Math.random(), name: item.name, effect: { enemyHit: e.enemyHit, drainSpirit: e.drainSpirit, reveal: e.reveal, charms: e.charms, cleanse: e.cleanse || e.giveCleanse, dmgCut: e.dmgCut, enemyVulnerability: e.enemyVulnerability, instantKill: e.instantKill, ...(plumNow ? { plumMp: mpGain, plumMpFull: !!e.mpFull } : {}) } })
    if (battleRef.current) setBattleUsedItems((arr) => (arr.includes(id) ? arr : [...arr, id]))
    bump('itemsUsed')
    if (roll(perkV('itemSave'))) { const c = playerRef.current; commit({ ...c, inventory: { ...c.inventory, [id]: (c.inventory?.[id] || 0) + 1 } }); addLog(`칭호의 기능: ${item.name}을(를) 아껴 썼다. (줄지 않음)`) }
    addLog(`${item.name}${n > 1 ? ` ${n}개` : ''}을(를) 사용했다. (${parts.length ? parts.join(' · ') : item.effectText})`)
  }

  // ───── 탐사(본관 · 별관 · 뒷산 · 사당) — 초록동색과 같은 처리. 퀘스트만 뺐다. ─────
  const investigate = (floor, area, text) => { interruptAll('새 동작을 시작해'); addLog(`본관 탐사 · ${floor} ${area}: ${text}`) }
  const investigateShrine = (area, label, text) => { interruptAll('새 동작을 시작해'); addLog(`사당 탐사 · ${area} ${label}: ${text}`) }
  globalThis.__BRY_INSPECT = { can: (id) => !!globalThis.BiryeongQuest?.inspectable?.(baseIdOf(id)), run: (id) => bridge.quest('inspect', baseIdOf(id)) }
  // vD.04 탐사 지점을 볼 때마다 [누군가 잃어버린~] 다섯 가지 중 하나를 줍는다 — V.01 안목(보정 포함) 1 → 1%, 40 → 10%
  const lostFind = (key) => {
    const ins = (effectiveStats(playerRef.current) || playerRef.current?.stats || {}).insight
    if (Math.random() >= lostFindChance(ins)) return
    const id = LOST_FIND_ITEMS[Math.floor(Math.random() * LOST_FIND_ITEMS.length)]
    const cur = playerRef.current; if (!cur || !itemOf(id)) return
    if (!canAddInventory(cur.inventory, { [id]: 1 })) { addLog(`발치에 [${itemOf(id).name}]이(가) 떨어져 있었지만, 소지품이 가득 차 줍지 못했다.`); return }
    commit({ ...cur, inventory: { ...cur.inventory, [id]: (cur.inventory?.[id] || 0) + 1 } })
    addLog(`탐사 중 발에 무언가가 채였다. [${itemOf(id).name}]을(를) 주웠다.`)
    bridge.toast('분실물', `[${itemOf(id).name}]을(를) 주웠다.`)
    void key
  }
  const cafeStory = () => { commit(bumpDaily(playerRef.current, 'story')); bridge.quest('story', 'cafeteria') } // V.01-73 급식실에 사연을 투고했다
  const visitSpot = (key) => { bridge.quest('visit', key); collect('spots', key); countsRef.current = { ...countsRef.current, lastSpot: key }; schedule(); const seenWeek = playerRef.current.weekly?.exploreVisited?.[key]; let next = markWeeklySet(playerRef.current, 'exploreVisited', key); if (!(playerRef.current.daily?.visitSet ?? {})[key]) { const d0 = ensureDaily(next); next = { ...d0, daily: { ...d0.daily, visits: (d0.daily.visits || 0) + 1, visitSet: { ...(d0.daily.visitSet ?? {}), [key]: true } } } } void seenWeek; next = npcEvent(next, 'visit', key); if (next !== playerRef.current) commit(next); lostFind(key) } // vC.06 오늘의 할일: 서로 다른 탐사 지점 수
  const lockerMove = (mode, grade, id, n) => {
    const cur = playerRef.current
    const r = mode === 'in' ? deposit(cur, grade, id, n) : withdraw(cur, grade, id, n)
    if (r.error) return r
    commit(r.player); bump('lockerUses')
    addLog(`${grade}학년 물품보관함에 ${itemOf(id)?.name} ${n}개를 ${mode === 'in' ? '맡겼다' : '꺼냈다'}.`)
    return {}
  }
  const lockerOpen = (grade) => {
    const cur = playerRef.current
    if (cur.gymwearGiven) return
    const box = cur.lockers?.[grade] ?? {}
    commit({ ...cur, gymwearGiven: true, lockers: { ...(cur.lockers ?? {}), [grade]: { ...box, gymwear: (box.gymwear || 0) + 1 } } })
    addLog(`${grade}학년 물품보관함 안에서 [${itemOf('gymwear')?.name ?? '무복'}] 한 벌을 발견했다.`)
  }
  const exploreAct = (kind, payload = {}) => {
    const cur = playerRef.current
    const now = Date.now()
    let r
    if (kind === 'waitStart') r = startExploreWait(cur, payload.key, payload.minutes, now)
    else if (kind === 'waitClaim') r = claimExploreWait(cur, payload.key, now)
    else if (kind === 'spendMp') r = spendExploreMp(cur, payload.amount)
    else if (kind === 'goblinPlay') r = goblinPlay(cur, payload, effectiveStats(cur), now)
    else if (kind === 'ricePouch') r = openRicePouches(cur)
    else if (kind === 'shrineSign') r = readShrineSign(cur, cur.stats)
    else if (kind === 'lockerSneak') r = sneakLocker(cur)
    else return { error: '아직 이어지지 않은 행동이다.' }
    if (r.error) return r
    if (kind !== 'shrineSign' && kind !== 'waitClaim') interruptAll('새 동작을 시작해')
    if (r.player && r.player !== cur) commit(syncCodex(r.player))
    if (kind === 'waitStart') addLog(`${payload.label ?? '탐사'}: ${payload.minutes}분을 기다리기 시작했다.`)
    if (kind === 'spendMp') addLog(`의지력 ${payload.amount}을(를) 써서 곧바로 ${payload.reason ?? '시도'}.`)
    if (kind === 'goblinPlay') { bump('goblinPlays'); if (r.win) bump('goblinWins'); addLog(`도깨비들과 ${GOBLIN_GAMES.find((g) => g.id === payload.game)?.name ?? '놀이'} — ${r.win ? '승리' : '패배'}. (${r.notice})`) }
    if (kind === 'ricePouch') addLog(ricePouchText(r.pouches, r.grains))
    if (kind === 'lockerSneak') bump('lockerSneaks') // V.01 「도둑이야」: 잃어버린 열쇠로 다른 학년 보관함을 연 횟수
    if (kind === 'lockerSneak') addLog(`${payload.grade ?? '다른'}학년 물품보관소를 몰래 열어 [${itemOf('someones-bag')?.name ?? '누군가의 가방'}]을 챙겼다. 열쇠는 부러져 사라졌다.`)
    if (kind === 'shrineSign') bridge.quest('shrineSign', 1)
    if (kind === 'shrineSign' && r.first) { bump('shrineSign'); addLog('사당 표지판 아래의 글자를 읽었다. [사당 탐사]가 열렸다.') }
    return r
  }
  const holjjak = (bet, slots, slotIndex) => {
    if (battleRef.current) return { error: '전투 중이다.' }
    const r = playHoljjakGame(playerRef.current, bet, slots, slotIndex, admin)
    if (r.error) return r
    commit(r.player); bump('holjjak')
    addLog(`오광 뽑기 : 참여비 ${r.bet}냥 → ${r.picked.month}월 광 → ${r.payout}냥 (${r.delta >= 0 ? `+${r.delta}` : r.delta}냥)`)
    return r
  }

  // ───── 동아리 (가입 정보는 저장 기록에 담겨 서버로 간다 — 멤버 목록은 서버가 모아 준다 · vD.02.1) ─────
  const [club, setClub] = useState(() => first.counts?.club ?? null)
  globalThis.BiryeongPlayGrade = () => playerRef.current?.grade ?? profileGrade(first.profile) // vD.02.3 동아리 신청서가 본다
  // V.01 탈퇴 신청 뒤 24시간이 지났으면 동아리에서 뺀다
  const settleClub = () => {
    const c = countsRef.current.club
    if (c && leaveDone(c)) {
      countsRef.current = { ...countsRef.current, club: null, clubLeftAt: Date.now(), clubLast: c.id }
      setClub(null); persist(); addLog(`${clubOf(c.id)?.name ?? '동아리'}에서 탈퇴했다.`)
      try { globalThis.BiryeongAuth?.pushSave?.() } catch { /* 다음 저장 때 */ }
    }
    return countsRef.current.club ?? null
  }
  const leaveClub = () => {
    const c = settleClub(); if (!c) return { error: '가입한 동아리가 없다.' }
    if (c.leaveAt) return { error: '이미 탈퇴를 신청했다.' }
    const next = { ...c, leaveAt: Date.now() }
    countsRef.current = { ...countsRef.current, club: next }; setClub(next); persist()
    try { globalThis.BiryeongAuth?.pushSave?.() } catch { /* 다음 저장 때 */ }
    addLog(`${clubOf(c.id)?.name ?? '동아리'} 탈퇴를 신청했다. 24시간 뒤에 처리된다. (그동안 할일은 채울 수 있지만 보상은 받을 수 없다)`)
    return { ok: true }
  }
  const cancelLeave = () => {
    const c = settleClub(); if (!c?.leaveAt) return { error: '탈퇴 신청이 없다.' }
    const { leaveAt: _l, ...rest } = c
    countsRef.current = { ...countsRef.current, club: rest }; setClub(rest); persist()
    try { globalThis.BiryeongAuth?.pushSave?.() } catch { /* 다음 저장 때 */ }
    addLog(`${clubOf(c.id)?.name ?? '동아리'} 탈퇴 신청을 거두었다.`)
    return { ok: true }
  }
  const hideHope = async (username, hide = true) => { // V.01 관리자: 멤버 목록의 한마디(포부)를 지운다
    const A = globalThis.BiryeongAuth
    if (!admin || !A?.call) return { error: '관리자만 할 수 있다.' }
    try { const r = await A.call('bry_admin_club_hide_hope', { p_username: username, p_hide: hide }); return r?.ok ? { ok: true } : { error: r?.error || '지우지 못했다.' } } catch (e) { return { error: e?.message || '지우지 못했다.' } }
  }
  globalThis.BiryeongClubX = () => ({ leave: leaveClub, cancelLeave, state: () => clubState(settleClub()), waitText, isAdmin: !!admin, hideHope })
  const applyClub = async (clubId, name, grade0, age, hope) => {
    const grade = playerRef.current?.grade ?? profileGrade(first.profile) ?? grade0 // vD.02.3 학년은 프로필 학년으로 못 박는다
    if (settleClub()) return { error: 'already-in-club' }
    const now = Date.now(), rejoin = (countsRef.current.clubJoins || 0) > 0 || !!countsRef.current.clubLeftAt
    const mine = { id: clubId, name, grade, age, hope, joinedAt: now, ...(rejoin ? { activeAt: now + CLUB_WAIT_MS } : {}) } // V.01 재가입은 24시간 뒤에 정식 멤버
    countsRef.current = { ...countsRef.current, club: mine, clubJoins: (countsRef.current.clubJoins || 0) + 1 }
    setClub(mine); persist()
    try { globalThis.BiryeongAuth?.pushSave?.() } catch { /* 다음 저장 때 */ } // vD.02.1 가입하자마자 서버에도(멤버 목록에 바로 보이게)
    addLog(rejoin ? `${clubOf(clubId)?.name ?? '동아리'}에 다시 가입 신청서를 냈다. 24시간 뒤에 정식 멤버가 된다. (그동안 할일은 채울 수 있지만 보상은 받을 수 없다)` : `${clubOf(clubId)?.name ?? '동아리'}에 가입 신청서를 냈다. 가입 완료.`)
    return { ok: true, rejoin }
  }
  // vD.02.1 멤버 목록은 서버(모두의 저장 기록)에서 — 닿지 않으면 이 브라우저의 내 가입 정보만
  const fetchClubMembers = async (clubId) => {
    const A = globalThis.BiryeongAuth
    if (A?.call && A.token?.()) {
      try { persist(); await A.pushSave?.() } catch { /* 저장은 다음 기회에 */ }
      try { const r = await A.call('bry_club_members', { p_club: clubId }); if (r?.ok) return r } catch { /* 아래로 */ }
    }
    return ({ ok: true, members: countsRef.current.club?.id === clubId ? [{ id: 'me', name: countsRef.current.club.name, grade: countsRef.current.club.grade, age: countsRef.current.club.age, hope: countsRef.current.club.hope, joinedAt: countsRef.current.club.joinedAt }] : [] })
  }

  // ───── 관리자 (관리자 도구의 '내 수치 고치기' · 아이템 지급) ─────
  const adminApply = (v) => {
    if (!admin) return false
    let next = { ...playerRef.current, stats: { ...playerRef.current.stats, ...(v.stats ?? {}) } }
    for (const k of ['hpMax', 'mpMax', 'hp', 'mp', 'spirit', 'money']) if (Number.isFinite(v[k])) next[k] = v[k]
    next.spirit = Math.min(SPIRIT_MAX, Math.max(0, next.spirit)); next.hp = Math.min(next.hpMax, Math.max(1, next.hp)); next.mp = Math.min(next.mpMax, Math.max(0, next.mp))
    if (v.clearWeak) { const { weakUntil: _w, curseUntil: _c, ...rest } = next; next = rest }
    if (v.acquirePsychic) next = acquirePsychic(next, v.acquirePsychic)
    commit(next); addLog('관리자 도구로 수치를 조정했다.'); persist()
    return true
  }
  const adminGive = (id, n = 1) => {
    if (!admin || !itemOf(id)) return false
    const cur = playerRef.current
    const count = Math.max(1, Math.min(999, Math.floor(n) || 1))
    commit(syncCodex(itemOf(id).slot === 'weapon' && !itemOf(id).inst ? giveWeapon(cur, id).player : { ...cur, inventory: { ...cur.inventory, [id]: (cur.inventory?.[id] || 0) + count } }))
    addLog(`관리자 도구로 [${itemOf(id).name}]을(를) 지급했다.`); persist()
    return true
  }

  // ───── 이야기 전투(퀘스트): 메인 화면의 quest.js 가 상대를 정해 부른다. 어느 페이지에서나 뜬다. ─────
  // 바탕은 추가전투 도감의 같은 단계 '혼자 상대'의 수치. 그 위에 보스 고유 패턴(storyBoss.js)을 얹는다.
  // 이기면 전리품을 받고 그 전리품으로 만드는 제작법이 열린다. 져도 쇠약은 남지 않는다. 끝나면 biryeong:quest(storyBattle) 로 알린다.
  const [storyFight, setStoryFight] = useState(null)
  // vD.06.1 배경음악: 전투가 열리면 일반 전투 곡 · 보스(보관고 보스 · 패턴이 있는 이야기 상대)면 보스 곡. 끝나면 커뮤 곡이 이어진다.
  useEffect(() => {
    const boss = (e) => !!(e && (e.boss || STORY_FOES[e.story?.key]?.pattern))
    const mode = storyFight ? (boss(storyFight.enemy) ? 'boss' : 'battle') : battleActive ? (boss(soloFoeRef.current) ? 'boss' : 'battle') : null
    try { globalThis.BiryeongBgm?.battle?.(mode) } catch { /* 음악 없이 */ }
  }, [storyFight, battleActive])
  const storyBattle = ({ key, tier, i = 0, name, blurb, ctx = {} }) => {
    if (battleRef.current || playerRef.current.sleeping || playerRef.current.training) { notify('지금은 싸울 수 없다. (잠 · 수련 · 다른 전투 중)'); return false }
    if ((globalThis.BiryeongParty?.room?.members?.length || 0) > 3) { notify('현재 인원으로는 전투를 진행할 수 없습니다.'); return false } // V.01-52 본편 이야기 전투는 3인 정원
    const pool = BESTIARY_ENEMIES.filter((e) => e.tier === tier && !e.boss && (e.partySize ?? 1) <= 1)
    const base = pool[Math.min(i, pool.length - 1)] ?? BESTIARY_ENEMIES.find((e) => e.tier === tier)
    if (!base) return false
    // vD.01 죽음을 들은 자: 흐린 영정 조각을 손에 쥐고 들어간다(없으면 이때 받는다) — 싸움에서 [보인다]로 쓴다
    if (key === 'heard' && !((playerRef.current.inventory ?? {})['st-portrait'] > 0) && itemOf('st-portrait')) {
      const cur = playerRef.current
      commit({ ...cur, inventory: { ...cur.inventory, 'st-portrait': 1 } })
      addLog('서울 다세대 주택에서 주운 흐린 영정 조각을 손에 쥐었다. 「죽음을 들은 자」에게 보여 줄 수 있다.')
    }
    const inv = playerRef.current.inventory ?? {}
    const has = Object.fromEntries(STORY_ITEMS.filter((it) => inv[it.id] > 0).map((it) => [it.id, true]))
    beginVitals()
    setStoryFight({ key, stage: ctx.stage || '', enemy: makeStoryEnemy(base, { key, name, blurb }, { ...ctx, has }), size: storySize(key), npcUsed: !!ctx.npcUsed, first: ctx.first !== false })
    return true
  }
  // vC.06 1인 · 다인: STORY_FOES[key].size, 없으면 패턴이 있는 상대(보스)는 다인, 없는 상대는 1인
  const storySize = () => 3 // vD.02.4 본편 이야기 전투는 모두 3인(빈자리는 연호수 · 윤진서)
  /** vC.07.3 일행 전투: 도깨비들의 터 일행끼리 추가전투 · 실습 상대와 함께 싸운다(StoryParty 의 파티 방식을 그대로 쓴다) */
  const roomFight = (enemyId, join = null) => {
    if (!join && globalThis.BiryeongParty && globalThis.BiryeongParty.isLeader === false) { notify('일행 전투는 파티장만 열 수 있다.'); return } // vD.02
    if (battleRef.current || playerRef.current.sleeping || playerRef.current.training || playerRef.current.slowFight) { notify('지금은 싸울 수 없다. (잠 · 수련 · 느린 싸움 · 다른 전투 중)'); return false }
    const room = globalThis.BiryeongParty?.room
    if (!room?.id) { notify('일행이 없다. [접속자 확인하기]에서 초대해 일행을 만든다.'); return false }
    const enemy = enemyById(enemyId)
    if (!enemy) { notify('그 상대를 찾지 못했다.'); return false }
    // V.01-52 일행은 4명까지지만 전투 정원은 상대마다 다르다: 「다인 전투」 상대는 그 인원(2 · 3), 보스는 3, 나머지 일행 전투는 4
    const cap = (enemy.partySize ?? 1) > 1 ? enemy.partySize : enemy.boss ? 3 : 4
    if (!join && (room.members?.length || 0) > cap) { notify('현재 인원으로는 전투를 진행할 수 없습니다.'); return false }
    beginVitals()
    { const c0 = playerRef.current; commit({ ...c0, seen: { ...(c0.seen ?? {}), [enemy.id]: (c0.seen?.[enemy.id] || 0) + 1 } }) } // V.01-47 단체 전투 요괴도 적 도감에 오른다
    setStoryFight({ key: enemy.id, stage: `room:${room.id}`, enemy: { ...enemy }, size: 4, mode: 'room', join, npcUsed: true, first: false })
    return true
  }
  /** vC.06 돕는 선배: 이미 깬 다인 전투의 다른 학생 파티에 다시 들어간다(영력 · 최초 보상 없음, 냥 2배) */
  const storyHelp = ({ key, tier, i = 0, name, blurb, partyId, stage, ctx = {} }) => {
    if (battleRef.current || playerRef.current.sleeping || playerRef.current.training) { notify('지금은 싸울 수 없다. (잠 · 수련 · 다른 전투 중)'); return false }
    if (storySize(key) <= 1) return false
    const pool = BESTIARY_ENEMIES.filter((e) => e.tier === tier && !e.boss && (e.partySize ?? 1) <= 1)
    const base = pool[Math.min(i, pool.length - 1)] ?? BESTIARY_ENEMIES.find((e) => e.tier === tier)
    if (!base) return false
    beginVitals()
    setStoryFight({ key, stage: stage || '', enemy: makeStoryEnemy(base, { key, name, blurb }, { ...ctx, has: {} }), size: 3, helper: { partyId }, first: false, npcUsed: true })
    return true
  }
  /** 본편 제작법을 연다. 새로 연 것의 [{ id, name }] */
  const unlockRecipes = (ids = []) => {
    const cur = playerRef.current
    const fresh = ids.filter((id) => STORY_RECIPES.some((r) => r.id === id) && !cur.storyRecipes?.[id])
    if (!fresh.length) return []
    commit({ ...cur, storyRecipes: { ...(cur.storyRecipes ?? {}), ...Object.fromEntries(fresh.map((id) => [id, Date.now()])) } })
    const out = fresh.map((id) => ({ id, name: itemOf(STORY_RECIPES.find((r) => r.id === id).result)?.name ?? id }))
    out.forEach((r) => addLog(`새 제작법 「${r.name}」을(를) 배웠다. (${STORY_RECIPES.find((x) => x.id === r.id).place === 'K' ? '조리실' : '공작소'})`))
    return out
  }
  // V.01-67 다인 전투(나 말고 한 명 이상)를 끝까지 치르면 이기든 지든 12%로 근육통. 물러났거나 시작 전에 나간 것은 뺀다.
  const finishStoryBattle = (result) => {
    const fought = !!storyFight && !!result.party && (result.members || 0) > 1 && !result.fled && !result.cancelled
    finishStoryBattleCore(result)
    if (!fought) return
    const ea = effortAilment(playerRef.current)
    if (ea.got.length) { commit(ea.player); gotText(ea.got, ea.player).forEach(addLog); persist() }
  }
  const finishStoryBattleCore = (result) => {
    clearBattleBuffs() // V.01-53
    const fight = storyFight
    setStoryFight(null)
    if (!fight) return
    const enemy = result.enemy ?? fight.enemy
    const calm = !!enemy?.calmed
    let drop = null, recipes = []
    if (result.cancelled) { persist(); return } // 고르는 창에서 물러났다 — 아무 일도 없었다
    { // vC.07.6 일행 전투가 끝나면: 부활 · 마이쭈 대기는 이 전투로 끝, 끊어진 기합의 띠 · 고독의 저주를 내 몸에도 남긴다
      setReviveOn(false); setBoostOn(false)
      if (result.mb?.headbandUsed) breakHeadband()
      const cu = Number(result.mb?.curseUntil) || 0, cur = playerRef.current
      if (cu > (cur.curseUntil || 0)) commit({ ...cur, curseUntil: cu, weakUntil: Math.max(cur.weakUntil || 0, cu) })
    }
    if (fight.mode === 'room') { // vC.07.3 일행 전투: 보상 · 패배는 혼자 싸울 때와 같다(각자)
      const cur = playerRef.current
      commit({ ...cur, hp: Math.max(result.win ? 1 : 0, Math.min(cur.hpMax, Math.round(result.hp ?? cur.hp))), mp: plumMp(cur, result.mp) })
      finishBattle({ win: !!result.win, fled: !!result.fled, enemy: enemyById(fight.key) ?? fight.enemy, godok: !!result.godok })
      persist(); return
    }
    if (fight.helper) { // vC.06 돕는 선배: 영력 · 전리품 · 진도 없음, 이기면 냥 2배. 져도 쇠약은 없다.
      const cur = playerRef.current
      let p = { ...cur, hp: Math.max(1, Math.min(cur.hpMax, Math.round(result.hp ?? cur.hp))), mp: plumMp(cur, result.mp) }
      if (result.win) {
        const money = 2 * Math.max(1, Math.round(enemy.reward ?? fight.enemy.reward ?? 10))
        p = pineRestore(npcEvent(bumpDaily(bumpWeekly({ ...p, money: (p.money || 0) + money }, 'wins'), 'wins'), 'win'), true)
        commit(p); bump('storyHelps'); addLog(`돕는 선배로 ${enemy.name}을(를) 함께 쓰러뜨렸다. 돈 +${money}냥 (재참여 · 2배). 영력과 최초 보상은 없다.`)
      } else { commit({ ...p, hp: Math.max(Math.ceil(cur.hpMax * 0.3), p.hp) }); if (result.fled) bump('fled') // V.01-47 칭호 「삼십육계 한량」: 어느 전투에서 물러나도 센다
        addLog(result.fled ? `돕던 전투에서 물러났다.` : `돕던 전투에서 쓰러졌다. 이야기 전투라 쇠약은 남지 않았다.`) }
      persist(); bridge.quest('storyHelp', { key: fight.key, win: !!result.win, name: enemy?.name })
      return
    }
    if (result.spiritStolen > 0) stealSpirit(result.spiritStolen) // vC.01 일행 전투에서 영능력으로 앗아온 영력
    if (result.win) {
      finishBattle({ ...result, enemy, story: { first: fight.first !== false } })
      if (result.party) { const cur = playerRef.current; commit(pineRestore({ ...cur, hp: Math.max(1, Math.min(cur.hpMax, Math.round(result.hp ?? cur.hp))), mp: plumMp(cur, result.mp) }, true)) }
      const d = fight.first === false ? null : dropOf(fight.key) // vC.06 최초 보상은 한 번만
      if (d && itemOf(d[0])) {
        const cur = playerRef.current
        commit({ ...cur, inventory: { ...cur.inventory, [d[0]]: (cur.inventory?.[d[0]] || 0) + d[1] } })
        drop = { id: d[0], n: d[1], name: itemOf(d[0]).name }
        addLog(`전리품: ${drop.name}${d[1] > 1 ? ` ×${d[1]}` : ''}을(를) 얻었다.`)
      }
      recipes = unlockRecipes(bossRecipes(fight.key).map((r) => r.id))
      if (STORY_FOES[fight.key]?.pattern) bump('storyBossWins')
    } else if (result.fled) {
      bump('fled') // V.01-47
      addLog(`${enemy.name}에게서 물러났다. (이야기 전투는 언제든 다시 할 수 있다)`)
    } else {
      // 이야기 전투는 져도 쇠약 · 영력 손실이 없다. 체력만 바닥에서 조금 추스른다.
      const cur = playerRef.current
      commit({ ...cur, hp: Math.max(Math.ceil(cur.hpMax * 0.3), Math.ceil(result.hp || 0), 1) })
      bump('losses')
      addLog(`${enemy.name}에게 쓰러졌다. 이야기 전투라 쇠약은 남지 않았다. 몸을 추스르고 다시 도전하자.`)
    }
    persist()
    bridge.quest('storyBattle', { key: fight.key, win: !!result.win, fled: !!result.fled, calm, drop, recipes, name: enemy?.name, withNpc: !!result.withNpc })
  }
  /** vC.07.6 보스 전투 슬롯(아이템 3개 · 영능력 2개 조합) 저장 */
  const saveBossSlot = (i, items, psychics) => { commit(__saveBossSlot(playerRef.current, i, items, psychics)); persist() }
  /** 3인 전투에서 쓴 아이템 하나를 소지품에서 뺀다 */
  // V.01-61 일행 전투에서 쓴 아이템도 판 밖의 효과(시간 기운 · 몸의 이상 · 쇠약 · 영력)는 혼자 쓸 때와 똑같이 내 기록에 남긴다.
  //   체력 · 의지력 · 이 전투의 스탯은 일행 판(mbattle)이 맡고, 끝나면 판의 값으로 돌아온다.
  const itemOutside = (cur, e) => {
    const now0 = Date.now(), parts = [], added = []
    if (e.buff) added.push({ stat: e.buff.stat, amount: e.buff.amount, ms: e.buff.hours * 3600_000 })
    for (const b of e.buffs ?? []) added.push({ stat: b.stat, amount: b.amount, ms: b.hours * 3600_000 })
    if (e.buffAll) for (const k of STAT_KEYS) added.push({ stat: k, amount: e.buffAll.amount, ms: e.buffAll.hours * 3600_000 })
    if (e.randomBuff) { const pool = [...STAT_KEYS]; for (let i = 0; i < e.randomBuff.count && pool.length; i++) added.push({ stat: pool.splice(Math.floor(Math.random() * pool.length), 1)[0], amount: e.randomBuff.amount, ms: e.randomBuff.hours * 3600_000 }) }
    let p = cur
    if (added.length) { p = { ...p, buffs: [...(p.buffs ?? []).filter((b) => b.until > now0), ...added.map((b) => ({ src: 'party-item', stat: b.stat, amount: b.amount, until: now0 + b.ms }))] }; parts.push(added.map((b) => `${STAT_META[b.stat]?.label ?? b.stat} +${b.amount}`).join(' · ')) }
    if (e.cureWeak) { p = { ...p, weakUntil: p.curseUntil > now0 ? p.curseUntil : 0 }; parts.push('[쇠약] 회복') }
    else if (e.weakCap != null && (p.weakUntil || 0) > now0) { p = { ...p, weakUntil: Math.max(p.curseUntil > now0 ? p.curseUntil : 0, Math.min(p.weakUntil, now0 + e.weakCap)) }; parts.push('[쇠약] 남은 시간이 줄었다') }
    if (e.spirit) { p = { ...p, spirit: (p.spirit || 0) + e.spirit, itemSpirit: (p.itemSpirit || 0) + e.spirit }; parts.push(`영력 +${e.spirit}`) }
    if (e.cureAil) { const r = cureAilments(p, e.cureAil); p = r.player; if (r.cured.length) parts.push(`${r.cured.map(ailLabel).join(' · ')} 나았다`) }
    if (e.shortenAil) { const r = shortenAilments(p, e.shortenAil); p = r.player }
    if (e.ailGuard) { const g = Object.fromEntries(Object.entries(p.ailGuard ?? {}).filter(([, t]) => t > now0)); for (const x of e.ailGuard) g[x] = now0 + NURSE_GUARD_MIN * 60000; p = { ...p, ailGuard: g } }
    if (e.timed) { const k = e.timed.kind, t0 = p.timed?.[k], live = t0 && t0.until > now0 ? t0 : null; p = { ...p, timed: { ...Object.fromEntries(Object.entries(p.timed ?? {}).filter(([, x]) => x.until > now0)), [k]: { v: Math.max(Number(e.timed.v) || 0, live?.v || 0), until: Math.max(now0 + (Number(e.timed.min) || 0) * 60000, live?.until || 0) } } }; parts.push(`${e.timed.min}분 동안 ${TIMED_LABEL[k]?.(e.timed.v) ?? k}`) }
    return { player: p, parts }
  }
  const spendItem = (id, self = true) => { const cur = playerRef.current; const n = cur.inventory?.[id] || 0; if (n <= 0) return false; const inventory = { ...cur.inventory }; if (n <= 1) delete inventory[id]; else inventory[id] = n - 1; const o = self ? itemOutside({ ...cur, inventory }, itemOf(id)?.effect ?? {}) : { player: { ...cur, inventory }, parts: [] }; commit(o.player); addLog(`[${itemOf(id)?.name ?? id}]을(를) 썼다.${o.parts.length ? ` (${o.parts.join(' · ')})` : ''}`); return true }
  const spendMp = (amount) => { const cur = playerRef.current; if ((cur.mp || 0) < amount) return false; commit({ ...cur, mp: cur.mp - amount }); return true }

  /** Battle · HuntBattleModal 에 그대로 넘기는 props */
  const battleProps = player && {
    stats: effStats, baseAggression: player.stats?.aggression, mp: player.mp, hp: player.hp, hpMax: player.hpMax,
    seen: player.seen, specials: player.specials, psychics: player.psychics ?? [], curseUntil: player.curseUntil || 0,
    rewardLeft: Math.max(0, GYM_DAILY_REWARDS - gymToday(player).wins),
    onStart: startBattle, onHp: changeHp, onMp: changeMp, onLog: addLogs, onDown: (...a) => { battleDownedRef.current = true; downed(...a) },
    onScan: () => { battleScannedRef.current = true }, onSpecialSeen: seeSpecial,
    reviveOn, onReviveUsed: () => setReviveOn(false), headbandOn: trinketFx(player) === 'headband', onHeadbandUsed: breakHeadband,
    boostOn, onBoostUsed: () => setBoostOn(false), onActive, usedItems: battleUsedItems, itemFx: soloItemFx,
    onSpotItems: () => {}, onOpenItems: () => setInvOpen(true), onGiveItem: giveItem, onAfflict,
    slowFight: player.slowFight, onStartSlow: startSlowFightAction, onStopSlow: endSlowFight,
    tutorialDone: player.tutorialDone, tutorialRewardTaken: player.tutorialRewardTaken, onTutorialDone, onClaimTutorialReward, onTutorialActive,
  }

  /** 메인 화면(스토리 퀘스트 보상 등)이 주는 것. */
  // vC.07.5 관리자가 고친 상태(서버 우편함으로 온다): 육조 스탯 · 체력 · 의지력 · 영력 · 쇠약 · 몸의 이상
  const adminEdit = (e = {}, by = '관리자') => {
    const cur = playerRef.current
    if (!cur || !e || typeof e !== 'object') return false
    const now = Date.now(), out = []
    let p = { ...cur }
    const num = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null }
    if (e.stats && typeof e.stats === 'object') {
      const st = { ...p.stats }
      for (const k of STAT_KEYS) { const v = num(e.stats[k], 1, 99); if (v != null && v !== Math.floor(st[k] || 0)) { out.push(`${STAT_META[k]?.label ?? k} ${Math.floor(st[k] || 0)}→${v}`); st[k] = v } }
      p.stats = st
    }
    const hpMax = num(e.hpMax, 1, 999); if (hpMax != null && hpMax !== p.hpMax) { out.push(`최대 체력 ${p.hpMax}→${hpMax}`); p.hpMax = hpMax }
    const mpMax = num(e.mpMax, 1, 999); if (mpMax != null && mpMax !== p.mpMax) { out.push(`최대 의지력 ${p.mpMax}→${mpMax}`); p.mpMax = mpMax }
    const hp = num(e.hp, 0, p.hpMax); if (hp != null && hp !== Math.floor(p.hp)) { out.push(`체력 ${Math.floor(p.hp)}→${hp}`); p.hp = hp }
    const mp = num(e.mp, 0, p.mpMax); if (mp != null && mp !== Math.floor(p.mp)) { out.push(`의지력 ${Math.floor(p.mp)}→${mp}`); p.mp = mp }
    const sp = num(e.spirit, 0, 99999); if (sp != null && sp !== Math.floor(p.spirit || 0)) { out.push(`영력 ${Math.floor(p.spirit || 0)}→${sp}`); p.spirit = sp }
    if (e.weak === 'clear' && (p.weakUntil > now || p.curseUntil > now)) { p.weakUntil = 0; p.curseUntil = 0; out.push('[쇠약] 풀림') }
    else if (Number(e.weak) > 0) { p.weakUntil = now + Math.min(240, Number(e.weak)) * 3600000; out.push(`[쇠약] ${Number(e.weak)}시간`) }
    const ail = e.ailments && typeof e.ailments === 'object' ? e.ailments : null
    if (ail) {
      const m = Object.fromEntries(Object.entries(p.ailments ?? {}).filter(([, v]) => v && v.until > now))
      for (const id of ail.clear === 'all' ? Object.keys(m) : Array.isArray(ail.clear) ? ail.clear : []) if (m[id]) { delete m[id]; out.push(`[${AIL[id]?.name ?? id}] 풀림`) }
      for (const [id, v] of Object.entries(ail.set ?? {})) {
        const d = AIL[id]; if (!d) continue
        const minutes = num(v?.minutes, 1, 24 * 60) ?? d.minutes, stack = num(v?.stack, 1, d.max) ?? 1
        m[id] = { until: now + minutes * 60000, stack }; out.push(`[${d.name}${d.max > 1 ? ` ${stack}겹` : ''}] ${minutes}분`)
      }
      p.ailments = m
    }
    // 영능력 하사 · 회수
    const pName = (id) => { const x = PSYCHICS.find((y) => y.id === id); return x?.label ?? x?.name ?? id }
    for (const id of Array.isArray(e.psychicsAdd) ? e.psychicsAdd : []) if (PSYCHICS.some((x) => x.id === id) && !(p.psychics ?? []).includes(id)) { p = acquirePsychic(p, id); out.push(`영능력 《${pName(id)}》 받음`) }
    for (const id of Array.isArray(e.psychicsRemove) ? e.psychicsRemove : []) if ((p.psychics ?? []).includes(id)) { p = { ...p, psychics: p.psychics.filter((x) => x !== id) }; out.push(`영능력 《${pName(id)}》 거둠`) }
    if (!out.length) return true
    commit(p); persist()
    addLog(`${by}이(가) 상태를 고쳤다: ${out.join(' · ')}`)
    return out
  }
  // V.01-43 강화한 무구를 선물 · 벼룩시장으로 주고받는다: 무구 한 벌 = { base, enh, special } 꾸러미
  const cleanWeaponPack = (w) => {
    const base = String(w?.base || '')
    if (!itemOf(base) || itemOf(base).slot !== 'weapon' || base.includes('#')) return null
    const enh = {}
    let total = 0
    for (const k of ENH_STATS) { const v = Math.max(0, Math.min(ENH_MAX, Math.floor(Number(w?.enh?.[k]) || 0))); if (v && total + v <= ENH_MAX) { enh[k] = v; total += v } }
    const special = SPECIAL_ENHANCEMENTS.some((s) => s.id === w?.special) ? w.special : null
    return { base, enh, special }
  }
  const weaponPackLabel = (w) => {
    const c = cleanWeaponPack(w); if (!c) return '무구'
    const total = Object.values(c.enh).reduce((a, b) => a + b, 0)
    const sp = c.special ? SPECIAL_ENHANCEMENTS.find((s) => s.id === c.special) : null
    return `${sp ? `${sp.title} ` : ''}${itemOf(c.base).name}${total ? ` +${total}` : ''}`
  }
  const weaponPackDetail = (w) => {
    const c = cleanWeaponPack(w); if (!c) return ''
    return [Object.entries(c.enh).map(([k, v]) => `${STAT_META[k]?.label ?? k} +${v}`).join(' · '), c.special ? `특수 강화: ${String(SPECIAL_ENHANCEMENTS.find((s) => s.id === c.special)?.title ?? c.special).replace(/의$/, '')}` : ''].filter(Boolean).join(' / ') || '강화 없음'
  }
  /** 보낼 수 있는 무구: 소지품에 있고, 착용하지 않았고, 유품 무구가 아닌 것 */
  const weaponList = () => {
    const cur = playerRef.current; if (!cur) return []
    const eq = equipOf(cur).weapon
    return Object.entries(cur.inventory ?? {}).filter(([id, n]) => n > 0 && id.includes('#') && id !== eq && id !== cur.heirloomWeapon && itemOf(id)?.slot === 'weapon')
      .map(([id]) => { const pack = { base: baseIdOf(id), enh: { ...(cur.enh?.[id] ?? {}) }, special: cur.weaponSpecial?.[id] ?? null }; return { id, pack, label: weaponPackLabel(pack), detail: weaponPackDetail(pack) } })
  }
  /** 무구 한 벌을 소지품에서 빼고 꾸러미로 돌려준다(강화 · 특수 강화도 함께 떼어 간다). 안 되면 null */
  const packWeapon = (id) => {
    const cur = playerRef.current
    if (!cur || !weaponList().some((w) => w.id === id)) return null
    const pack = cleanWeaponPack({ base: baseIdOf(id), enh: cur.enh?.[id], special: cur.weaponSpecial?.[id] })
    const inventory = { ...cur.inventory }; delete inventory[id]
    const enh = { ...(cur.enh ?? {}) }; delete enh[id]
    const weaponSpecial = { ...(cur.weaponSpecial ?? {}) }; delete weaponSpecial[id]
    commit({ ...cur, inventory, enh, weaponSpecial })
    persist()
    return pack
  }
  const grant = ({ spirit = 0, money = 0, items = null, weapons = null, log = '' } = {}) => {
    let cur = playerRef.current
    if (!cur) return false
    for (const w of Array.isArray(weapons) ? weapons.slice(0, 20) : []) {
      const c = cleanWeaponPack(w); if (!c) continue
      const r = giveWeapon(cur, c.base, c.enh)
      cur = c.special ? { ...r.player, weaponSpecial: { ...(r.player.weaponSpecial ?? {}), [r.id]: c.special } } : r.player
    }
    const inventory = { ...cur.inventory }
    for (const [id, n] of Object.entries(items ?? {})) if (itemOf(id)) inventory[id] = (inventory[id] || 0) + n
    commit({ ...cur, spirit: (cur.spirit || 0) + spirit, money: (cur.money || 0) + money, inventory })
    if (log) addLog(log)
    persist()
    return true
  }
  /** 본편 유품 무구를 실제로 준다(한 벌, 부모의 손길 = 강화 1). 반환: 무구 이름 */
  const giveHeirloom = (weaponId, enhStat) => {
    if (!itemOf(weaponId)) return null
    const cur = playerRef.current
    const r = giveWeapon(cur, weaponId, enhStat ? { [enhStat]: 1 } : undefined)
    commit(syncCodex({ ...r.player, heirloomWeapon: r.id }))
    addLog(`유품이 무구가 되었다 — [${itemOf(weaponId).name}]을(를) 받았다.${enhStat ? ` (부모의 손길: ${STAT_META[enhStat]?.label ?? enhStat} +1)` : ''}`)
    persist()
    return itemOf(weaponId).name
  }
  const countOfId = (id) => Object.entries(playerRef.current?.inventory ?? {}).reduce((s, [k, n]) => s + (baseIdOf(k) === id ? n : 0), 0) + (baseIdOf(equipOf(playerRef.current ?? {}).weapon ?? '') === id ? 1 : 0)
  /** 퀘스트에서 아이템을 써서 없앤다(무구는 안 받는다). 모자라면 false */
  // vC.06 선물: 물건 · 냥을 한꺼번에 덜어 낸다(모자라면 아무것도 덜지 않는다). 장착한 것은 보낼 수 없다.
  const giveAway = ({ items = {}, money = 0 } = {}) => {
    const cur = playerRef.current
    if (!cur || money < 0 || (cur.money || 0) < money) return false
    const eq = Object.values(equipOf(cur) || {})
    const inv = { ...cur.inventory }
    for (const [id, n] of Object.entries(items)) if (!(n > 0) || (inv[id] || 0) < n || eq.includes(id)) return false
    for (const [id, n] of Object.entries(items)) { inv[id] -= n; if (inv[id] <= 0) delete inv[id] }
    commit({ ...cur, inventory: inv, money: (cur.money || 0) - money })
    persist()
    return true
  }
  const take = (items) => {
    const cur = playerRef.current
    const inv = { ...cur.inventory }
    for (const [id, n] of Object.entries(items)) if ((inv[id] || 0) < n) return false
    for (const [id, n] of Object.entries(items)) { inv[id] -= n; if (inv[id] <= 0) delete inv[id] }
    commit({ ...cur, inventory: inv })
    persist()
    return true
  }
const openTierNow = () => Math.max(1, Math.min(10, Number(globalThis.BiryeongQuest?.extraTier?.()) || 1))
  setAilmentSource(() => playerRef.current) // vC.06 혼자 하는 전투의 라운드 피해가 지금 걸린 몸의 이상을 읽는다
  // vD.05 신수들의 터 — BeastCare.jsx 가 부른다. 상태는 player.beasts(계정 기록과 함께 저장)
  const beastAct = (kind, a = {}) => {
    const cur = playerRef.current, now = Date.now()
    if (!cur) return null
    let r
    if (kind === 'adopt') r = Beasts.adopt(cur, a.kind, a.name, now, { force: !!a.fate }) // vD.06 이벤트 마지막에 고른 운명의 신수는 자람 조건 없이 맡는다
    else if (kind === 'active') r = Beasts.setActive(cur, a.id)
    else if (kind === 'feed') r = countOfId(a.item) > 0 ? Beasts.feed(cur, a.id, a.item, now) : { error: '그 먹이가 소지품에 없다.' }
    else if (kind === 'pet') r = Beasts.pet(cur, a.id, now)
    else if (kind === 'play') r = Beasts.play(cur, a.id, now)
    else if (kind === 'trip') r = Beasts.sendTrip(cur, a.id, a.trip, now)
    else if (kind === 'collect') {
      r = Beasts.collectTrip(cur, a.id, now)
      if (!r.error && r.gain && !canAddInventory(cur.inventory || {}, r.gain)) r = { error: '소지품이 가득 차서 물어 온 것을 받을 수 없다. 자리를 비우고 다시 맞이하자.' }
    } else if (kind === 'greet') { r = Beasts.greet(cur, now); if (!r) return null }
    else return null
    if (r.error) { notify(r.error); return { error: r.error } }
    const next = r.player, inv = { ...(next.inventory || {}) }
    for (const [id, n] of Object.entries(r.take || {})) { inv[id] = (inv[id] || 0) - n; if (inv[id] <= 0) delete inv[id] }
    for (const [id, n] of Object.entries(r.gain || {})) if (itemOf(id)) inv[id] = (inv[id] || 0) + n
    commit({ ...next, inventory: inv })
    if (r.log) addLog(r.log)
    if (r.gain) addLog(`[신수들의 터] 물어 온 것: ${Object.entries(r.gain).map(([id, n]) => `${itemOf(id)?.name ?? id} ×${n}`).join(', ')}`)
    if (r.reward) { const nm = r.player.beasts.list.find((b) => b.id === a.id)?.name ?? ''; grant({ ...r.reward, log: `[신수들의 터] 「${nm}」${Beasts.josa(nm, '이', '가')} ${r.grew}${Beasts.josa(r.grew, '이', '가')} 되었다! 관리인이 보상을 건넨다.` }) }
    persist()
    return { line: r.line, grew: r.grew || null, gain: r.gain || null, reward: r.reward || null }
  }
  // V.01-57 낚시 — Fishing.jsx 가 부른다. 상태는 player.fishing(계정 기록과 함께 저장). 규칙은 fishing.js
  const chapterDone = (n) => { try { return !!globalThis.BiryeongQuest?.state?.()?.chapters?.[n] } catch { return false } }
  // V.01-76 내 기숙사 — DormRoom.jsx 가 부른다. 상태는 player.room(계정 기록과 함께 저장)
  const roomOpt = () => ({ chapterDone, tierMax: countsRef.current.tierMax || 0, weapons: weaponListRef() })
  const weaponListRef = () => [...new Set([...[playerRef.current?.inventory ?? {}, ...(playerRef.current?.bags ?? [])].flatMap((b) => Object.keys(b ?? {}).filter((id) => b[id] > 0)).filter((id) => id.startsWith('w-')).map(baseIdOf), baseIdOf(equipOf(playerRef.current ?? {}).weapon ?? '')])].filter((id) => id && itemOf(id))
  const roomDirty = useRef(false)
  const roomSend = () => { // 남이 볼 수 있게 서버에 올린다(고친 뒤 [저장] 때만)
    const A = globalThis.BiryeongAuth
    if (!A?.server || !A.token?.()) return
    A.call('bry_dorm_save', { p_data: roomShare(playerRef.current) }).catch(() => {})
  }
  const roomPeaks = (p) => { const rm = Room.roomOf(p); if (rm.items.length) bumpOnce('roomPlaced'); peak('roomFeats', Object.keys(rm.feats ?? {}).length); if (rm.feats?.obang) bumpOnce('roomObang'); if (rm.w >= Room.MAX && rm.h >= Room.MAX) bumpOnce('roomWide'); peak('roomOlds', rm.olds.length) }
  const bumpOnce = (k) => peak(k, 1)
  const roomAct = (kind, a = {}) => {
    const cur = playerRef.current, now = Date.now()
    if (!cur) return { error: '아직 준비 중이다.' }
    if (battleRef.current) return { error: '전투 중에는 방을 고칠 수 없다.' }
    let r
    if (kind === 'save') { if (roomDirty.current || !cur.room?.sent) { commit({ ...playerRef.current, room: { ...Room.roomOf(playerRef.current), sent: now } }); roomSend(); roomDirty.current = false } persist(); return {} }
    if (kind === 'enter') {
      const t = Room.roomOf(cur); if (now - (t.enterAt || 0) < 20000) return {} // 드나들기로 다시 굴리지 않게
      const hour = kstOf(now).getUTCHours()
      r = Room.enter(cur, { night: hour >= 19 || hour < 6 })
      r.player = { ...r.player, room: { ...Room.roomOf(r.player), enterAt: now } }
      if (r.found) addLog('[기숙사] 방 구석에서 천에 덮인 전 주인의 물건을 발견했다.')
      if (r.ghost != null) {
        const tier = Math.max(1, Math.min(10, countsRef.current.tierMax || 1)), pool = BESTIARY_ENEMIES.filter((e) => e.tier === tier && !e.boss && (e.partySize || 1) <= 1), en = pool[Math.floor(Math.random() * pool.length)]
        if (en) { r.player = { ...r.player, room: { ...Room.roomOf(r.player), fight: { old: r.ghost, enemy: en.id, at: now } } }; addLog(`[기숙사] 저주 받은 가구에서 ${en.name}이(가) 기어 나왔다!`); globalThis.__BRY_BATTLE_RETURN = location.hash; setTimeout(() => bridge.nav(`battle/${en.id}`), 1400) }
      }
    } else if (kind === 'place') r = Room.place(cur, a.it, roomOpt())
    else if (kind === 'change') r = Room.change(cur, a.i, a.patch)
    else if (kind === 'lift') r = Room.lift(cur, a.i)
    else if (kind === 'liftAll') r = Room.liftAll(cur)
    else if (kind === 'widen') r = Room.widen(cur, a.axis, admin)
    else if (kind === 'theme') r = Room.theme(cur, a.kind, a.id, admin)
    else if (kind === 'print') r = Room.makePrint(cur, a.f, now)
    else if (kind === 'fill') r = Room.fill(cur, a.i, a)
    else if (kind === 'inspect') r = Room.inspect(cur, effectiveStats(cur))
    else if (kind === 'decide') r = Room.decide(cur, a.how)
    else if (kind === 'purify') r = Room.purify(cur, a.id)
    else return { error: '모르는 동작이다.' }
    if (r.error) return { error: r.error }
    if (!canAddInventory(r.player.inventory || {}, {}) && Object.keys(r.player.inventory || {}).length > Object.keys(cur.inventory || {}).length) return { error: '소지품이 가득 차서 거둘 수 없다.' }
    commit(r.player); roomDirty.current = roomDirty.current || kind !== 'enter'
    roomPeaks(playerRef.current)
    if (kind === 'widen') addLog(`[기숙사] 방을 ${playerRef.current.room.w}×${playerRef.current.room.h}으로 넓혔다.`)
    if (r.feats?.length) for (const k of r.feats) { const f = Room.FEATS.find((x) => x.key === k); addLog(`[기숙사] 도전과제 「${f.name}」 — ${Room.perkText(f.perk)} (방이 이 모양인 동안)`) }
    persist()
    return { ...r, player: undefined }
  }
  /** 저주 가구에서 나온 괴이를 이기면 저주가 풀린다 */
  const roomFightEnd = (enemyId, win) => {
    const f = playerRef.current?.room?.fight; if (!f || f.enemy !== enemyId || Date.now() - f.at > 3600_000) return
    const { fight: _f, ...rest } = Room.roomOf(playerRef.current); let p = { ...playerRef.current, room: rest }
    if (win) { const r = Room.purify(p, f.old, true); if (!r.error) { p = r.player; addLog('[기숙사] 괴이가 사라진 자리에 문장이 남았다. 저주가 풀린 가구다.') } }
    commit(p)
  }
  /** V.01-75 낚시 업적: 어보에서 바로 센다(예전에 낚은 것까지) */
  const fishPeaks = (p) => {
    const f = Fishing.stateOf(p), dex = Object.entries(f.dex ?? {})
    if (!dex.length && !f.junk) return
    const lg = dex.filter(([id]) => legendOf(id))
    peak('fishKinds', dex.length); peak('fishBig', dex.filter(([, d]) => d.big).length); peak('fishLegends', lg.length); peak('fishLegendRel', lg.reduce((n, [, d]) => n + (d.rel || 0), 0))
    peak('fishLevel', Fishing.levelOf(f.xp)); peak('fishJunk', Object.values(f.junk ?? {}).reduce((n, v) => n + v, 0))
  }
  useEffect(() => { if (player) fishPeaks(player) }, [!!player]) // eslint-disable-line react-hooks/exhaustive-deps
  const fishAct = (kind, a = {}) => {
    const cur = playerRef.current, now = Date.now()
    if (!cur) return { error: '아직 준비 중이다.' }
    if (battleRef.current) return { error: '전투 중에는 낚시를 할 수 없다.' }
    const opt = { chapterDone, admin, stats: effectiveStats(cur) }
    let r
    if (kind === 'cast') r = Fishing.cast(cur, a.spot, { ...opt, dist: a.dist, bait: a.bait }, now)
    else if (kind === 'miss') r = Fishing.miss(cur, a.how)
    else if (kind === 'land') r = Fishing.land(cur, now)
    else if (kind === 'lose') r = Fishing.lose(cur)
    else if (kind === 'guard') r = Fishing.guard(cur, a.choice, now)
    else if (kind === 'idle') r = Fishing.idleStart(cur, a.spot, { ...opt, minutes: a.minutes, bait: a.bait }, now)
    else if (kind === 'idleCollect') r = Fishing.idleCollect(cur, now)
    else if (kind === 'trap') r = Fishing.trapPlace(cur, a.spot, opt, now)
    else if (kind === 'trapCollect') r = Fishing.trapCollect(cur, a.spot, now)
    else if (kind === 'basket') {
      r = Fishing.basketAct(cur, a.op, a.idxs ?? [])
      if (!r.error && r.gain && Object.keys(r.gain).length && !canAddInventory(cur.inventory || {}, r.gain)) r = { error: '소지품이 가득 차서 손질한 것을 받을 수 없다.' }
    } else if (kind === 'buy') {
      const s = Fishing.SHOP.find((x) => x.id === a.id), n = Math.max(1, Math.min(50, Math.floor(a.n) || 1))
      if (!s) r = { error: '파는 물건이 아니다.' }
      else if (!admin && (cur.money || 0) < s.price * n) r = { error: '냥이 모자란다.' }
      else if (!canAddInventory(cur.inventory || {}, { [s.id]: n })) r = { error: '소지품이 가득 찼다.' }
      else r = { player: { ...cur, money: (cur.money || 0) - (admin ? 0 : s.price * n), inventory: { ...(cur.inventory || {}), [s.id]: ((cur.inventory || {})[s.id] || 0) + n } }, bought: n }
    } else return { error: '모르는 동작이다.' }
    if (r.error) return { error: r.error }
    let next = r.player
    if (r.gain && Object.keys(r.gain).length) { const inv = { ...(next.inventory || {}) }; for (const [id, n] of Object.entries(r.gain)) if (itemOf(id)) inv[id] = (inv[id] || 0) + n; next = { ...next, inventory: inv } }
    const lv0 = Fishing.levelOf(Fishing.stateOf(cur).xp), lv1 = Fishing.levelOf(Fishing.stateOf(next).xp)
    commit(next)
    if (kind === 'land' && r.got) { addLog(`[낚시] ${r.got.name}${r.got.cm ? ` ${r.got.cm}cm` : ''}을(를) 낚았다.${r.newRec && !r.first ? ' (새 기록!)' : ''}`); bridge.quest('fish', r.got.f || r.got.name) }
    fishPeaks(playerRef.current)
    if (kind === 'guard') collect('fishGuards', Fishing.stateOf(cur).pending?.spot)
    if ((kind === 'idleCollect' || kind === 'trapCollect') && r.got?.length) bump('fishIdle', r.got.length)
    if (r.got && Array.isArray(r.got) && r.got.length) addLog(`[낚시] 거둔 것: ${r.got.map((c) => c.name).join(', ')}`)
    if (r.money) addLog(`[낚시] 어망의 것을 팔아 ${r.money}냥을 받았다.`)
    if (r.gain && Object.keys(r.gain).length) addLog(`[낚시] 손질해서 얻은 것: ${Object.entries(r.gain).map(([id, n]) => `${itemOf(id)?.name ?? id} ×${n}`).join(', ')}`)
    if (lv1 > lv0) { addLog(`[낚시] 낚시 숙련이 ${lv1}이(가) 되었다!`); notify(`낚시 숙련 ${lv1}`) }
    if (r.fight) { globalThis.__BRY_BATTLE_RETURN = location.hash; setTimeout(() => bridge.nav(`battle/${r.fight}`), 600) } // V.01-61 싸운 뒤 낚시터로 돌아온다
    persist()
    return { ...r, player: undefined, lv: lv1 }
  }
  bridge.api = player ? {
    upgradeStat, openInventory: () => setInvOpen(true), grant, spendMp, get player() { return playerRef.current }, statCost: (key) => (playerRef.current?.stats?.[key] ?? 1) * STAT_UPGRADE_COST_PER_POINT, statMax: admin ? 999 : STAT_MAX,
    save: persist, storyBattle, storyHelp, storySize, roomFight, adminEdit, psychicDefs: () => PSYCHICS.map(({ id, name, label, stolen, always }) => ({ id, name: name || label || id, stolen: !!stolen, always: !!always })), ailmentDefs: () => AILMENTS.map(({ id, name, hanja, max, minutes, heavy, effect }) => ({ id, name, hanja, max, minutes, heavy, effect })), enemyName: (id) => enemyById(id)?.name ?? id, effStats: () => effStats, giveAway,
    // vC.06 동아리 활동(오늘의 할일 · 이번주에 할일) — 부실에서 ClubQuests.jsx 가 부른다
    clubBoard: (clubId) => boardOf(ensureClubWeek(playerRef.current, clubId, effStats, openTierNow()), clubId),
    adminAilment: (id) => { if (!admin) return false; commit(addAilment(playerRef.current, id)); return true }, // vC.06 관리자 시험용
    // vC.06 인물의 부탁 — 조사 장소의 NpcQuests.jsx · 오른쪽 상태 창(app.js)이 부른다
    npcPlace: (place) => { const e = effStats || playerRef.current.stats; const v = Object.values(e).filter(Number.isFinite); return placeView(playerRef.current, place, v.reduce((a, b) => a + b, 0) / Math.max(1, v.length), openTierNow(), Number(globalThis.BiryeongQuest?.routes?.NPC_QUESTS) === 1, Number(globalThis.BiryeongQuest?.routes?.GOBLIN_QUESTS) === 1 && !!globalThis.BiryeongStoryGate?.('ch3')) }, // vD.04 관리자가 퀘스트를 공개해야 보인다 · V.01-36 3장까지 깬 사람에게만
    npcActive: () => activeList(playerRef.current).map(({ q, pr, npc }) => ({ id: q.id, npc, title: q.title, where: q.where, goal: npcGoalText(q), cur: pr?.cur ?? 0, need: pr?.need ?? 1, done: !!pr?.done })),
    npcAct: (kind, id) => { const cur = playerRef.current; const r = kind === 'accept' ? acceptQuest(cur, id) : kind === 'abandon' ? abandonQuest(cur, id) : finishQuest(cur, id); if (r.error) { notify(r.error); return null } commit(r.player); addLog(r.log); persist(); return r.line ?? '' },
    clubEnsure: (clubId) => { const cur = playerRef.current; const nx = ensureClubWeek(cur, clubId, effStats, openTierNow()); if (nx !== cur) commit(nx) },
    // V.01 오른쪽 [동아리] 창(app.js): 동아리 목록 · 내 동아리 — 다른 동아리의 할일은 미리 보기(저장하지 않는다)
    psyProgress: (id) => psyProgressOf(playerRef.current, id), // V.01 도감: 영능력 얻는 방법 진행(n회 / n회)
    clubList: () => CLUBS.map(({ id, name, room, floor }) => ({ id, name, room, floor })),
    clubMine: () => settleClub()?.id ?? null,
    clubStatus: () => clubState(settleClub()), clubLeave: leaveClub, clubCancelLeave: cancelLeave, clubWaitText: waitText,
    clubClaim: (clubId, kind, id) => { const st = clubState(settleClub()); if (!st.canClaim) { notify(st.why || '보상을 받을 수 없다.'); return false } const r = claimClub(playerRef.current, clubId, kind, id); if (r.error) { notify(r.error); return false } commit(r.player); addLog(r.log); persist(); return true },
    // vC.06 [현재 상태] 칸: 몸의 이상 + 쇠약
    conditions: () => { const cur = playerRef.current, now = Date.now(); const list = activeAilments(cur, now).map((a) => ({ id: a.id, name: a.def.name, hanja: a.def.hanja, stack: a.stack, max: a.def.max, heavy: a.def.heavy, left: leftText(a.left), effect: a.def.effect, text: a.def.text })); const w = Math.max(cur?.weakUntil || 0, cur?.curseUntil || 0); if (w > now) list.unshift({ id: 'weak', name: WEAK_INFO.name, hanja: WEAK_INFO.hanja, stack: 1, max: 1, heavy: true, left: leftText(w - now), effect: WEAK_INFO.effect, text: WEAK_INFO.text }); for (const [k, t] of Object.entries(cur?.timed ?? {})) if (t.until > now) list.push({ id: `timed-${k}`, good: true, name: '음식의 기운', hanja: '', stack: 1, max: 1, heavy: false, left: leftText(t.until - now), effect: TIMED_LABEL[k]?.(t.v) ?? k, text: '음식을 먹고 기운이 돈다.' }); return list }, // vD.02 음식의 시간 기운도 보인다
    // vB.01: 시간이 드는 행동(느린 싸움 · 수업 대기 · 휴식 · 잠 · 수련 · 제작) 중인가 — 바깥(app.js)이 페이지를 떠나기 전에 묻는다
    busy: () => busyLabel(playerRef.current), busyLeft: () => busyLeftText(playerRef.current), interrupt: (why = '자리를 떠나') => interruptAll(why), // 도감: 안목으로 적 수치를 가린다
    // v1.3 본편: 아이템 이름 · 개수 · 장착한 무구 · 쓰기 · 유품 무구 · 제작법 열기 · 도감
    stackOf: (id) => maxStack(id), // V.01-73
    itemName: (id) => itemOf(id)?.name ?? id, count: countOfId,
    // vD.03 벼룩시장: 물건 설명 · 소지품 칸 · 장착 중인 것
    itemInfo: (id) => { const it = itemOf(id); return it ? { id: it.id, name: it.name, kind: it.kind, desc: it.desc || '', effectText: it.effectText || '', price: it.price ?? null, story: !!(it.storyOnly || String(it.id).startsWith('st-') || (it.tags || []).includes('본편')) } : null },
    roomAct, roomDrawer: () => (playerRef.current ? Room.drawer(playerRef.current, roomOpt()) : []),
    beastView: () => Beasts.view(playerRef.current), beastAct, fishAct, fishChapterDone: chapterDone, fishAdmin: admin, fishStats: () => (playerRef.current ? effectiveStats(playerRef.current) : {}), beastFoods: () => [...new Set([...Beasts.FOODS, ...Beasts.KIND_IDS.flatMap((k) => Beasts.KINDS[k].likes)])].filter((id) => countOfId(id) > 0).map((id) => ({ id, name: itemOf(id)?.name ?? id, n: countOfId(id) })),
    weaponList, packWeapon, weaponPackLabel, weaponPackDetail, // V.01-43 강화한 무구 주고받기
    canAdd: (items) => canAddInventory(playerRef.current?.inventory || {}, items), equippedIds: () => Object.values(equipOf(playerRef.current) || {}).filter(Boolean), equippedBase: () => baseIdOf(equipOf(playerRef.current).weapon ?? '') || null,
    tutorialCount: () => Object.keys(playerRef.current?.tutorialDone ?? {}).length, // 본편: [전투 안내] 몇 단계까지 마쳤나
    heirloomEnh: () => { const cur = playerRef.current; const id = cur?.heirloomWeapon; return id ? enhTotal(cur, id) : 0 }, // 본편: 유품 무구 강화 수
    // V.01-20 지금 장착한 무구의 강화 수(일반 강화 + 특수 강화 1) — 이미 강화된 유품 무구를 끼고 있으면 본편이 바로 이어진다
    equippedEnh: () => { const cur = playerRef.current; const id = cur && equipOf(cur)?.weapon; return id ? enhTotal(cur, id) + (specialEnhOf(cur, id) ? 1 : 0) : 0 },
        take, giveHeirloom, unlockRecipes, equip, heirloomWeapon: () => { const cur = playerRef.current; const id = cur?.heirloomWeapon; return id && (cur.inventory?.[id] || equipOf(cur).weapon === id) ? id : null }, knows: (id) => !!playerRef.current?.storyRecipes?.[id],
    storyDex: () => ({
      items: STORY_ITEMS.map((it) => ({ id: it.id, name: it.name, kind: it.kind, tags: it.tags ?? [], text: it.effectText || '', desc: it.desc, have: countOfId(it.id) })),
      recipes: STORY_RECIPES.map((r) => ({ id: r.id, name: itemOf(r.result)?.name ?? r.result, place: r.place, unlock: r.unlock, open: !!playerRef.current?.storyRecipes?.[r.id] })),
    }),
    admin: admin ? { apply: adminApply, give: adminGive, psychics: PSYCHICS.map((p) => ({ id: p.id, label: p.label })), items: ITEMS.map((i) => ({ id: i.id, name: i.name })), spiritMax: SPIRIT_MAX } : null,
  } : null

  return {
    bsPick, setBsPick, bsOptions, cureAilOne,
    profile, player, admin, club, effStats, logs, storyFight, finishStoryBattle, roomFight, spendItem, saveBossSlot, notice, toasts, setToasts, invOpen, setInvOpen, confirm, setConfirm, battleActive,
    reviveOn, boostOn, battleUsedItems, notify, addLog,
    handlers: {
      beginTraining, endTraining, beginSleep, endSleep, beginRest, endRest, upgradeStat,
      lessonActions, setSkin2048, setSkinRunner, lessonOf: (id) => lessonOf(playerRef.current, id),
      buyItem, nurseBuy, buyRecipe, sellToStore, craftItem, endCraft, cookItem, benchCraftAct, knownCraftAct,
      enhance, specialEnhance, tokenExchange, removeSpecial, gardenAction, huntAction, finishHuntBattle, finishBattle,
      investigate, investigateShrine, visitSpot, lockerMove, lockerOpen, exploreAct, holjjak, applyClub, fetchClubMembers, adminGive,
      meetNpc, lineSeen, giveNpc, equip, unequip, gearSet, cafeStory, discardItem, claimInventoryPending, bagAction, nameBagAt, reorderSlots, useItem,
    },
    battleProps,
  }
}
