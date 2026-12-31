// 비령 V.01-74 — 최상위 개척 터 「하늘못 벼랑」(모든 육조 50 기준) · 그 터의 새 재료 11 · 1/2/3단 물건 30 · 4단 요리 20 · 4단 장비 5.
//  · 효과 수치는 itemBalance.js 가 난이도(적정 레벨 · 단 수)에 맞춰 정한다. 여기 effect 는 종류만 정하는 바탕값이다.
const MAT = (id, name, desc, pixel) => ({ id, kind: 'material', tags: ['재료'], name, price: null, desc, effectText: '제작용 재료', effect: {}, battle: false, pixel })
const ITEM = (id, kind, name, desc, t, p) => ({ id, kind, name, price: null, tags: ['완성품'], pixel: { t, p }, desc, effect: { hp: 1 }, effectText: '', battle: false })
const GEAR = (id, slot, name, desc, t, p, bonus, gfx) => ({ id, kind: 'gear', slot, name, price: null, tags: ['완성품', slot === 'body' ? '신체' : '장신구'], pixel: { t, p }, desc, effect: {}, effectText: '', battle: false, bonus, ...(gfx ? { gfx } : {}) })

export const TOP_SPECIES = {
  skyLotus: { name: '하늘연', kind: 'plant', rewards: [{ item: 'tp-sky-lotus', dice: 2, plus: 1 }], desc: '구름을 못 삼아 피는 연꽃. 뿌리가 하늘에 닿아 있다.' },
  starMoss: { name: '별이끼 바위', kind: 'plant', rewards: [{ item: 'tp-star-moss', dice: 3 }], desc: '별이 떨어진 자리에만 자라는 이끼. 밤이면 바위가 은하수처럼 보인다.' },
  bodhiTree: { name: '하늘 보리수', kind: 'plant', rewards: [{ item: 'tp-bodhi-seed', dice: 2 }], desc: '벼랑 끝에 홀로 선 보리수. 열매가 떨어지는 소리가 종소리 같다.' },
  moonStele: { name: '달비석', kind: 'obstacle', rewards: [{ item: 'tp-moonstone', dice: 2 }], desc: '글자가 다 닳은 비석. 달이 뜨면 비석 속에서 빛이 배어난다.' },
  thunderRock: { name: '천둥바위', kind: 'obstacle', rewards: [{ item: 'tp-thunder-iron', dice: 2 }], desc: '벼락을 수백 번 맞은 바위. 손을 대면 털이 곤두선다.' },
  cloudGate: { name: '구름문', kind: 'obstacle', rewards: [{ item: 'tp-cloud-silk', dice: 2 }], desc: '문짝 없이 문틀만 선 문. 안개가 비단처럼 걸려 있다.' },
  threeLegCrow: { name: '세발까마귀', kind: 'animal', rewards: [{ item: 'tp-samjoko-feather', dice: 2 }], desc: '해 속에 산다는 까마귀. 다리가 셋이라 앉을 때도 균형이 좋다.' },
  skyCarp: { name: '하늘잉어', kind: 'animal', rewards: [{ item: 'tp-sky-carp-scale', dice: 2 }], desc: '구름 사이를 헤엄치는 잉어. 비늘마다 별이 하나씩 박혀 있다.' },
  moonDeer: { name: '달사슴', kind: 'animal', rewards: [{ item: 'tp-moon-antler', amount: 1, plus: 1 }], desc: '뿔이 초승달을 닮은 사슴. 발자국이 남지 않는다.' },
  haetae: { name: '해태', kind: 'spirit', rewards: [{ item: 'tp-haetae-horn', amount: 1 }], desc: '옳고 그름을 가려 뿔로 받는다는 외뿔 짐승. 못가에 앉아 이쪽을 오래 본다.' },
}

export const TOP_SITE_ID = 'left-trail-21'
export const TOP_NODES = [
  ['B2', 'skyLotus', 102], ['F1', 'skyLotus', 102], ['I6', 'skyLotus', 104], ['C5', 'starMoss', 100], ['H9', 'starMoss', 100], ['E6', 'starMoss', 101],
  ['J2', 'bodhiTree', 106], ['A6', 'bodhiTree', 106], ['D3', 'moonStele', 103], ['G7', 'moonStele', 103], ['E9', 'thunderRock', 105], ['J8', 'thunderRock', 105],
  ['F4', 'cloudGate', 101], ['C9', 'cloudGate', 101],
  ['H2', 'threeLegCrow', 106, ['rect', 2, 3]], ['B7', 'skyCarp', 103, ['rect', 2, 3]], ['G4', 'moonDeer', 108, ['rect', 3, 3]],
]
export const TOP_SITE = {
  name: '하늘못 벼랑', S: 50, spirit: ['haetae', 380], chance: 0.2,
  note: '구름 위 산마루 너머, 하늘이 고여 못이 된 벼랑. 구름문을 지나면 별이끼 낀 바위와 하늘연이 펼쳐진다. 육조가 모두 50에 이른 이만 발을 헛디디지 않는다. 못가에 해태가 앉아 있다.',
  ghost: { id: 'mago', items: [{ item: 'starlight', chance: 0.5, dice: 3 }, { item: 'spirit-orb', chance: 0.4, dice: 2 }] },
}
/** 다른 터를 다 맞춘 뒤(remapHuntSites) 맨 끝에 붙인다 */
const plainPoint = (SPECIES) => (cell, species, level) => ({ id: cell, x: cell.charCodeAt(0) - 65, y: Number(cell.slice(1)) - 1, kind: SPECIES[species].kind, species, level })
export function addTopSite(SITES, PATHS, SPECIES, { point = plainPoint(SPECIES), routeOf = () => [], ghost = (g) => ({ name: '마고할미', rewardItems: g.items }) } = {}) { // 기본값은 도감 · 표 만들기용
  if (SITES[TOP_SITE_ID]) return
  Object.assign(SPECIES, TOP_SPECIES)
  const T = TOP_SITE, sp = SPECIES[T.spirit[0]]
  const spirit = { ...sp, rewards: sp.rewards.map((r) => ({ ...r })), species: T.spirit[0], chance: T.chance, level: T.spirit[1] }
  SITES[TOP_SITE_ID] = {
    id: TOP_SITE_ID, path: 'left', name: T.name, theme: T.name, note: T.note, targetStat: T.S, start: { x: 0, y: 9 }, maxTurns: 30,
    nodes: TOP_NODES.map(([cell, species, level, route]) => {
      const n = route ? { ...point(cell, species, level), route: routeOf(cell, route) } : point(cell, species, level)
      if (n.kind !== 'obstacle') n.bonus = { item: SPECIES[species].rewards[0].item, amount: 1 }
      return n
    }),
    spirits: [spirit], spirit, ghost: ghost(T.ghost),
  }
  const left = PATHS.find((p) => p.id === 'left')
  if (left) { const i = left.sites.findIndex((s) => !SITES[s.id]); left.sites.splice(i < 0 ? left.sites.length : i, 0, { id: TOP_SITE_ID, name: T.name }) }
}

export const TOP_ITEMS = [
  // ── 새 재료 10 ──
  MAT('tp-sky-lotus', '하늘연꽃', '구름 위에서 핀 연꽃. 꽃잎을 따도 하루는 시들지 않는다.', { t: 'flower', p: 'sky' }),
  MAT('tp-star-moss', '별이끼', '별빛을 먹고 자란 이끼. 쥐고 있으면 손바닥이 밤하늘이 된다.', { t: 'petal', p: 'cyan' }),
  MAT('tp-bodhi-seed', '보리자', '하늘 보리수의 열매. 백여덟 번 굴려야 비로소 제 소리를 낸다.', { t: 'grain', p: 'dbrown' }),
  MAT('tp-moonstone', '월장석', '달비석에서 떨어진 조각. 달이 차고 이우는 대로 빛이 달라진다.', { t: 'halfmoon', p: 'white' }),
  MAT('tp-thunder-iron', '뇌철', '벼락에 녹았다 굳은 쇠. 두드리면 멀리서 천둥이 답한다.', { t: 'stone', p: 'blue' }),
  MAT('tp-cloud-silk', '구름 비단', '구름문에 걸린 안개를 걷어 짠 것. 무게가 없다.', { t: 'cloth', p: 'white' }),
  MAT('tp-samjoko-feather', '세발까마귀 깃', '해를 가로지른 깃. 검은데도 눈이 부시다.', { t: 'feather', p: 'black' }),
  MAT('tp-sky-carp-scale', '하늘잉어 비늘', '별이 하나씩 박힌 비늘. 물에 띄우면 가라앉지 않고 떠오른다.', { t: 'scale', p: 'cyan' }),
  MAT('tp-moon-antler', '달사슴 뿔', '초승달 모양으로 굽은 뿔. 떨어진 자리에 달이 하나 더 뜬 것 같다.', { t: 'antler', p: 'white' }),
  MAT('tp-haetae-horn', '해태 뿔', '옳고 그름을 가른다는 외뿔. 거짓말을 하면 차가워진다고 한다.', { t: 'claw', p: 'gold' }),
  // ── 1단 10 ──
  ITEM('tp-lotus-tea', 'food', '하늘연꽃차', '하늘연꽃 한 송이를 통째로 띄운 차. 첫 모금에 귀가 트인다.', 'cup', 'sky'),
  ITEM('tp-moss-lamp', 'consumable', '별이끼 등', '별이끼를 월장석 갓 안에 채운 등. 걸음마다 발밑이 별자리다.', 'lamp', 'cyan'),
  ITEM('tp-moon-whetstone', 'consumable', '월장석 숫돌', '달빛으로 날을 세우는 숫돌. 그믐에는 소리도 나지 않는다.', 'whetstone', 'white'),
  ITEM('tp-thunder-nail', 'consumable', '뇌철 못', '뇌철을 벼려 만든 못. 박히는 소리보다 벼락이 먼저 떨어진다.', 'stake', 'blue'),
  GEAR('tp-cloud-ribbon', 'trinket', '구름 비단 댕기', '구름 비단을 땋아 세발까마귀 깃으로 끝을 여민 댕기. 바람보다 반 걸음 앞선다.', 'knot', 'white', { agility: 5, comprehension: 4 }),
  GEAR('tp-bodhi-beads', 'trinket', '보리자 염주', '보리자를 구름 비단 끈에 꿴 염주. 한 알 넘길 때마다 숨이 고르다.', 'bracelet', 'gold', { control: 5, endurance: 4 }),
  ITEM('tp-crow-quill', 'consumable', '세발까마귀 깃펜', '깃 끝에 별이끼 물을 먹인 붓. 지도를 그리면 없던 길이 나온다.', 'brush', 'black'),
  ITEM('tp-sky-soup', 'food', '하늘잉어 맑은탕', '비늘째 우려도 비린내가 없다. 국물에 별이 떠 있다.', 'stew', 'sky'),
  ITEM('tp-antler-brew', 'food', '달사슴 뿔 달임', '달이 한 번 지는 동안 달인 약. 마신 뒤엔 그림자가 또렷해진다.', 'pot', 'white'),
  ITEM('tp-haetae-bell', 'consumable', '해태 방울', '해태 뿔 조각을 넣은 방울. 울리면 못된 것들이 먼저 길을 비킨다.', 'bell', 'gold'),
  // ── 2단 10 ──
  ITEM('tp-lotus-jelly', 'food', '별이끼 연꽃묵', '하늘연꽃차를 별이끼로 굳힌 묵. 젓가락 끝에서 별이 흔들린다.', 'jelly', 'cyan'),
  ITEM('tp-star-lantern', 'consumable', '별지도 초롱', '별이끼 등에 깃펜으로 별자리를 옮겨 그린 초롱. 길짐승이 그 빛에 발을 멈춘다.', 'lantern', 'cyan'),
  ITEM('tp-thunder-charm', 'consumable', '뇌신부', '뇌철 못으로 월장석 판에 새긴 부적. 찢으면 하늘이 대신 화를 낸다.', 'talisman', 'blue'),
  ITEM('tp-moon-edge', 'consumable', '달빛 벼림돌', '월장석 숫돌에 달사슴 뿔 가루를 먹였다. 벼린 날에 달이 두 개 비친다.', 'whetstone', 'cyan'),
  GEAR('tp-cloud-robe', 'body', '구름 비단 도포', '구름 비단 여덟 폭을 이어 지은 도포. 때리는 쪽이 허공을 치는 기분이 든다.', 'robe', 'white', { agility: 5, comprehension: 5, endurance: 4 }, { cut: 0.12 }),
  GEAR('tp-bodhi-crown', 'trinket', '보리자 화관', '보리자 염주에 월장석과 하늘연꽃을 엮은 관. 쓰고 있으면 잡생각이 못 들어온다.', 'crown', 'sky', { control: 5, comprehension: 5, endurance: 4 }, { charm: 2 }),
  ITEM('tp-haetae-seal', 'consumable', '해태 봉인부', '해태 방울을 뇌철 판에 눌러 찍은 봉인. 거짓된 기운이 먼저 새어 나간다.', 'tag', 'gold'),
  ITEM('tp-sky-dumpling', 'food', '하늘잉어 완자', '맑은탕의 살을 보리자 가루로 빚은 완자. 건네받은 사람은 주먹이 근질거린다.', 'dango', 'cyan'),
  ITEM('tp-antler-taffy', 'food', '달사슴 조청엿', '뿔 달임을 하늘연꽃 꿀로 졸인 엿. 다 녹을 때까지 몸이 제 것이 아닌 것 같다.', 'candy', 'white'),
  ITEM('tp-crow-compass', 'consumable', '세발까마귀 나침반', '깃펜을 월장석 판에 띄운 나침반. 바늘은 북쪽이 아니라 귀한 것을 가리킨다.', 'clock', 'black'),
  // ── 3단 10 ──
  ITEM('tp-heaven-porridge', 'food', '하늘못 연죽', '연꽃묵을 비늘 육수에 풀어 쑨 죽. 그릇을 비우면 어제의 일이 남의 일 같다.', 'porridge', 'sky'),
  ITEM('tp-galaxy-lantern', 'consumable', '은하 등롱', '별지도 초롱에 하늘잉어 비늘을 입혔다. 등롱 둘레로는 시간이 천천히 흐른다.', 'lantern', 'purple'),
  ITEM('tp-heaven-thunder', 'consumable', '천뢰부', '뇌신부와 해태 봉인부를 겹쳐 봉한 부적. 이름을 부르기도 전에 떨어진다.', 'talisman', 'purple'),
  ITEM('tp-war-paste', 'consumable', '군신의 인주', '벼림돌 가루를 해태 뿔 즙에 갠 인주. 이마에 찍으면 물러설 곳이 사라진다.', 'stamp', 'crimson'),
  GEAR('tp-crow-robe', 'body', '세발까마귀 곤룡포', '구름 비단 도포에 까마귀 깃을 해 모양으로 수놓은 옷. 등 뒤에서 해가 뜬다.', 'robe', 'gold', { agility: 6, comprehension: 5, endurance: 5 }, { atk: 0.15, cut: 0.15 }),
  GEAR('tp-haetae-crown', 'trinket', '해태 뿔관', '보리자 화관에 해태의 외뿔을 세운 관. 거짓말하는 상대의 얼굴이 흐려 보인다.', 'crown', 'gold', { control: 6, comprehension: 5, aggression: 5 }, { charm: 3, atk: 0.1 }),
  ITEM('tp-border-oracle', 'consumable', '경계의 점판', '봉인부 위에 나침반을 얹은 점판. 다음에 올 것이 이미 적혀 있다.', 'plaque', 'purple'),
  ITEM('tp-sky-feast', 'food', '하늘못 잔칫상', '완자와 조청엿, 하늘연꽃으로 차린 상. 둘러앉은 사람 수만큼 저절로 늘어난다.', 'hotpot', 'gold'),
  ITEM('tp-star-elixir', 'food', '별빛 영약', '조청엿을 별이끼 이슬에 녹여 이틀을 재운 약. 마신 사람의 눈에 이틀 동안 별이 뜬다.', 'bottle', 'purple'),
  ITEM('tp-crow-amulet', 'consumable', '세발까마귀 불사부', '뇌신부를 구름 비단 댕기로 봉하고 해태 뿔로 눌렀다. 해는 져도 다시 뜬다.', 'necklace', 'gold'),
  // ── 4단 요리 20(기존 재료) ──
  ITEM('fd-gujeolpan', 'food', '구절판', '아홉 칸에 아홉 가지 색. 가운데 화전떡으로 싸 먹는다. 급식실에서는 절대 나오지 않는다.', 'cake', 'orange'),
  ITEM('fd-sinseollo', 'food', '신선로', '가운데 숯불이 타는 그릇에 산의 것을 둘러 담았다. 뚜껑을 여는 사람이 임자다.', 'hotpot', 'ember'),
  ITEM('fd-omija-pyeon', 'food', '오미자편', '오미자 화채를 굳혀 썬 붉은 묵. 다섯 가지 맛이 차례로 온다.', 'jelly', 'crimson'),
  ITEM('fd-yakgwa', 'food', '잣강정 약과', '조청에 재운 약과에 잣강정을 부숴 얹었다. 손가락까지 핥게 된다.', 'cake', 'gold'),
  ITEM('fd-doraji-ssam', 'food', '도라지 쌈정과', '얇게 저민 도라지 정과로 밤을 싸서 꽂았다. 목이 트이고 마음이 놓인다.', 'skewer', 'cream'),
  ITEM('fd-deodeok-sanjeok', 'food', '더덕 송이 산적', '조청구이 더덕과 송이를 번갈아 꿴 산적. 숲을 통째로 꿴 맛이 난다.', 'skewer', 'dbrown'),
  ITEM('fd-licorice-dasik', 'food', '감초 솔꽃 다식', '감초 엿과 콩가루를 다식판에 박아 냈다. 무늬가 부적을 닮았다.', 'cake', 'yellow'),
  ITEM('fd-pearl-tangpyeong', 'food', '진주 탕평채', '진주 경단과 청포묵을 고루 무쳤다. 누구 편도 들지 않는 맛.', 'bowl', 'white'),
  ITEM('fd-berry-hwajeon', 'food', '뱀딸기 꽃전골', '뱀딸기 정과와 그믐꽃을 띄운 달콤한 전골. 보기보다 뜨겁다.', 'pancake', 'crimson'),
  ITEM('fd-ssanghwa-jelly', 'food', '쌍화 녹용고', '쌍화탕을 녹용과 함께 고아 굳혔다. 한 숟갈이 하루치다.', 'jar', 'dbrown'),
  ITEM('fd-palmul-samgye', 'food', '팔물 약계탕', '팔물탕에 산삼과 밤을 넣고 푹 고았다. 이름과 달리 닭 대신 버섯이 들어간다.', 'stew', 'cream'),
  ITEM('fd-frost-sherbet', 'food', '서리꽃 빙과', '얼음꽃 화채를 솜다리 꿀에 얼렸다. 여름에도 입김이 나온다.', 'ice', 'cyan'),
  ITEM('fd-jatjuk-royal', 'food', '타락 잣죽', '잣 조청죽에 콩물을 부어 밤새 저었다. 속이 비단을 두른 듯하다.', 'porridge', 'cream'),
  ITEM('fd-antler-hwan', 'food', '녹각 금환', '녹용 조청환에 금두꺼비 허물을 입혔다. 삼키면 어깨가 먼저 펴진다.', 'pill', 'gold'),
  ITEM('fd-omija-wine', 'food', '오미자 머루청', '도라지 오미자차에 머루즙을 켜켜이 재웠다. 고뿔이 이름만 듣고 달아난다.', 'bottle', 'grape'),
  ITEM('fd-ginseng-cake', 'food', '천종삼 설기', '천종삼 정과를 켜켜이 넣고 찐 백설기. 한 켜마다 목숨 한 줄.', 'cake', 'cream'),
  ITEM('fd-fortune-ssam', 'food', '오복쌈', '오복 엿으로 붙인 다섯 겹 쌈. 터뜨리지 않고 한입에 넣어야 복이 샌다.', 'leaf', 'gold'),
  ITEM('fd-lingzhi-jeongol', 'food', '불로초 전골', '십전탕을 바탕으로 불로초를 끓인 전골. 냄비 앞에서는 시계가 느려진다.', 'hotpot', 'red'),
  ITEM('fd-yongbong', 'food', '용봉 귀갑탕', '귀갑 십전탕에 용마 갈기를 띄워 봉한 탕. 솥뚜껑이 저절로 들썩인다.', 'pot', 'gold'),
  ITEM('fd-manhan', 'food', '산해진미 한상', '산에서 난 것과 물에서 난 것을 한 상에 차렸다. 상다리가 휘는 소리가 들린다.', 'hotpot', 'purple'),
  // ── 4단 장비 · 장신구 5(기존 재료) ──
  GEAR('fg-crane-robe', 'body', '학룡 도포', '학창의에 용마 갈기로 술을 달고 얼음꽃으로 풀을 먹였다. 앉아 있기만 해도 그림이 된다.', 'robe', 'jade', { comprehension: 6, control: 5, agility: 4 }, { cut: 0.12, charm: 1 }),
  GEAR('fg-turtle-armor', 'body', '귀갑 두정갑', '솜다리 털배자에 거북 등딱지와 구렁이 비늘을 못 박아 두른 갑옷. 입은 사람보다 갑옷이 먼저 버틴다.', 'suit', 'dgreen', { endurance: 8, aggression: 5 }, { cut: 0.2 }),
  GEAR('fg-lingzhi-norigae', 'trinket', '불로초 노리개', '곡옥 노리개에 말린 불로초와 혼백구슬을 달았다. 시들지 않는다.', 'necklace', 'jade', { comprehension: 6, endurance: 5 }, { leech: 0.15 }),
  GEAR('fg-dragon-crest', 'trinket', '용마 투구끈', '용마 갓끈에 백랑 송곳니와 해동청 깃을 물렸다. 매고 나면 뒤로 가는 법을 잊는다.', 'knot', 'crimson', { aggression: 7, agility: 6 }, { atk: 0.15 }),
  GEAR('fg-soul-crown', 'trinket', '혼백 금관', '금관의 가지마다 혼백구슬을 매달았다. 고개를 숙이면 누군가 대신 끄덕인다.', 'crown', 'purple', { insight: 5, comprehension: 5, control: 5 }, { charm: 2 }),
]

const R = (result, inputs, tier, place) => ({ id: `r-${result}`, result, inputs, tier, ...(place ? { place } : {}) })
export const TOP_RECIPES = [
  R('tp-lotus-tea', [['tp-sky-lotus', 3]], 1, 'K'), R('tp-moss-lamp', [['tp-star-moss', 3], ['tp-moonstone', 1]], 1), R('tp-moon-whetstone', [['tp-moonstone', 3], ['tp-thunder-iron', 1]], 1),
  R('tp-thunder-nail', [['tp-thunder-iron', 3]], 1), R('tp-cloud-ribbon', [['tp-cloud-silk', 3], ['tp-samjoko-feather', 1]], 1), R('tp-bodhi-beads', [['tp-bodhi-seed', 4], ['tp-cloud-silk', 1]], 1),
  R('tp-crow-quill', [['tp-samjoko-feather', 2], ['tp-star-moss', 1]], 1), R('tp-sky-soup', [['tp-sky-carp-scale', 2], ['tp-sky-lotus', 1]], 1, 'K'), R('tp-antler-brew', [['tp-moon-antler', 2], ['tp-bodhi-seed', 1]], 1, 'K'),
  R('tp-haetae-bell', [['tp-haetae-horn', 1], ['tp-cloud-silk', 1]], 1),
  R('tp-lotus-jelly', [['tp-lotus-tea', 1], ['tp-star-moss', 3]], 2, 'K'), R('tp-star-lantern', [['tp-moss-lamp', 1], ['tp-crow-quill', 1]], 2), R('tp-thunder-charm', [['tp-thunder-nail', 1], ['tp-moonstone', 2]], 2),
  R('tp-moon-edge', [['tp-moon-whetstone', 1], ['tp-moon-antler', 1]], 2), R('tp-cloud-robe', [['tp-cloud-ribbon', 1], ['tp-cloud-silk', 4], ['tp-samjoko-feather', 2]], 2), R('tp-bodhi-crown', [['tp-bodhi-beads', 1], ['tp-moonstone', 2], ['tp-sky-lotus', 2]], 2),
  R('tp-haetae-seal', [['tp-haetae-bell', 1], ['tp-thunder-iron', 2]], 2), R('tp-sky-dumpling', [['tp-sky-soup', 1], ['tp-bodhi-seed', 2]], 2, 'K'), R('tp-antler-taffy', [['tp-antler-brew', 1], ['tp-sky-lotus', 2]], 2, 'K'), R('tp-crow-compass', [['tp-crow-quill', 1], ['tp-moonstone', 2]], 2),
  R('tp-heaven-porridge', [['tp-lotus-jelly', 1], ['tp-sky-carp-scale', 2]], 3, 'K'), R('tp-galaxy-lantern', [['tp-star-lantern', 1], ['tp-sky-carp-scale', 2]], 3), R('tp-heaven-thunder', [['tp-thunder-charm', 1], ['tp-haetae-seal', 1]], 3),
  R('tp-war-paste', [['tp-moon-edge', 1], ['tp-haetae-horn', 1]], 3), R('tp-crow-robe', [['tp-cloud-robe', 1], ['tp-samjoko-feather', 3], ['tp-haetae-horn', 1]], 3), R('tp-haetae-crown', [['tp-bodhi-crown', 1], ['tp-haetae-horn', 1], ['tp-thunder-iron', 3]], 3),
  R('tp-border-oracle', [['tp-haetae-seal', 1], ['tp-crow-compass', 1]], 3), R('tp-sky-feast', [['tp-sky-dumpling', 1], ['tp-antler-taffy', 1], ['tp-sky-lotus', 2]], 3, 'K'), R('tp-star-elixir', [['tp-antler-taffy', 1], ['tp-star-moss', 4]], 3, 'K'),
  R('tp-crow-amulet', [['tp-thunder-charm', 1], ['tp-cloud-ribbon', 1], ['tp-haetae-horn', 1]], 3),
  // 4단 요리: 3단 요리 하나를 바탕으로 한 번 더 손을 댄다
  R('fd-gujeolpan', [['nw-azalea-rice-cake', 1], ['king-mushroom', 2], ['songi', 1], ['blanched-greens', 2]], 4, 'K'), R('fd-sinseollo', [['licorice-taffy', 1], ['songi', 2], ['pine-nut', 2], ['nw-carp-broth', 1]], 4, 'K'),
  R('fd-omija-pyeon', [['nw-omija-punch', 1], ['omija', 2], ['sugar', 1]], 4, 'K'), R('fd-yakgwa', [['pine-nut-gangjeong', 1], ['wheat-flour', 2], ['chestnut-syrup', 1]], 4, 'K'),
  R('fd-doraji-ssam', [['doraji-jeonggwa', 1], ['chestnut', 3], ['dangwi', 1]], 4, 'K'), R('fd-deodeok-sanjeok', [['nw-deodeok-syrup-grill', 1], ['songi', 2], ['oyster-mushroom', 1]], 4, 'K'),
  R('fd-licorice-dasik', [['licorice-taffy', 1], ['soybean', 2], ['pine-nut', 1]], 4, 'K'), R('fd-pearl-tangpyeong', [['pearl-dumpling', 1], ['acorn-jelly', 1], ['clover', 1]], 4, 'K'),
  R('fd-berry-hwajeon', [['nw-snakeberry-jeonggwa', 1], ['waning-flower', 2], ['wild-grape', 1]], 4, 'K'), R('fd-ssanghwa-jelly', [['ail-warm-soup', 1], ['antler', 1], ['chestnut-syrup', 1]], 4, 'K'),
  R('fd-palmul-samgye', [['nw-palmul-tang', 1], ['ginseng', 2], ['chestnut', 2], ['songi', 1]], 4, 'K'), R('fd-frost-sherbet', [['nw-frost-punch', 1], ['somdari', 1], ['frost-flower', 1]], 4, 'K'),
  R('fd-jatjuk-royal', [['nw-pine-syrup-porridge', 1], ['soybean', 3], ['somdari', 1]], 4, 'K'), R('fd-antler-hwan', [['nw-antler-syrup-pill', 1], ['gold-toad-skin', 1], ['antler', 1]], 4, 'K'),
  R('fd-omija-wine', [['ail-cough-tea', 1], ['wild-grape-juice', 2], ['somdari', 1]], 4, 'K'), R('fd-ginseng-cake', [['wild-ginseng-jeonggwa', 1], ['rice', 3], ['wild-ginseng', 1]], 4, 'K'),
  R('fd-fortune-ssam', [['nw-fortune-taffy', 1], ['fortune-bat-wing', 1], ['blanched-greens', 2]], 4, 'K'), R('fd-lingzhi-jeongol', [['nw-elixir-sipjeon', 1], ['lingzhi', 1], ['songi', 2]], 4, 'K'),
  R('fd-yongbong', [['nw-turtle-sipjeon', 1], ['dragon-mane', 1], ['turtle-shell', 1]], 4, 'K'), R('fd-manhan', [['nw-frost-punch', 1], ['nw-ginseng-doraji-pill', 1], ['lingzhi', 1], ['songi', 2]], 4, 'K'),
  // 4단 장비 · 장신구
  R('fg-crane-robe', [['crane-robe', 1], ['dragon-mane', 2], ['frost-flower', 3]], 4), R('fg-turtle-armor', [['nw-somdari-baeja', 1], ['turtle-shell', 2], ['golden-serpent-scale', 2], ['bear-fur', 2]], 4),
  R('fg-lingzhi-norigae', [['gogok-norigae', 1], ['lingzhi', 2], ['spirit-orb', 2]], 4), R('fg-dragon-crest', [['dragon-hatstring', 1], ['white-wolf-fang', 2], ['haedongcheong-feather', 2]], 4), R('fg-soul-crown', [['gold-crown', 1], ['spirit-orb', 3], ['owl-feather', 2], ['starlight', 2]], 4),
]
