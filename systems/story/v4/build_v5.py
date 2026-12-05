# -*- coding: utf-8 -*-
"""비령 본편 2권 5~7장 — 「비령_스토리 시트_v3」 스토리 스크립트 시트(858행~)를 장 파일로 만든다.

  python3 systems/story/v4/build_v5.py            (저장소 맨 위에서 · build_v4.py 를 돌린 뒤)

나오는 것
  story-chapters/ch5.json · ch6.json · ch7.json     관리자 [스토리 관리]에서 올리고 공개한다.
  story-data.js                                      바깥 지역(서울 · 물치항) · 상대(백목 · 쌍응수 · 천의 목소리 · 해풍괴) · 5~7장 선택 · 장 칭호를 더한다.

원고 읽는 법은 build_v4.py 와 같다(캐릭터 칸이 빈 줄 = 지문 · (①) 로 시작하는 줄 = 앞 선택에 따라 · PC 줄 = 선택 · 트리거 칸 = 새 단계).
"""
import json, os, re, sys
from xlsx_plain import read_rows, read_merged_speaker_ranges

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
SOURCE = os.environ.get('BIRYEONG_STORY_SOURCE', os.path.join(HERE, 'script_v7.xlsx'))
FIRST, LAST = 858, int(os.environ.get('BIRYEONG_STORY_LAST5', '1503'))
src = [(i, r) for i, r in read_rows(SOURCE, '스토리 스크립트') if FIRST <= i <= LAST]
merged_speaker = read_merged_speaker_ranges(SOURCE, '스토리 스크립트')

CH_OF = lambda c: int(re.match(r'\s*(\d+)장', c).group(1))
SCENE_META = {  # 장면: (id, 곳, 때, 배경)
    '처마 밑의 눈': ('5-1', '생활관 · 앞마당', '2036년 6월 2일 · 아침', 'west'),
    '닭이 먼저 달걀이 먼저?': ('5-2', '강학당 · 별관 1층 → 본관 로비', '다음 목요일', 'east'),
    '빈 칸으로 가는 길': ('5-3', '강학당 · 본관 지하 1층 → 옥상', '보름 뒤', 'east-night'),
    '일백 개의 눈': ('5-4', '서울 · 관측동', '같은 날', 'city'),
    '태어나기 전의 기록': ('5-5', '서울 · 관측동 지하 3층 기록실', '같은 날', 'city-night'),
    '첫 번째 반문': ('5-6', '돌아오는 버스 → 생활관', '그날 저녁', 'west'),
    '장마': ('6-1', '생활관 · 급식실', '2036년 7월', 'west'),
    '문 밖으로': ('6-2', '강학당 · 본관 지하 1층 · 거대한 문', '같은 날', 'east-night'),
    '신 넷': ('6-3', '물치항 · 마을 입구 → 골목 → 종가', '며칠 뒤', 'harbor'),
    '그 소원이 싫어': ('6-4', '물치항 · 산비탈 → 종가', '같은 날', 'harbor'),
    '쌍응수': ('6-5', '물치항 · 해변', '같은 날 · 밤', 'harbor-night'),
    '비에 젖은 밤': ('6-6', '물치항 · 방파제 → 해변', '그날 밤', 'harbor-night'),
    '어머니, 어머니': ('7-1', '생활관 · 매점 → 앞마당 → 기숙사', '2036년 8월', 'west'),
    '서가의 노래': ('7-2', '강학당 · 본관 지하 1층 문헌보관소 → 지하 2층 연구 구역', '며칠 뒤', 'east-night'),
    '목소리 기둥': ('7-3', '본관 지하 2층 · 목소리 기둥 방', '같은 날', 'east-night'),
    '이름 없는 기둥': ('7-4', '본관 지하 2층 · 목소리 기둥 방', '같은 날', 'east-night'),
    '천의 목소리': ('7-5', '본관 지하 2층 · 연구 구역', '같은 날', 'east-night'),
    '생일 축하합니다': ('7-6', '강학당 · 별관 조리실', '그날 저녁', 'east'),
}
SKIP_SCENES = {'우선 위의 이야기까지를 공개하고 서버에서 특정 시간이 되면 이하의 6장(쌍응수부터)을 공개한다.'}   # 시트의 메모 줄
SPEAKER_FIX = {'—': '', '-': ''}
BATTLE_RULE_ROWS = {1016, 1280, 1469}
MASK_UNTIL = 1143   # 「비의 얼굴 인장 가림을 이 지점에서 해제」 — 이 줄 앞까지 비의 얼굴은 인장으로 가린다
CHAPTER_END = {}     # 5~7장 시트에는 「n장─… 종료.」 줄이 아직 없다 — 장의 마지막 줄 뒤에 붙인다
CIRC = '①②③④⑤⑥⑦⑧⑨⑩'

def V(k): return f'visit:{k}'
TRIG = {
    '생활관 - 내 기숙사': dict(w='dorm/my-room', a='생활관의 내 기숙사로 간다', p='생활관 › 기숙사 › 내 기숙사'),
    '생활관 - 내 기숙사로 이동': dict(w='dorm/my-room', a='생활관의 내 기숙사로 간다', p='생활관 › 기숙사 › 내 기숙사'),
    '생활관 - 내 기숙사 이동': dict(w='dorm/my-room', a='생활관의 내 기숙사로 돌아간다', p='생활관 › 기숙사 › 내 기숙사'),
    '생활관 - 앞마당': dict(w='dorm/yard', n=[V('dorm:yard:eaves')], a='생활관 앞마당의 처마 밑을 살핀다', p='생활관 › 기숙사 › 앞마당 › 처마 밑'),
    '생활관 - 앞마당으로 이동': dict(w='dorm/yard', a='생활관 앞마당으로 나간다', p='생활관 › 기숙사 › 앞마당'),
    '[처마 밑의 유리알]을 조사한다': dict(w='any', n=['inspect:st-eave-glass'], a='소지품에서 「처마 밑의 유리알」을 조사한다', p='소지품'),
    '생활관 - 급식실': dict(w='dorm/cafeteria', a='생활관 급식실로 간다', p='생활관 › 기숙사 › 급식실'),
    '생활관 - 급식실로 이동': dict(w='dorm/cafeteria', a='생활관 급식실로 간다', p='생활관 › 기숙사 › 급식실'),
    '생활관 - 매점': dict(w='dorm/store', a='생활관 매점으로 간다', p='생활관 › 기숙사 › 매점'),
    '생활관 - 매점으로 이동': dict(w='dorm/store', a='생활관 매점으로 간다', p='생활관 › 기숙사 › 매점'),
    '강학당 - 별관 - 1층으로 이동': dict(w='annex/explore', a='별관 1층으로 간다', p='강학당 › 별관 탐사 › 1층'),
    '강학당 - 본관 - 1층 - 로비로 이동': dict(w='mainHall/explore', n=[V('mainHall:f1:lobby')], a='본관 1층 로비로 간다', p='강학당 › 본관 탐사 › 1층 › 로비'),
    '강학당 - 본관 - 지하 1층 - 거대한 문': dict(w='mainHall/explore', n=[V('mainHall:b1:escape')], a='본관 지하 1층의 거대한 문으로 간다', p='강학당 › 본관 탐사 › 지하 1층 › 거대한 문'),
    '강학당 - 본관 - 옥상으로 이동': dict(w='mainHall/explore', n=[V('mainHall:roof:door')], a='본관 옥상으로 올라간다', p='강학당 › 본관 탐사 › 옥상 › 문'),
    '산문 - 서울 - 관측동으로 이동': dict(w='out:seoul/obs', a='서울 관측동으로 간다', p='산문 너머 › 바깥 지역 › 서울 › 관측동'),
    '산문 - 서울 - 관측동 - 지하 3층 기록실로 이동': dict(w='out:seoul/records', a='관측동 지하 3층 기록실로 내려간다', p='산문 너머 › 바깥 지역 › 서울 › 관측동 지하 3층 기록실'),
    '‘자신의 이름’을 입력': dict(w='out:seoul/records', n=['say:@me'], a='기록실 화면에 내 이름을 입력한다', p='서울 › 관측동 지하 3층 기록실', here=1),
    '‘연호수’를 입력': dict(w='out:seoul/records', n=['say:연호수'], a='기록실 화면에 「연호수」를 입력한다', p='서울 › 관측동 지하 3층 기록실', here=1),
    '‘서창현’을 입력': dict(w='out:seoul/records', n=['say:서창현'], a='기록실 화면에 「서창현」를 입력한다', p='서울 › 관측동 지하 3층 기록실', here=1),
    '‘윤진서’를 입력': dict(w='out:seoul/records', n=['say:윤진서'], a='기록실 화면에 「윤진서」를 입력한다', p='서울 › 관측동 지하 3층 기록실', here=1),
    '비령산 금역 - 중앙길 - 둘레길 - 교외': dict(w='gym/hike', n=[V('gym:center:loop:outside')], a='뒷산 중앙길 둘레길의 교외로 간다', p='비령산 금역 › 뒷산 › 중앙길 › 둘레길 › 교외'),
    '산문 - 물치항 - 마을 입구로 이동': dict(w='out:mulchi/gate', a='물치항 마을 입구로 간다', p='산문 너머 › 바깥 지역 › 물치항 › 마을 입구'),
    '산문 - 물치항 - 골목 탐사': dict(w='out:mulchi/alley', n=['rescue×50'], a='물치항 골목에서 무너진 집에 갇힌 사람들을 구한다 — 50명', p='물치항 › 골목'),
    '산문 - 물치항 - 종가로 이동': dict(w='out:mulchi/house', a='물치항 종가로 간다', p='물치항 › 종가'),
    '산문 - 물치항 - 산비탈로 이동': dict(w='out:mulchi/slope', a='물치항 산비탈로 간다', p='물치항 › 산비탈'),
    '산문 - 물치항 - 해변으로 이동': dict(w='out:mulchi/beach', a='물치항 해변으로 간다', p='물치항 › 해변'),
    '산문 - 물치항 - 방파제로 이동': dict(w='out:mulchi/breakwater', a='물치항 방파제로 간다', p='물치항 › 방파제'),
    '강학당 - 본관 - 지하 1층 - 문헌보관소': dict(w='mainHall/explore', n=[V('mainHall:b1:archiveB')], a='본관 지하 1층 문헌보관소로 간다', p='강학당 › 본관 탐사 › 지하 1층 › 문헌보관소'),
    '강학당 - 본관 - 지하 2층 - 연구 구역으로 이동': dict(w='mainHall/explore', n=[V('mainHall:b2:lab')], a='본관 지하 2층 연구 구역으로 내려간다 — 문헌보관소 서가 뒤의 계단', p='강학당 › 본관 탐사 › 지하 2층 › 연구 구역'),
    '강학당 - 본관 - 지하 2층 - 연구 구역 - 연구 기록 - C-0417': dict(w='mainHall/explore', n=[V('mainHall:b2:c0417')], a='연구 기록 「C-0417」을 읽는다', p='강학당 › 본관 탐사 › 지하 2층 › 연구 구역 › 연구 기록 C-0417'),
    '강학당 - 본관 - 지하 2층 - 연구 구역 - 연구 기록 - 부록': dict(w='mainHall/explore', n=[V('mainHall:b2:appendix')], a='연구 기록 「부록」을 읽는다', p='강학당 › 본관 탐사 › 지하 2층 › 연구 구역 › 연구 기록 · 부록'),
    '강학당 - 본관 - 지하 2층 - 연구 구역 - 연구 기록 - 마지막 장 (연구 부록, C-0417을 둘 다 열람해야 생긴다.)': dict(w='mainHall/explore', n=[V('mainHall:b2:lastpage')], a='연구 기록 「마지막 장」을 읽는다', p='강학당 › 본관 탐사 › 지하 2층 › 연구 구역 › 연구 기록 · 마지막 장'),
    '강학당 - 본관 - 지하 2층 - 연구 구역 - 목소리 기둥 - 하얀 기둥': dict(w='mainHall/explore', n=[V('mainHall:b2:white')], a='목소리 기둥 방에서 부모의 이름이 적힌 하얀 기둥에 손을 댄다', p='강학당 › 본관 탐사 › 지하 2층 › 목소리 기둥 방 › 하얀 기둥'),
    '강학당 - 본관 - 지하 2층 - 연구 구역 - 목소리 기둥 - 이름 없는 기둥': dict(w='mainHall/explore', n=[V('mainHall:b2:nameless')], a='목소리 기둥 방의 이름 없는 기둥으로 간다', p='강학당 › 본관 탐사 › 지하 2층 › 목소리 기둥 방 › 이름 없는 기둥'),
    '강학당 - 본관 - 지하 2층 - 연구 구역': dict(w='mainHall/explore', n=[V('mainHall:b2:lab')], a='본관 지하 2층 연구 구역으로 돌아간다', p='강학당 › 본관 탐사 › 지하 2층 › 연구 구역'),
    '강학당 - 별관 - 1층 - 조리실로 이동': dict(w='annex/explore', n=[V('annex:f2:cook')], a='별관 조리실로 간다', p='강학당 › 별관 탐사 › 조리실'),
    '메인스토리 전투 종료': None,
}
TRIG_PREFIX = {   # 시트의 트리거 글이 길게 이어지는 것(설명이 붙음)
    '강학당 - 본관 - 수업 - 수업 1회 (미니게임) 완료': dict(w='mainHall/class', n=['lesson'], a='본관 수업을 하나 마친다(점복학 말고 — 이미 오늘 보상을 받았어도 된다)', p='강학당 › 본관 › 수업'),
}
ROW_TRIG = {
    1016: dict(w='out:seoul/obs', n=['battle:baekmok'], a='「백목(百目)」을 물리친다', p='서울 › 관측동'),
    1280: dict(w='out:mulchi/beach', n=['battle:ssang'], a='「쌍응수(雙應獸)」를 물리친다 — 두 머리를 한 턴 안에', p='물치항 › 해변'),
    1469: dict(w='mainHall/explore', n=['battle:cheonseong'], a='「천의 목소리(千聲)」를 물리친다', p='본관 지하 2층 › 연구 구역'),
}
GIVE = {864: {'st-eave-glass': 1}, 958: {'st-white-petal': 1}}   # 그 단계를 마칠 때 받는 것(시트 메모: 866행 유리알 · 987행 흰 꽃잎)
PICK = {1410: {'flag': 'C7-2', 'by': {'1': {'recipes': ['s-palm-charm']}, '2': {'items': {'st-pattern-shard': 1}}}}}   # 목소리 기둥: ① 제작법 · ② 조각
CHOICE_ID = {883: 'C5-1', 921: 'C5-2', 954: 'C5-3', 995: 'C5-4', 1086: 'C5-5',
             1136: 'C6-1', 1254: 'C6-2', 1315: 'C6-3', 1321: 'C6-4',
             1362: 'C7-1', 1414: 'C7-2', 1459: 'C7-3', 1492: 'C7-4'}
CHOICE_Q = {1086: '예측은 미래를 보는 것인가, 정하는 것인가', 1136: '비의 봉인', 1315: '바다는 왜 계속 오는 거야?', 1459: '나 지금 무슨 얼굴 하고 있어요?',
            1362: 'AI 부모 비서를', 1321: '어디부터?'}
# 신들의 다툼 결과(모두의 선택을 모아 관리자가 [스토리 관리]에서 공개한다) — (산신 승)/(용왕 승) · (조상신 승)/(저승차사 승)
OUTCOME = {'산신 승': ('V6-1', 1), '용왕 승': ('V6-1', 2), '조상신 승': ('V6-2', 1), '저승차사 승': ('V6-2', 2)}
OUTCOME_VOTES = {
    'V6-1': {'ch': 6, 'scene': '쌍응수', 'q': '산과 바다의 다툼 — 이긴 쪽', 'o': ['산신', '용왕'], 'vote': 1, 'outcome': 1, 'from': 'C6-2'},
    'V6-2': {'ch': 6, 'scene': '쌍응수', 'q': '종가의 아이 — 이긴 쪽', 'o': ['조상신', '저승차사'], 'vote': 1, 'outcome': 1, 'from': 'C6-2'},
}
NARR_FORCE = {1313}   # 시트에서 화자 칸이 아래 지문 줄까지 합쳐져 있다(「파도 소리가 한참 이어졌다…」는 지문)
TEXT_FIX = {1362: ("AI 부모 비서'를─", 'AI 부모 비서를─'), 1313: ('껍찔째', '껍질째')}

def parse_choice(text):
    t = text.strip()
    m = re.match(r'^(.*?)[─—]\s*(?=[①-⑩])', t)
    q = m[1].strip().strip("'") if m else ''
    rest = t[m.end():] if m else t
    opts = [re.sub(r'^\((.*)\)$', r'\1', o.strip()) for o in re.split(r'[①-⑩]', rest) if o.strip()]
    return q, opts

def cond_of(text, last_choice):
    m = re.match(r'^\(([①-⑩]+)\)\s*|^([①-⑩]+)\s*', text)
    if m and last_choice:
        nums = [CIRC.index(c) + 1 for c in (m[1] or m[2])]
        return text[m.end():], [{'flag': last_choice, 'in': nums}]
    m = re.match(r'^\((산신 승|용왕 승|조상신 승|저승차사 승)\)\s*', text)
    if m:
        f, v = OUTCOME[m[1]]
        return text[m.end():], [{'flag': f, 'in': [v]}]
    return text, None

rows, cur = [], {'ch': 0, 'scene': ''}
for i, r in src:
    _, vol, ch, scene, char, text, trig, act, memo = (list(r) + [None] * 11)[:9]
    if ch: cur['ch'] = CH_OF(str(ch))
    if scene: cur['scene'] = str(scene).strip()
    if cur['scene'] in SKIP_SCENES: continue
    if not any([char, text, trig]): continue
    rows.append(dict(row=i, ch=cur['ch'], scene=cur['scene'], char=str(char or '').strip(), text=str(text or '').strip(), trig=str(trig or '').strip(), act=str(act or '').strip()))

scenes, order, choices = {}, [], {}
last_choice = None; cur_scene = None
for r in rows:
    if r['scene'] not in SCENE_META: sys.exit(f'장면 정보가 없다: {r["scene"]} (행 {r["row"]})')
    sid, place, time, bg = SCENE_META[r['scene']]
    if cur_scene != sid:
        cur_scene = sid
        scenes[sid] = {'id': sid, 'ch': r['ch'], 'vol': 2, 'title': r['scene'], 'place': place, 'time': time, 'bg': bg, 'lines': [], 'steps': [], '_trig': [], '_rules': {}}
        order.append(sid)
    sc = scenes[sid]
    if r['trig']: sc['_trig'].append((len(sc['lines']), r['trig'], r['row']))
    text = r['text']
    if r['row'] in TEXT_FIX: text = text.replace(*TEXT_FIX[r['row']])
    if r['row'] in BATTLE_RULE_ROWS:
        sc['_rules'][r['row']] = text; continue
    if not text: continue
    char = '' if r['row'] in NARR_FORCE else (r['char'] or merged_speaker.get(r['row'], ''))
    ln = {}
    fx = []
    for paren in re.findall(r'\(([^)]*)\)', r['act']):
        fx.append('corner' if '구석' in paren else 'italic' if '이탤릭' in paren else 'note:' + paren)
    act_text = re.sub(r'\([^)]*\)', '', r['act']).strip()
    if char == 'PC':
        q, opts = parse_choice(text)
        cid = CHOICE_ID[r['row']]
        q = q or CHOICE_Q.get(r['row'], '')
        ln.update({'t': 'choice', 'id': cid, 'q': q, 'o': opts})
        choices[cid] = {'ch': r['ch'], 'scene': r['scene'], 'q': q, 'o': opts}
        last_choice = cid
    else:
        text, cond = cond_of(text, last_choice)
        if cond: ln['c'] = cond
        who = SPEAKER_FIX.get(char, char) if char else ''
        unk = False
        m = re.match(r'^\?\?\?$', who)
        if m: who, unk = '???', True
        if not who: ln.update({'t': 'n', 'x': text})
        else:
            t = 'b' if who == '비령' else 'news' if who == '뉴스 앵커' else 'say'
            ln.update({'t': t, 'x': text})
            if t in ('say', 'news'): ln['w'] = who
            if who == '비' and r['row'] < MASK_UNTIL: ln['mask'] = 1
    if act_text: ln['a'] = act_text
    if fx: ln['fx'] = fx
    sc['lines'].append(ln)

# 장의 끝 표제
for chn in (5, 6, 7):
    last = [s for s in order if scenes[s]['ch'] == chn][-1]
    scenes[last]['lines'].append({'t': 'end', 'ch': chn})

for sid in order:
    sc = scenes[sid]; trigs = sc.pop('_trig'); rules = sc.pop('_rules')
    steps = []
    for k, (at, trig, row) in enumerate(trigs):
        o = ROW_TRIG.get(row)
        if o is None and trig in TRIG: o = TRIG[trig]
        elif o is None:
            o = next((v for p, v in TRIG_PREFIX.items() if trig.startswith(p)), 'missing')
            if o == 'missing': sys.exit(f'모르는 트리거 (행 {row}): {trig}')
        end = trigs[k + 1][0] if k + 1 < len(trigs) else len(sc['lines'])
        if o is None:
            if steps[-1].get('l'): steps[-1]['pre'] = steps[-1]['l']
            steps[-1]['l'] = [at, end]; continue
        st = {'k': '이동', 'a': o['a'], 'p': o['p'], 'w': o['w']}
        if o.get('n'): st['n'] = list(o['n'])
        if o.get('here'): st['here'] = 1
        if any(n.startswith('battle:') for n in st.get('n', [])):
            st['k'] = '전투'; rr = [rules[x] for x in sorted(rules) if row <= x < row + 4]
            if rr: st['rule'] = re.sub(r'^보스 ', '', rr[0])
        if any(n.startswith(('act:', 'rescue', 'lesson', 'say:')) for n in st.get('n', [])): st['k'] = '행동'
        if row in GIVE: st['give'] = GIVE[row]
        if row in PICK: st['pick'] = PICK[row]
        if at < end: st['l'] = [at, end]
        steps.append(st)
    sc['steps'] = steps
    first = next((i for i, ln in enumerate(sc['lines']) if ln['t'] in ('n', 'say', 'b', 'news')), None)
    sc['post'] = re.sub(r'OO', '당신', sc['lines'][first]['x'])[:60] if first is not None else ''

TITLES = {5: '관찰자의 눈', 6: '신들의 불화', 7: '천 개의 목소리'}
for chn in (5, 6, 7):
    part = {'format': 'biryeong-chapter', 'version': 'v5', 'ch': chn, 'title': TITLES[chn], 'scenes': [scenes[s] for s in order if scenes[s]['ch'] == chn]}
    open(os.path.join(ROOT, 'story-chapters', f'ch{chn}.json'), 'w', encoding='utf8').write(json.dumps(part, ensure_ascii=False, indent=1))

# ── story-data.js 에 더하기 ──
REGIONS = {
    'seoul': {'name': '서울', 'sub': '비령 관측동', 'spots': [
        {'id': 'obs', 'name': '관측동', 'desc': '회색 건물, 회색 복도. 천장마다 같은 렌즈가 매달려 있다.'},
        {'id': 'records', 'name': '관측동 지하 3층 기록실', 'desc': '벽 한 면이 전부 화면이다. 1기 학생 전원의 기록이 흘러간다.'}]},
    'mulchi': {'name': '물치항', 'sub': '물에 잠긴 바닷가 마을', 'spots': [
        {'id': 'gate', 'name': '마을 입구', 'desc': '짠물과 흙탕물이 마을 한가운데서 부딪친다.'},
        {'id': 'alley', 'name': '골목', 'desc': '무너진 담과 벽이 쏟아진 집들. 누군가 안에서 문을 두드린다.'},
        {'id': 'house', 'name': '종가', 'desc': '물이 들지 않은 마지막 집. 마루에 젖은 사람들이 모여 있다.'},
        {'id': 'slope', 'name': '산비탈', 'desc': '산이 흙을 쏟아내는 비탈. 빗소리에 목소리가 묻힌다.'},
        {'id': 'beach', 'name': '해변', 'desc': '파도가 방파제를 넘어 모래를 끌고 간다.'},
        {'id': 'breakwater', 'name': '방파제', 'desc': '부서진 테트라포드 위로 밤바다가 쉼 없이 온다.'}]},
}
FOES = {
    'baekmok': {'tier': 5, 'i': 2, 'name': '백목(百目)', 'blurb': '관측동 방위 체계. 백 개의 렌즈가 한 몸이 되었다.'},
    'ssang': {'tier': 6, 'i': 2, 'name': '쌍응수(雙應獸)', 'blurb': '산신과 용왕의 응답이 엉겨 생긴 머리 둘 달린 짐승.'},
    'cheonseong': {'tier': 7, 'i': 2, 'name': '천의 목소리(千聲)', 'blurb': '기둥에 갇힌 수많은 부모의 목소리가 한 몸이 되었다.'},
    'haepung': {'tier': 4, 'i': 1, 'name': '해풍괴', 'blurb': '무너진 집 사이를 떠도는 짠바람의 괴이.'},
}
CH_TITLES = [('st-ch5', '관찰자의 눈', '본편 5장 「관찰자의 눈」을 지나온 이.', 4, 16),
             ('st-ch6', '신들의 불화', '본편 6장 「신들의 불화」를 지나온 이.', 4, 18),
             ('st-ch7', '천 개의 목소리', '본편 7장 「천 개의 목소리」를 지나온 이.', 4, 20)]
path = os.path.join(ROOT, 'story-data.js')
js = open(path, encoding='utf8').read()
m = re.search(r'window\.BIRYEONG_QUESTS = (\{.*?\});\n', js, re.S)
data = json.loads(m.group(1))
data['regions'].update(REGIONS)
data['foes'].update(FOES)
data['choices'].update(choices)
data['choices'].update(OUTCOME_VOTES)
js = js[:m.start(1)] + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + js[m.end(1):]
# 장 칭호(5~7장): 4장까지의 칭호 목록 뒤에 잇는다
js = re.sub(r'(\["st-ch4", [^\]]*\])(\]\))', lambda mm: mm[1] + ''.join(', ' + json.dumps(list(t), ensure_ascii=False) for t in CH_TITLES) + mm[2], js, count=1) if '"st-ch5"' not in js else js
open(path, 'w', encoding='utf8').write(js)
print('장면', {c: [s for s in order if scenes[s]['ch'] == c] for c in (5, 6, 7)})
print('줄', sum(len(scenes[s]['lines']) for s in order), '단계', sum(len(scenes[s]['steps']) for s in order), '선택', len(choices))
