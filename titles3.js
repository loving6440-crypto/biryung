/* 비령 V.01-75 — 낚시 업적 11 · (V.01-77) 내 기숙사 도전과제. titles2.js 다음, titles-final.js 앞에 읽는다. */
(() => {
  'use strict';
  const T = window.BIRYEONG_TITLES, A = window.BIRYEONG_ACHIEVEMENTS, G = window.BIRYEONG_ACHIEVEMENT_GROUPS;
  const TEXT = {
    sell: (v) => `매점에 팔 때 ${v}% 더 받는다`, dailyMoney: (v) => `하루 첫 접속 때 ${v}냥`, gatherBonus: (v) => `개척 채집 · 수렵 성공 때 ${v}% 확률로 하나 더`, itemSave: (v) => `아이템을 쓸 때 ${v}% 확률로 줄지 않는다`,
    cookBonus: (v) => `조리 때 ${v}% 확률로 하나 더`, winMoney: (v) => `전투에서 이겨 받는 냥 +${v}%`, statRefund: (v) => `육조를 올릴 때 쓴 영력의 ${v}%가 돌아온다`, wakeSpirit: (v) => `잠을 끝까지 자고 일어나면 영력 +${v}`, regen: (v) => `영력 자연 회복 +${v}%`,
  };
  const STAT = { insight: '안목', aggression: '호전', endurance: '인내', control: '절제', agility: '신속', comprehension: '이해' };
  const add = (group, rows) => rows.forEach(([id, name, desc, hint, when, title, tdesc, tier, type, v]) => {
    const [k, key] = type.split(':');
    T.push({ id: `t-${id}`, name: title, desc: tdesc, from: 'achievement', tier, perk: key ? { type: 'stat', key, v } : { type: k, v }, perkText: key ? `${STAT[key]} +${v}` : TEXT[k](v) });
    A.push({ id, group, name, desc, hint, when, title: `t-${id}` });
  });
  G.push({ id: 'fishing', name: '낚시' });
  add('fishing', [
    ['f-first', '첫 입질', '찌가 처음으로 가라앉았다.', '물고기를 한 마리 낚는다.', { count: 'fishKinds', n: 1 }, '찌 보는 아이', '물가에 앉으면 말수가 준다.', 1, 'sell', 2],
    ['f-kind30', '어보 서른 장', '어보에 서른 가지 물고기를 적었다.', '서로 다른 물고기 30종을 낚는다.', { count: 'fishKinds', n: 30 }, '어보 필사생', '물고기 이름을 손이 먼저 안다.', 2, 'cookBonus', 3],
    ['f-junk30', '용왕의 청소부', '물속에서 물고기 말고 다른 것만 서른 번 건졌다.', '잡동사니를 30번 낚는다.', { count: 'fishJunk', n: 30 }, '물밑 청소부', '이것도 누군가에겐 필요하다.', 2, 'sell', 3],
    ['f-wait', '기다림의 기술', '걸어 두고 넣어 두고, 백 마리를 거두었다.', '자리낚시와 통발로 100마리를 거둔다.', { count: 'fishIdle', n: 100 }, '기다리는 사람', '서두르는 쪽이 진다.', 3, 'regen', 5],
    ['f-guard', '물귀신과 눈싸움', '낚시터 네 곳의 괴이를 만났다.', '서로 다른 낚시터 4곳에서 괴이를 낚아 놓아주거나 끌어올린다.', { pset: 'fishGuards', n: 4 }, '물밑의 말벗', '물속에서도 이름을 불러 준다.', 3, 'winMoney', 5],
    ['f-big', '월척이로다', '대물만 열두 종을 낚았다.', '대물(그 어종의 가장 큰 축) 12종을 낚는다.', { count: 'fishBig', n: 12 }, '월척꾼', '팔을 벌려 크기를 말하면 다들 웃는다.', 3, 'stat:endurance', 2],
    ['f-legend1', '전설의 꼬리', '이야기로만 듣던 것을 낚아 올렸다.', '전설 물고기를 한 마리 낚는다.', { count: 'fishLegends', n: 1 }, '전설을 본 사람', '봤다고 말하면 아무도 믿지 않는다.', 3, 'itemSave', 3],
    ['f-kind200', '이백 갈래 물길', '비령산 물길의 절반을 넘게 적었다.', '서로 다른 물고기 200종을 낚는다.', { count: 'fishKinds', n: 200 }, '물길의 서기', '물빛만 보고 무엇이 사는지 안다.', 4, 'cookBonus', 7],
    ['f-master', '강태공', '낚시 숙련이 끝에 닿았다.', '낚시 숙련 20에 이른다.', { count: 'fishLevel', n: 20 }, '비령 강태공', '바늘이 곧아도 상관없다.', 4, 'stat:agility', 3],
    ['f-mercy', '돌려보내는 손', '전설을 열 번 물로 돌려보냈다.', '전설 물고기를 10번 놓아준다.', { count: 'fishLegendRel', n: 10 }, '물의 은인', '물가에 서면 잔물결이 먼저 인사한다.', 4, 'stat:comprehension', 3],
    ['f-legend24', '살아 있는 어보', '비령의 전설 스물넷을 모두 만났다.', '전설 물고기 24종을 모두 낚는다.', { count: 'fishLegends', n: 24 }, '용왕의 벗', '용왕이 술상을 차려 두었다는 소문이 있다.', 5, 'stat:insight', 5],
  ]);
  // V.01-76 내 기숙사
  G.push({ id: 'dorm', name: '내 기숙사' });
  add('dorm', [
    ['r-first', '첫 살림', '빈 방에 처음으로 무언가를 놓았다.', '내 기숙사에 가구를 하나 놓는다.', { count: 'roomPlaced', n: 1 }, '방 주인', '이름표를 붙이지 않아도 내 방이다.', 1, 'dailyMoney', 3],
    ['r-obang', '오방이 깃든 방', '다섯 방위가 제 색을 찾았다.', '방의 다섯 방위에 제 색의 가구를 모두 놓는다.', { count: 'roomObang', n: 1 }, '오방이 깃든 방', '문을 열면 공기가 고르다.', 3, 'regen', 5],
    ['r-wide', '더는 넓힐 수 없는 방', '사감이 이제 벽이 없다고 했다.', '방을 10×10까지 넓힌다.', { count: 'roomWide', n: 1 }, '사감의 단골', '자를 들고 다니는 사감이 먼저 인사한다.', 3, 'sell', 5],
    ['r-feat10', '별난 방', '방 도전과제를 열 가지 이루었다.', '방 도전과제 10가지를 한 번씩 이룬다.', { count: 'roomFeats', n: 10 }, '별난 방 주인', '구경 온 사람이 문 앞에서 한참 서 있다.', 4, 'stat:control', 3],
  ]);
  // 모든 도전과제를 한 번씩: 기능 없는 칭호
  { const text = '기능은 없다. 이것은 자신을 증명할 수단일 뿐이다.'; T.push({ id: 't-r-all', name: '개집살이', desc: text, from: 'achievement', tier: 6, noPerk: true, perkText: text }); A.push({ id: 'r-all', group: 'dorm', name: '이게 사람집이여?', desc: '사람이 할 수 있는 모든 방을 만들어 보았다.', hint: '방 도전과제 21가지를 모두 한 번씩 이룬다.', when: { count: 'roomFeats', n: 21 }, title: 't-r-all' }); }
  window.BIRYEONG_ADD_ACHIEVEMENTS = add;
})();
