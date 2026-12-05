// 비령 V.01-21 — 본편 5~7장(2권)에서 새로 쓰는 물건 · 제작법.
// reskin.data.js 의 STORY_ITEMS · STORY_RECIPES 배열에 더한다(보관고 물건 목록 · 공작소 · 이야기 전투가 그 배열을 읽는다).
// items.js 가 STORY_ITEMS 를 펼치기 전에 이 파일이 먼저 돌아야 한다 — patches.mjs 의 items.js 가져오기 줄에서 먼저 불러온다.
import { STORY_ITEMS, STORY_RECIPES } from '../../biryeong/reskin.data.js'

const TAGS = ['본편', '중요한 아이템']
export const STORY5_ITEMS = [
  { id: 'st-eave-glass', kind: 'tool', name: '처마 밑의 유리알', price: null, desc: '생활관 처마 밑에 박혀 있던 작은 유리알. 들여다보면 저쪽에서도 이쪽을 들여다본다.', effectText: '본편 5장에서 조사한다.', effect: {}, battle: false, tags: TAGS },
  { id: 'st-white-petal', kind: 'tool', name: '흰 꽃잎', price: null, desc: '비가 건넨 흰 꽃잎. 단말기를 감싸 두면 관측이 흐려진다.', effectText: '지니고 있으면 「백목」 전투에서 받는 피해가 15% 줄어든다(회피).', effect: {}, battle: false, tags: TAGS },
  { id: 'st-pattern-shard', kind: 'material', name: '응답 패턴 원본 조각', price: null, desc: '목소리 기둥에서 떨어져 나온 조각. 귀에 대면 누군가의 기도에 대한 대답이 들린다.', effectText: '본편 7장 목소리 기둥에서 얻는다.', effect: {}, battle: false, tags: ['본편', '전리품', '중요한 아이템'] },
  { id: 'st-palm-charm', kind: 'craft', name: '손바닥 이름 부적', price: null, desc: '손바닥에 부모의 이름을 적고 그 위에 눌러 찍은 부적. 부르면 목소리 하나가 대답을 멈춘다.', effectText: '전투 중: 적에게 막을 수 없는 피해 2d8+4', effect: { enemyHit: { n: 2, sides: 8, plus: 4 } }, battle: true, tags: ['본편', '전투 중 사용 가능', '#턴소모無'], only: 'battle' },
]
export const STORY5_RECIPES = [
  { id: 's-palm-charm', place: 'W', result: 'st-palm-charm', inputs: [['hanji', 1], ['talisman-ink', 1], ['cinnabar', 1]], tier: 3, unlock: 'quest' },
]
for (const it of STORY5_ITEMS) if (!STORY_ITEMS.some((x) => x.id === it.id)) STORY_ITEMS.push(it)
for (const r of STORY5_RECIPES) if (!STORY_RECIPES.some((x) => x.id === r.id)) STORY_RECIPES.push(r)
