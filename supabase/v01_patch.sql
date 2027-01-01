-- ═══════════════════════════════════════════════════════════════════
--  비령 V.01 서버 패치 (운영 DB에 그대로 붙여 넣고 [Run] — 여러 번 실행해도 안전하다)
--
--  schema.sql 맨 끝에도 같은 내용이 들어 있다. 새 DB는 schema.sql 하나만 실행하면 된다.
--  이미 D.06.6 ~ D.06.18 중 일부를 적용한 운영 DB도 이 파일 하나만 실행하면 V.01 상태가 된다.
--  (D.06.15 · D.06.16 · D.06.18 파일을 따로 다시 실행할 필요 없다. 그 파일들은 기록으로만 남긴다.)
--
--  하는 일
--   1) 선택 수정 1회(edit_count) · 내 선택 조회/수정 함수 (D.06.15에서 「복구」 부분만 뺀 것)
--   2) 관리자 삭제 표 차단(story_choice_exclusions) · 탈퇴 계정 표 정리 · 집계 일원화 (D.06.18)
--   3) 본편 분기(C숫자-숫자)가 아닌 줄(EV-* 이벤트 선택 등)이 집계에 섞여 있으면 지운다
--   4) 관리자 코드: 같은 곳(IP)에서 서로 다른 틀린 코드 5번 → 1시간 동안 코드 확인 자체를 막는다
--      (관리자 계정으로 로그인해 쓰는 token: 경로는 세지 않는다)
--   5) 접속 주소(ip) 판별을 Cloudflare 실제 주소 → X-Forwarded-For 첫 항목 순으로 바꾼다
--   6) 대화 로그 내려받기 전용 함수(1000건씩 · 분당 60쪽 제한, 방 정보는 첫 쪽에만)
--   7) bry_status 버전 'V.01'
--   8) 모바일 · 컴퓨터 기록 맞추기: 다른 기기가 그 사이 올린 기록을 덮어쓰지 않는다(bry_save_put 에 p_base)
--   9) 한 주를 일요일 ~ 토요일로(랭킹 주차) — 이번 주 기록은 그대로 이어진다
--  10) 비밀번호 잊었을 때 임시 비밀번호(로그인 화면 → 관리자가 전해 준다)
--  11) 기록 지킴: 빈 기록이 진행한 기록을 덮지 못한다 · 덮기 전 기록을 따로 남겨 관리자가 되돌린다
--  12) 동아리 탈퇴 · 재가입 처리 중 표시 · 관리자 한마디 지우기
--  지우는 데이터: 3)의 비본편 줄, 탈퇴 계정의 표, 관리자가 지운 표가 남아 있던 경우 그 줄. 그 밖에는 건드리지 않는다.
-- ═══════════════════════════════════════════════════════════════════
begin;

-- ── 1) 선택 수정 1회 ─────────────────────────────────────────────
alter table public.story_choices add column if not exists edit_count smallint not null default 0;
alter table public.story_choices drop constraint if exists story_choices_edit_count_check;
alter table public.story_choices add constraint story_choices_edit_count_check check (edit_count between 0 and 1);
revoke insert, update, delete on public.story_choices from anon, authenticated;
drop policy if exists choices_insert on public.story_choices;
drop policy if exists choices_update on public.story_choices;

-- 본편 분기 이름 규칙(story-data.js 의 D.choices: C0-1 … C4-6, 앞으로 늘어날 장도 같은 꼴)
create or replace function biryeong_private.story_branch_ok(p_branch text) returns boolean
  language sql immutable as $$ select coalesce(p_branch, '') ~ '^C[0-9]{1,2}-[0-9]{1,2}$' $$;

create or replace function public.bry_story_choice_mine(p_token text) returns jsonb
language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  perform throttle_do('choice-read:'||a.id, 30, 60);
  return (select coalesce(jsonb_agg(jsonb_build_object('branch',branch,'option',option,'edit_count',edit_count)), '[]'::jsonb)
    from public.story_choices where account=a.username);
end $$;

create or replace function public.bry_story_choice_edit(p_token text,p_branch text,p_option smallint) returns jsonb
language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); c public.story_choices;
begin
  if not story_branch_ok(p_branch) or p_option not between 1 and 12 then raise exception 'invalid_value'; end if;
  perform throttle_do('choice-edit:'||a.id, 8, 60);
  select * into c from public.story_choices where account=a.username and branch=p_branch for update;
  if not found then return jsonb_build_object('ok',false,'error','선택 기록이 없습니다. 집계 새로고침 후 시도하세요.'); end if;
  if c.edit_count >= 1 then return jsonb_build_object('ok',false,'error','이미 1회 수정했습니다.','option',c.option,'edit_count',1); end if;
  if c.option = p_option then return jsonb_build_object('ok',false,'error','기존 선택과 다른 항목을 골라야 합니다.','option',c.option,'edit_count',0); end if;
  update public.story_choices set option=p_option, edit_count=1, updated_at=now()
    where player_id=c.player_id and branch=c.branch;
  return jsonb_build_object('ok',true,'option',p_option,'edit_count',1);
end $$;
revoke all on function public.bry_story_choice_mine(text) from public;
revoke all on function public.bry_story_choice_edit(text,text,smallint) from public;
grant execute on function public.bry_story_choice_mine(text), public.bry_story_choice_edit(text,text,smallint) to anon, authenticated;

-- ── 2) 관리자 삭제 표 차단 · 탈퇴 계정 정리 · 집계 일원화 ─────────────
create table if not exists biryeong_private.story_choice_exclusions (
  account text not null, branch text not null,
  deleted_at timestamptz not null default now(),
  primary key (account, branch)
);
alter table biryeong_private.story_choice_exclusions enable row level security;
revoke all on biryeong_private.story_choice_exclusions from public, anon, authenticated;

delete from public.story_choices c
  where not exists (select 1 from biryeong_private.accounts a where a.username = c.account);
delete from biryeong_private.story_choice_exclusions x
  where not exists (select 1 from biryeong_private.accounts a where a.username = x.account);
-- 관리자가 지운 표가 (D.06.15 복구 재실행 등으로) 되살아나 있으면 다시 지운다
delete from public.story_choices c using biryeong_private.story_choice_exclusions x
  where x.account = c.account and x.branch = c.branch;

-- ── 3) 본편 분기가 아닌 줄 · 선택지 수를 넘는 줄 정리 ────────────────
delete from public.story_choices where not biryeong_private.story_branch_ok(branch);
delete from public.story_choices c using (values
  ('C0-1',10),('C0-2',2),('C1-1',3),('C1-2',3),('C2-1',3),('C2-2',3),('C2-3',3),('C3-1',3),('C3-2',2),
  ('C3-3',4),('C3-4',2),('C4-1',3),('C4-2',3),('C4-3',3),('C4-4',2),('C4-5',3),('C4-6',2)) k(branch, n)
  where c.branch = k.branch and c.option > k.n;

create or replace function biryeong_private.story_choices_on_account_delete()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, biryeong_private as $$
begin
  delete from public.story_choices where account = old.username;
  delete from biryeong_private.story_choice_exclusions where account = old.username;
  return old;
end $$;
drop trigger if exists bry_cleanup_story_votes_on_delete on biryeong_private.accounts;
create trigger bry_cleanup_story_votes_on_delete after delete on biryeong_private.accounts
  for each row execute function biryeong_private.story_choices_on_account_delete();
revoke all on function biryeong_private.story_choices_on_account_delete() from public, anon, authenticated;

create or replace view public.story_tally with (security_invoker = off) as
  select c.branch, c.option, count(*)::int as votes
  from public.story_choices c
  join biryeong_private.accounts a on a.username = c.account
  group by c.branch, c.option;
grant select on public.story_tally to anon, authenticated;

create or replace function public.bry_story_choice(p_token text, p_branch text, p_option smallint)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := biryeong_private.who(p_token); c public.story_choices;
begin
  if not biryeong_private.story_branch_ok(p_branch) or p_option not between 1 and 12 then raise exception 'invalid_value'; end if;
  perform biryeong_private.throttle_do('choice:'||a.id, 30, 60);
  if exists (select 1 from biryeong_private.story_choice_exclusions where account = a.username and branch = p_branch) then
    return jsonb_build_object('ok', true, 'option', p_option, 'edit_count', 1, 'removed_by_admin', true);
  end if;
  insert into public.story_choices(player_id, account, branch, option)
    values (md5('biryeong-choice:'||a.id)::uuid, a.username, p_branch, p_option)
    on conflict do nothing;
  select * into c from public.story_choices where account = a.username and branch = p_branch;
  if not found then raise exception 'choice_not_recorded'; end if;
  return jsonb_build_object('ok', true, 'option', c.option, 'edit_count', c.edit_count);
end $$;
revoke all on function public.bry_story_choice(text,text,smallint) from public, anon, authenticated;
grant execute on function public.bry_story_choice(text,text,smallint) to anon, authenticated;

-- ── 5) 접속 주소 ──────────────────────────────────────────────────
-- Supabase 앞단(Cloudflare)이 넣는 cf-connecting-ip 는 사용자가 바꿀 수 없다.
-- 없으면 Supabase 안내대로 X-Forwarded-For 의 첫 항목. (D.06.6 은 마지막 항목 = 중계 서버 주소라
-- 모든 학생이 한 주소로 묶여, 로그인 실패 40번이면 모두가 막힐 수 있었다)
create or replace function biryeong_private.ip() returns text language sql stable as $$
  with h as (select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json as j)
  select coalesce(
    nullif(btrim(j ->> 'cf-connecting-ip'), ''),
    nullif(btrim(split_part(coalesce(j ->> 'x-forwarded-for', ''), ',', 1)), ''),
    'unknown') from h
$$;

-- ── 4) 관리자 코드 5번 실패 → 1시간 잠금 ─────────────────────────────
create table if not exists biryeong_private.admin_code_fails (
  subject text not null, code_hash text not null, at timestamptz not null default now(),
  primary key (subject, code_hash)
);
create table if not exists biryeong_private.admin_code_locks (
  subject text primary key, until timestamptz not null
);
alter table biryeong_private.admin_code_fails enable row level security;
alter table biryeong_private.admin_code_locks enable row level security;
revoke all on biryeong_private.admin_code_fails, biryeong_private.admin_code_locks from public, anon, authenticated;

-- 'ok' | 'bad' | 'locked'.  같은 틀린 코드를 여러 번(화면이 한꺼번에 부르는 여러 함수) 보내도 1번으로 센다.
-- 잠금 대상: 'ip:주소'(5번) · 'acct:계정'(5번, 로그인 때 관리자 되기) · 'all'(어디서든 100번 — 여러 주소를 돌려 쓰는 공격 막기)
create or replace function biryeong_private.admin_code_check(p_code text, p_subjects text[]) returns text
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare s text; hc text := h(coalesce(p_code, '')); n int;
begin
  delete from admin_code_locks where until <= now();
  delete from admin_code_fails where at < now() - interval '1 hour';
  if exists (select 1 from admin_code_locks where subject = any(p_subjects)) then return 'locked'; end if;
  if exists (select 1 from admin_secret where code_hash = hc) then return 'ok'; end if;
  if coalesce(p_code, '') = '' then return 'bad'; end if;
  foreach s in array p_subjects loop
    insert into admin_code_fails (subject, code_hash) values (s, hc)
      on conflict (subject, code_hash) do update set at = now();
    select count(*) into n from admin_code_fails where subject = s;
    if n >= (case when s = 'all' then 100 else 5 end) then
      insert into admin_code_locks (subject, until) values (s, now() + interval '1 hour')
        on conflict (subject) do update set until = excluded.until;
      delete from admin_code_fails where subject = s;
    end if;
  end loop;
  if exists (select 1 from admin_code_locks where subject = any(p_subjects)) then return 'locked'; end if;
  return 'bad';
end $$;
revoke all on function biryeong_private.admin_code_check(text, text[]) from public, anon, authenticated;

-- 실패해도 예외를 던지지 않는다(던지면 실패 기록까지 되돌아간다). 대신 응답 상태를 403/429 로 바꾼다.
create or replace function public.story_admin_ok(p_code text) returns boolean
  language plpgsql security definer set search_path = public, biryeong_private as $$
declare r text;
begin
  if coalesce(p_code, '') like 'token:%' then
    if exists (select 1 from biryeong_private.sessions s join biryeong_private.accounts a on a.id = s.account_id
               where s.token_hash = biryeong_private.h(substr(p_code, 7)) and s.expires_at > now() and a.role = 'admin') then
      return true;
    end if;
    perform set_config('response.status', '403', true);
    return false;
  end if;
  r := biryeong_private.admin_code_check(p_code, array['ip:' || biryeong_private.ip(), 'all']);
  if r = 'ok' then return true; end if;
  perform set_config('response.status', case when r = 'locked' then '429' else '403' end, true);
  return false;
end $$;
revoke all on function public.story_admin_ok(text) from public, anon, authenticated;

create or replace function public.story_admin_list(p_code text)
returns table(ch smallint, title text, open_at timestamptz, has_content boolean, updated_at timestamptz)
language plpgsql security definer set search_path = public, biryeong_private as $$
begin
  if not public.story_admin_ok(p_code) then return; end if;
  return query select c.ch, c.title, c.open_at, c.content is not null, c.updated_at from public.story_chapters c order by c.ch;
end $$;

create or replace function public.story_admin_set(p_code text, p_ch smallint, p_title text, p_content jsonb, p_open_at timestamptz, p_mode text)
returns void language plpgsql security definer set search_path = public, biryeong_private as $$
begin
  if not public.story_admin_ok(p_code) then return; end if;
  if p_ch is null or p_ch not between 1 and 30 then raise exception 'invalid chapter'; end if;
  if p_mode = 'content' then
    if p_content is null or jsonb_typeof(p_content) <> 'object' then raise exception 'invalid content'; end if;
    insert into public.story_chapters(ch, title, content, updated_at) values (p_ch, coalesce(p_title, ''), p_content, now())
      on conflict (ch) do update set title = excluded.title, content = excluded.content, updated_at = now();
  elsif p_mode = 'open' then
    if not exists (select 1 from public.story_chapters where ch = p_ch and content is not null) then raise exception 'chapter file missing'; end if;
    update public.story_chapters set open_at = p_open_at, updated_at = now() where ch = p_ch;
  else raise exception 'unknown mode'; end if;
end $$;

create or replace function public.story_admin_routes(p_code text)
returns setof public.story_routes language plpgsql security definer set search_path = public, biryeong_private as $$
begin
  if not public.story_admin_ok(p_code) then return; end if;
  return query select * from public.story_routes order by flag;
end $$;

create or replace function public.story_admin_route(p_code text, p_flag text, p_option smallint, p_open_at timestamptz)
returns void language plpgsql security definer set search_path = public, biryeong_private as $$
begin
  if not public.story_admin_ok(p_code) then return; end if;
  if length(coalesce(p_flag, '')) not between 1 and 100 or (p_option is not null and p_option not between 1 and 12) then raise exception 'invalid route'; end if;
  insert into public.story_routes(flag, option, open_at, updated_at)
    values (p_flag, p_option, case when p_option is null then null else p_open_at end, now())
    on conflict (flag) do update set option = excluded.option, open_at = excluded.open_at, updated_at = now();
end $$;

create or replace function public.story_admin_names(p_code text)
returns table(username text, display_name text) language plpgsql security definer set search_path = public, biryeong_private as $$
begin
  if not public.story_admin_ok(p_code) then return; end if;
  return query select a.username::text, a.display_name::text from biryeong_private.accounts a;
end $$;

create or replace function public.story_admin_choices(p_code text) returns jsonb
language plpgsql security definer set search_path = pg_catalog, biryeong_private, public as $$
begin
  if not public.story_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'admin_code'); end if;
  return (select coalesce(jsonb_agg(to_jsonb(c) order by c.updated_at desc), '[]'::jsonb)
    from (select v.account, a.display_name as name, v.branch, v.option, v.updated_at, v.player_id, v.edit_count
      from public.story_choices v join biryeong_private.accounts a on a.username = v.account
      order by v.updated_at desc limit 10000) c);
end $$;

create or replace function public.story_admin_choice_delete(p_code text, p_account text, p_branch text)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, biryeong_private as $$
declare n int;
begin
  if not public.story_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'admin_code'); end if;
  if coalesce(p_account, '') = '' or length(p_account) > 80 or coalesce(p_branch, '') !~ '^[A-Za-z0-9_-]{1,48}$' then
    raise exception 'invalid_value';
  end if;
  insert into biryeong_private.story_choice_exclusions(account, branch) values (p_account, p_branch)
    on conflict (account, branch) do update set deleted_at = now();
  delete from public.story_choices where account = p_account and branch = p_branch;
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'deleted', n);
end $$;

revoke all on function public.story_admin_list(text), public.story_admin_set(text,smallint,text,jsonb,timestamptz,text),
  public.story_admin_routes(text), public.story_admin_route(text,text,smallint,timestamptz), public.story_admin_names(text),
  public.story_admin_choices(text), public.story_admin_choice_delete(text,text,text) from public;
grant execute on function public.story_admin_list(text), public.story_admin_set(text,smallint,text,jsonb,timestamptz,text),
  public.story_admin_routes(text), public.story_admin_route(text,text,smallint,timestamptz), public.story_admin_names(text),
  public.story_admin_choices(text), public.story_admin_choice_delete(text,text,text) to anon, authenticated;

-- 로그인 때 관리자 코드로 관리자 되기: 계정 · 주소 · 전체 모두 같은 잠금을 쓴다.
create or replace function public.bry_claim_admin(p_token text, p_code text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); r text;
begin
  r := admin_code_check(p_code, array['acct:' || a.id, 'ip:' || ip(), 'all']);
  if r = 'locked' then return jsonb_build_object('ok', false, 'error', 'admin_locked'); end if;
  if r <> 'ok' then return jsonb_build_object('ok', false, 'error', 'admin_code'); end if;
  update accounts set role = 'admin' where id = a.id;
  perform log(a, 'claim_admin', a.username, '');
  return jsonb_build_object('ok', true);
end $$;

-- ── 6) 대화 로그 내려받기 ──────────────────────────────────────────
-- 화면용 bry_room_msgs 는 300건마다 방 정보(room_json)를 다시 만든다. 내려받기는 1000건씩, 방 정보는 첫 쪽에만.
-- 한 계정이 1분에 60쪽(=6만 건)까지. 넘으면 too_many_requests → 화면이 잠시 쉬었다 이어 받는다.
create or replace function public.bry_room_msgs_export(p_token text, p_room bigint, p_after bigint default 0) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); r biryeong_private.rooms; ms jsonb; n int;
begin
  perform throttle_do('roomexport:' || a.id, 60, 60);
  select * into r from rooms where id = p_room;
  if not found then raise exception 'not_found'; end if;
  if r.status = 'open' and not (r.members @> jsonb_build_array(jsonb_build_object('u', a.username))) then raise exception 'forbidden'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'u', m.sender, 'name', m.name, 'body', m.body, 'at', m.at) order by m.id), '[]'::jsonb), count(*)
    into ms, n
    from (select * from room_msgs where room_id = r.id and id > coalesce(p_after, 0) order by id limit 1000) m;
  return jsonb_build_object('room', case when coalesce(p_after, 0) = 0 then room_json(r) else jsonb_build_object('id', r.id, 'status', r.status) end,
    'msgs', ms, 'more', n = 1000);
end $$;
revoke all on function public.bry_room_msgs_export(text, bigint, bigint) from public;
grant execute on function public.bry_room_msgs_export(text, bigint, bigint) to anon, authenticated;

-- ── 8) 모바일 · 컴퓨터 기록 맞추기(V.01) ──────────────────────────────
-- 예전: 두 기기가 서로의 기록을 모른 채 「내 것」을 올려 다른 기기에서 한 것을 덮어썼다.
-- 이제: 기기는 「내가 마지막으로 맞춘 서버 기록 시각(p_base)」을 함께 보낸다. 그 사이 다른 기기가 올렸으면
--       덮어쓰지 않고 conflict 를 돌려준다 → 화면이 다른 기기 기록을 받아 오거나(이 기기에서 한 것이 없을 때),
--       어느 쪽을 남길지 묻는다. p_base 없이 부르면(예전 화면) 예전처럼 그냥 쓴다.
drop function if exists public.bry_save_put(text, jsonb);
create or replace function public.bry_save_put(p_token text, p_data jsonb, p_base timestamptz default null) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); t timestamptz; nm text; ph text; cur biryeong_private.saves;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'invalid_save'; end if;
  if octet_length(p_data::text) > 1000000 then raise exception 'save_too_large'; end if;
  if p_base is not null then
    select * into cur from saves where account_id = a.id for update;
    if found and cur.updated_at is distinct from p_base then
      return jsonb_build_object('ok', false, 'conflict', true, 'updated_at', cur.updated_at, 'device', cur.data ->> 'syncDevice');
    end if;
  end if;
  if jsonb_typeof(p_data -> 'profile') = 'object' and (p_data -> 'profile') ? 'photo' then
    ph := p_data #>> '{profile,photo}';
    if coalesce(ph, '') = '' then delete from photos where account_id = a.id;
    elsif ph like 'data:image/%' and octet_length(ph) <= 400000 then
      insert into photos (account_id, photo) values (a.id, ph) on conflict (account_id) do update set photo = excluded.photo, updated_at = now() where photos.photo is distinct from excluded.photo;
    end if;
    p_data := jsonb_set(p_data, '{profile}', (p_data -> 'profile') - 'photo');
  end if;
  insert into saves (account_id, data) values (a.id, p_data)
    on conflict (account_id) do update set data = excluded.data, updated_at = clock_timestamp() returning updated_at into t;
  nm := left(btrim(coalesce(p_data #>> '{profile,name}', '')), 40);
  if nm <> '' and nm is distinct from a.display_name then update accounts set display_name = nm where id = a.id; end if;
  return jsonb_build_object('ok', true, 'updated_at', t);
end $$;
revoke all on function public.bry_save_put(text, jsonb, timestamptz) from public;
grant execute on function public.bry_save_put(text, jsonb, timestamptz) to anon, authenticated;

create or replace function public.bry_save_get(p_token text, p_meta boolean default false) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); r jsonb;
begin
  select case when p_meta then jsonb_build_object('updated_at', s.updated_at, 'device', s.data ->> 'syncDevice')
    else jsonb_build_object('updated_at', s.updated_at, 'device', s.data ->> 'syncDevice', 'data', case when ph.photo is not null and jsonb_typeof(s.data -> 'profile') = 'object' then jsonb_set(s.data, '{profile,photo}', to_jsonb(ph.photo)) else s.data end) end
    into r from saves s left join photos ph on ph.account_id = s.account_id where s.account_id = a.id;
  return coalesce(r, jsonb_build_object('updated_at', null));
end $$;
revoke all on function public.bry_save_get(text, boolean) from public;
grant execute on function public.bry_save_get(text, boolean) to anon, authenticated;

-- ── 9) 한 주는 일요일 ~ 토요일(V.01) ────────────────────────────────
-- 랭킹 주차를 일요일 0시(한국 시각)부터로. 예전 월요일로 적힌 기록은 그 주의 일요일로 옮긴다(여러 번 실행해도 같다).
create or replace function biryeong_private.week0(p_offset int default 0) returns date language sql stable as $$
  select ((date_trunc('week', (now() at time zone 'Asia/Seoul') + interval '1 day') - interval '1 day') - make_interval(weeks => p_offset))::date $$;
update biryeong_private.scores s set week_start = s.week_start - 1
  where extract(isodow from s.week_start) = 1
    and not exists (select 1 from biryeong_private.scores o where o.account_id = s.account_id and o.course = s.course and o.week_start = s.week_start - 1);

-- ── 10) 비밀번호 잊었을 때: 임시 비밀번호(V.01) ─────────────────────────
-- 로그인 화면에서 아이디를 적으면 임시 비밀번호가 만들어진다(본인에게는 보이지 않는다).
-- 관리자가 [서버 관리 → 비밀번호 재설정 요청]에서 확인해 전해 준다 → 그것으로 로그인 → 곧바로 새 비밀번호를 정한다.
-- 예전 비밀번호도 그대로 쓸 수 있다(남이 요청해도 잠기지 않는다). 임시 비밀번호는 3일이 지나면 쓸 수 없다.
create table if not exists biryeong_private.pw_resets (
  account_id   bigint primary key references biryeong_private.accounts(id) on delete cascade,
  temp_pw      text not null,
  temp_hash    text not null,
  requested_at timestamptz not null default now(),
  used_at      timestamptz
);
alter table biryeong_private.pw_resets enable row level security;
revoke all on biryeong_private.pw_resets from public, anon, authenticated;

create or replace function public.bry_pw_reset_request(p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare u text := lower(btrim(coalesce(p_username, ''))); a biryeong_private.accounts; client text := ip(); tmp text;
  al constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
begin
  if u = '' or length(u) > 40 then return jsonb_build_object('error', 'invalid_username'); end if;
  if hits('pwreq:' || u, 86400) >= 3 or hits('pwreqip:' || client, 3600) >= 10 then return jsonb_build_object('error', 'too_many_requests'); end if;
  insert into throttle(key) values ('pwreq:' || u), ('pwreqip:' || client);
  select * into a from accounts where username = u;
  if found then
    select string_agg(substr(al, 1 + (get_byte(x.r, i) % length(al)), 1), '' order by i) into tmp
      from (select gen_random_bytes(8) as r) x, generate_series(0, 7) i;
    insert into pw_resets(account_id, temp_pw, temp_hash, requested_at, used_at)
      values (a.id, tmp, crypt(tmp, gen_salt('bf', 8)), now(), null)
      on conflict (account_id) do update set temp_pw = excluded.temp_pw, temp_hash = excluded.temp_hash, requested_at = now(), used_at = null;
  end if;
  return jsonb_build_object('ok', true); -- 아이디가 있는지는 알려 주지 않는다
end $$;

create or replace function public.bry_login(p_username text, p_password text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare u text := lower(btrim(coalesce(p_username, ''))); a biryeong_private.accounts; client text := ip(); r biryeong_private.pw_resets; temp boolean := false;
begin
  if length(u) > 40 or length(coalesce(p_password,'')) > 128 then return jsonb_build_object('error','invalid_credentials'); end if;
  if hits('login:' || u, 600) >= 10 or hits('loginip:' || client, 600) >= 40 then
    return jsonb_build_object('error','too_many_requests');
  end if;
  select * into a from accounts where username = u;
  if not found then
    insert into throttle(key) values ('login:' || u),('loginip:' || client);
    return jsonb_build_object('error','invalid_credentials');
  end if;
  if a.pw_hash <> crypt(coalesce(p_password, ''), a.pw_hash) then
    select * into r from pw_resets where account_id = a.id and requested_at > now() - interval '3 days';
    if found and r.temp_hash = crypt(coalesce(p_password, ''), r.temp_hash) then temp := true;
    else
      insert into throttle(key) values ('login:' || u),('loginip:' || client);
      return jsonb_build_object('error','invalid_credentials');
    end if;
  end if;
  if a.banned_until is not null and a.banned_until > now() then return jsonb_build_object('error','banned','until',a.banned_until); end if;
  if temp then update pw_resets set used_at = now() where account_id = a.id;
  else delete from pw_resets where account_id = a.id and used_at is null; end if; -- 예전 비밀번호를 기억해 냈다 → 요청은 지운다
  update accounts set last_seen=now() where id=a.id;
  return jsonb_build_object('token', new_session(a.id), 'user', user_json(a), 'must_change', temp);
end $$;

-- 임시 비밀번호로 들어온 계정인가(새 비밀번호를 정해야 하는가)
create or replace function public.bry_pw_reset_state(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  return jsonb_build_object('must_change', exists(select 1 from pw_resets where account_id = a.id and used_at is not null));
end $$;

create or replace function public.bry_pw_reset_finish(p_token text, p_new text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  if not exists(select 1 from pw_resets where account_id = a.id and used_at is not null) then return jsonb_build_object('ok', false, 'error', 'no_reset'); end if;
  if length(coalesce(p_new, '')) < 4 or length(p_new) > 128 then return jsonb_build_object('ok', false, 'error', 'invalid_password'); end if;
  update accounts set pw_hash = crypt(p_new, gen_salt('bf', 8)) where id = a.id;
  delete from pw_resets where account_id = a.id;
  delete from sessions where account_id = a.id and token_hash <> h(p_token);
  return jsonb_build_object('ok', true);
end $$;

-- 관리자: 요청 목록(임시 비밀번호가 보인다) · 지우기
create or replace function public.bry_admin_pw_resets(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := adm(p_token);
begin
  delete from pw_resets where requested_at < now() - interval '3 days';
  return jsonb_build_object('resets', (select coalesce(jsonb_agg(jsonb_build_object('username', u.username, 'display_name', u.display_name, 'name', s.data #>> '{profile,name}',
      'temp_pw', r.temp_pw, 'requested_at', r.requested_at, 'used_at', r.used_at, 'expires_at', r.requested_at + interval '3 days') order by r.requested_at desc), '[]'::jsonb)
    from pw_resets r join accounts u on u.id = r.account_id left join saves s on s.account_id = u.id));
end $$;

create or replace function public.bry_admin_pw_reset_clear(p_token text, p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := adm(p_token);
begin
  delete from pw_resets r using accounts u where u.id = r.account_id and u.username = lower(btrim(coalesce(p_username, '')));
  perform log(a, 'pw_reset_clear', lower(btrim(coalesce(p_username, ''))), '');
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.bry_pw_reset_request(text), public.bry_pw_reset_state(text), public.bry_pw_reset_finish(text, text),
  public.bry_admin_pw_resets(text), public.bry_admin_pw_reset_clear(text, text) from public;
grant execute on function public.bry_pw_reset_request(text), public.bry_pw_reset_state(text), public.bry_pw_reset_finish(text, text),
  public.bry_admin_pw_resets(text), public.bry_admin_pw_reset_clear(text, text), public.bry_login(text, text) to anon, authenticated;

-- ── 11) 기록 지킴(V.01) ─────────────────────────────────────────────
-- 빈 기록(프로필이 없는 것)이 이미 진행한 기록을 덮어쓰지 못하게 한다. 그리고 덮어쓰기 전의 기록을
-- 한 시간에 한 벌씩 따로 남겨(계정마다 최근 12벌) 관리자가 [서버 관리 → 기록 보기]에서 되돌릴 수 있게 한다.
create table if not exists biryeong_private.save_backups (
  id         bigserial primary key,
  account_id bigint not null references biryeong_private.accounts(id) on delete cascade,
  data       jsonb not null,
  saved_at   timestamptz not null default now()
);
create index if not exists save_backups_acc on biryeong_private.save_backups(account_id, saved_at desc);
alter table biryeong_private.save_backups enable row level security;
revoke all on biryeong_private.save_backups from public, anon, authenticated;

create or replace function public.bry_save_put(p_token text, p_data jsonb, p_base timestamptz default null) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); t timestamptz; nm text; ph text; cur biryeong_private.saves;
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'invalid_save'; end if;
  if octet_length(p_data::text) > 1000000 then raise exception 'save_too_large'; end if;
  select * into cur from saves where account_id = a.id for update;
  if p_base is not null and found and cur.updated_at is distinct from p_base then
    return jsonb_build_object('ok', false, 'conflict', true, 'updated_at', cur.updated_at, 'device', cur.data ->> 'syncDevice');
  end if;
  -- 프로필이 없는 빈 기록은 진행한 기록을 덮지 않는다
  if coalesce(jsonb_typeof(p_data -> 'profile'), 'null') <> 'object' and cur.account_id is not null and jsonb_typeof(cur.data -> 'profile') = 'object' then
    return jsonb_build_object('ok', false, 'error', 'blank_save', 'updated_at', cur.updated_at);
  end if;
  -- 덮기 전 기록을 한 시간에 한 벌 남긴다
  if cur.account_id is not null and jsonb_typeof(cur.data -> 'profile') = 'object'
     and not exists (select 1 from save_backups b where b.account_id = a.id and b.saved_at > now() - interval '1 hour') then
    insert into save_backups(account_id, data) values (a.id, cur.data);
    delete from save_backups where account_id = a.id and id not in (select id from save_backups where account_id = a.id order by saved_at desc limit 12);
  end if;
  if jsonb_typeof(p_data -> 'profile') = 'object' and (p_data -> 'profile') ? 'photo' then
    ph := p_data #>> '{profile,photo}';
    if coalesce(ph, '') = '' then delete from photos where account_id = a.id;
    elsif ph like 'data:image/%' and octet_length(ph) <= 400000 then
      insert into photos (account_id, photo) values (a.id, ph) on conflict (account_id) do update set photo = excluded.photo, updated_at = now() where photos.photo is distinct from excluded.photo;
    end if;
    p_data := jsonb_set(p_data, '{profile}', (p_data -> 'profile') - 'photo');
  end if;
  insert into saves (account_id, data) values (a.id, p_data)
    on conflict (account_id) do update set data = excluded.data, updated_at = clock_timestamp() returning updated_at into t;
  nm := left(btrim(coalesce(p_data #>> '{profile,name}', '')), 40);
  if nm <> '' and nm is distinct from a.display_name then update accounts set display_name = nm where id = a.id; end if;
  return jsonb_build_object('ok', true, 'updated_at', t);
end $$;
revoke all on function public.bry_save_put(text, jsonb, timestamptz) from public;
grant execute on function public.bry_save_put(text, jsonb, timestamptz) to anon, authenticated;

-- 관리자 기록 보기: 프로필이 빈 기록이어도 열린다(예전: cannot delete from scalar)
create or replace function public.bry_admin_save(p_token text, p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := adm(p_token); r jsonb;
begin
  select jsonb_build_object('updated_at', s.updated_at,
      'profile', case when jsonb_typeof(s.data -> 'profile') = 'object' then (s.data -> 'profile') - 'photo' else null end,
      'game', s.data -> 'game', 'titles', s.data -> 'titles', 'achievements', s.data -> 'achievements',
      'backups', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'saved_at', b.saved_at, 'name', b.data #>> '{profile,name}',
          'money', b.data #>> '{game,money}', 'spirit', b.data #>> '{game,spirit}') order by b.saved_at desc), '[]'::jsonb)
        from save_backups b where b.account_id = s.account_id))
    into r from saves s join accounts u on u.id = s.account_id where u.username = lower(coalesce(p_username, ''));
  if r is null then raise exception 'not_found'; end if;
  perform log(a, 'read_save', lower(p_username), '');
  return r;
end $$;

-- 관리자: 남겨 둔 기록으로 되돌린다(지금 기록도 한 벌 남긴 뒤). 그 학생 화면은 다음 확인 때(1분 안) 받아 간다.
create or replace function public.bry_admin_save_restore(p_token text, p_username text, p_backup bigint) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := adm(p_token); u biryeong_private.accounts; b biryeong_private.save_backups; t timestamptz;
begin
  select * into u from accounts where username = lower(btrim(coalesce(p_username, '')));
  if not found then raise exception 'not_found'; end if;
  select * into b from save_backups where id = p_backup and account_id = u.id;
  if not found then raise exception 'not_found'; end if;
  insert into save_backups(account_id, data) select u.id, s.data from saves s where s.account_id = u.id;
  update saves set data = jsonb_set(b.data, '{syncDevice}', '"admin-restore"'), updated_at = clock_timestamp() where account_id = u.id returning updated_at into t;
  if t is null then insert into saves(account_id, data) values (u.id, jsonb_set(b.data, '{syncDevice}', '"admin-restore"')) returning updated_at into t; end if;
  perform log(a, 'save_restore', u.username, b.saved_at::text);
  return jsonb_build_object('ok', true, 'updated_at', t);
end $$;
revoke all on function public.bry_admin_save_restore(text, text, bigint) from public;
grant execute on function public.bry_admin_save_restore(text, text, bigint), public.bry_admin_save(text, text) to anon, authenticated;

-- ── 12) 동아리: 탈퇴 · 재가입 처리 중 표시 · 관리자 한마디 지우기(V.01) ──────────────
-- 한마디(가입 신청서의 포부)를 관리자가 지우면, 그 가입(같은 가입 시각)에 한해 목록에서 안 보인다. 다시 가입하면 새 한마디가 보인다.
create table if not exists biryeong_private.club_hope_hidden (
  account_id bigint not null references biryeong_private.accounts(id) on delete cascade,
  joined_at  text not null default '',
  hidden_at  timestamptz not null default now(),
  primary key (account_id, joined_at)
);
alter table biryeong_private.club_hope_hidden enable row level security;
revoke all on biryeong_private.club_hope_hidden from public, anon, authenticated;

create or replace function public.bry_club_members(p_token text, p_club text) returns jsonb
  language plpgsql stable security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); nowms double precision := extract(epoch from now()) * 1000;
begin
  return jsonb_build_object('ok', true, 'members', coalesce((
    select jsonb_agg(m order by (m ->> 'joinedAt')) from (
      select jsonb_build_object('id', x.username, 'me', x.id = a.id,
               'name', left(coalesce(nullif(btrim(s.data #>> '{counts,club,name}'), ''), x.display_name), 40),
               'grade', biryeong_private.save_grade(s.data), 'age', s.data #> '{counts,club,age}',
               'hope', case when exists (select 1 from club_hope_hidden hh where hh.account_id = x.id and hh.joined_at = coalesce(s.data #>> '{counts,club,joinedAt}', ''))
                            then '' else left(coalesce(s.data #>> '{counts,club,hope}', ''), 200) end,
               'joinedAt', s.data #> '{counts,club,joinedAt}',
               'leaving', (s.data #>> '{counts,club,leaveAt}') is not null,
               'joining', coalesce((s.data #>> '{counts,club,activeAt}')::double precision, 0) > nowms) as m
        from saves s join accounts x on x.id = s.account_id
       where (x.banned_until is null or x.banned_until < now())
         and s.data #>> '{counts,club,id}' = p_club
         -- 탈퇴 신청 뒤 24시간이 지난 사람은 (아직 접속하지 않아 기록이 남아 있어도) 빼고 보인다
         and coalesce((s.data #>> '{counts,club,leaveAt}')::double precision, nowms) + 86400000 > nowms
       limit 300) q), '[]'::jsonb));
end $$;

create or replace function public.bry_admin_club_hide_hope(p_token text, p_username text, p_hide boolean default true) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := adm(p_token); u biryeong_private.accounts; j text;
begin
  select * into u from accounts where username = lower(btrim(coalesce(p_username, '')));
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  select coalesce(s.data #>> '{counts,club,joinedAt}', '') into j from saves s where s.account_id = u.id;
  if p_hide then insert into club_hope_hidden(account_id, joined_at) values (u.id, coalesce(j, '')) on conflict do nothing;
  else delete from club_hope_hidden where account_id = u.id and joined_at = coalesce(j, ''); end if;
  perform log(a, 'club_hide_hope', u.username, case when p_hide then '지움' else '되돌림' end);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.bry_admin_club_hide_hope(text, text, boolean) from public;
grant execute on function public.bry_admin_club_hide_hope(text, text, boolean), public.bry_club_members(text, text) to anon, authenticated;

-- ── 13) 서신(V.01-12) ─────────────────────────────────────────────
-- 우편함에서 계정 ID로 찾아 서신을 보낸다(접속하지 않은 사람에게도). 서신은 글만 보내도 되고(500자까지), 물건 · 냥을 동봉할 수 있다.
create or replace function public.bry_gift(p_token text, p_username text, p_payload jsonb, p_note text default '') returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); t biryeong_private.accounts; n bigint; letter boolean := coalesce(p_payload->>'letter', '') = 'true';
begin
  select * into t from accounts where username = lower(btrim(coalesce(p_username, '')));
  if not found or t.id = a.id then raise exception 'not_found'; end if;
  if jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 2000 or coalesce((p_payload->>'money')::int, 0) not between 0 and 100000
     or coalesce((p_payload->>'spirit')::int, 0) <> 0 or (select count(*) from jsonb_object_keys(coalesce(p_payload->'items', '{}'::jsonb))) > 10 then raise exception 'invalid_value'; end if;
  if letter and btrim(coalesce(p_note, '')) = '' then raise exception 'invalid_value'; end if;
  perform throttle_do('gift:' || a.id, 30, 3600);
  insert into grants (target, payload, note, by_admin, gift_from, gift_by)
    values (t.id, p_payload, left(coalesce(p_note, ''), case when letter then 500 else 200 end), '', a.display_name, a.id) returning id into n;
  -- vD.04.2 우정 편지를 보내면 보낸 사람과 받는 사람이 서로 친구가 된다
  if coalesce(p_payload->'items', '{}'::jsonb) ? 'friendship-letter' then
    insert into friends (a, b) values (least(a.id, t.id), greatest(a.id, t.id)) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true, 'id', n, 'friend', coalesce(p_payload->'items', '{}'::jsonb) ? 'friendship-letter');
end $$;

-- ── 14) 상태 고치기: 접속하지 않은 사람은 서버 기록에 바로 적는다(V.01-17) ────────
-- 접속하지 않은 사람(최근 5분 안에 들어오지 않은 사람)은 육조 스탯 · 체력 · 의지력 · 최대치 · 영력을 서버 기록에 바로 적는다.
-- 우편함에도 그대로 넣어 둔다(값을 '정해서' 넣는 것이라 두 번 들어가도 같다) — 쇠약 · 몸의 이상 · 영능력은 다음 접속 때 우편함으로 들어간다.
create or replace function public.bry_admin_edit(p_token text, p_username text, p_edit jsonb, p_note text default '') returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := adm(p_token); t biryeong_private.accounts; n bigint; g jsonb; k text; v int; direct boolean := false;
begin
  if p_edit is null or jsonb_typeof(p_edit) <> 'object' or octet_length(p_edit::text) > 4000 then raise exception 'invalid_value'; end if;
  select * into t from accounts where username = lower(btrim(coalesce(p_username, '')));
  if not found then raise exception 'user_not_found'; end if;
  insert into grants (target, payload, note, by_admin) values (t.id, jsonb_build_object('edit', p_edit), left(coalesce(p_note, ''), 200), a.username) returning id into n;
  if t.last_seen < now() - interval '5 minutes' then
    select data -> 'game' into g from saves where account_id = t.id for update;
    if g is not null then
      if jsonb_typeof(p_edit -> 'stats') = 'object' then
        for k in select jsonb_object_keys(p_edit -> 'stats') loop
          if k in ('insight', 'aggression', 'endurance', 'control', 'agility', 'comprehension') and (p_edit -> 'stats' ->> k) ~ '^[0-9]+$' then
            v := least(99, greatest(1, (p_edit -> 'stats' ->> k)::int));
            g := jsonb_set(g, array['stats', k], to_jsonb(v), true);
          end if;
        end loop;
      end if;
      foreach k in array array['hpMax', 'mpMax', 'hp', 'mp', 'spirit'] loop
        if (p_edit ->> k) ~ '^[0-9]+$' then g := jsonb_set(g, array[k], to_jsonb(least(99999, (p_edit ->> k)::int)), true); end if;
      end loop;
      if (g ->> 'hp') ~ '^[0-9.]+$' and (g ->> 'hpMax') ~ '^[0-9.]+$' and (g ->> 'hp')::numeric > (g ->> 'hpMax')::numeric then g := jsonb_set(g, '{hp}', g -> 'hpMax'); end if;
      if (g ->> 'mp') ~ '^[0-9.]+$' and (g ->> 'mpMax') ~ '^[0-9.]+$' and (g ->> 'mp')::numeric > (g ->> 'mpMax')::numeric then g := jsonb_set(g, '{mp}', g -> 'mpMax'); end if;
      update saves set data = jsonb_set(data, '{game}', g), updated_at = now() where account_id = t.id;
      direct := true;
    end if;
  end if;
  perform log(a, 'edit', t.username, p_edit::text);
  return jsonb_build_object('id', n, 'direct', direct);
end $$;

-- ── 15) 패 놀이터 단체 게임(V.01-24): 오목 · 윷놀이 · 루미큐브 · 요트 다이스 ──────────────
-- 판 하나 = 한 줄. 진행(규칙 판정)은 둔 사람의 화면이 하고, 서버는 '판 번호(version)'가 맞을 때만 새 판을 받는다(동시에 두면 한쪽만 들어간다).
create table if not exists biryeong_private.board_games (
  id         bigint generated always as identity primary key,
  kind       text        not null check (kind in ('omok', 'yut', 'rummi', 'yacht')),
  host       text        not null,
  players    jsonb       not null default '[]',   -- [{ id: 아이디, name }] — 0번이 신청한 사람
  accepted   jsonb       not null default '[]',   -- 수락한 아이디
  status     text        not null default 'lobby' check (status in ('lobby', 'play', 'done', 'closed')),
  state      jsonb,
  version    int         not null default 0,
  hidden     jsonb       not null default '[]',   -- [판 닫기]를 누른 사람(그 사람에게만 안 보인다)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists board_games_recent on biryeong_private.board_games (updated_at desc);
revoke all on biryeong_private.board_games from anon, authenticated;

create or replace function biryeong_private.bg_json(g biryeong_private.board_games) returns jsonb language sql stable as $$
  select jsonb_build_object('id', g.id, 'kind', g.kind, 'host', g.host, 'players', g.players, 'accepted', g.accepted, 'status', g.status,
    'state', g.state, 'version', g.version, 'hidden', g.hidden, 'updated_at', g.updated_at) $$;

create or replace function public.bry_bg_invite(p_token text, p_kind text, p_to jsonb) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); ids text[]; pl jsonb; g biryeong_private.board_games; n int;
begin
  if p_kind not in ('omok', 'yut', 'rummi', 'yacht') or jsonb_typeof(p_to) <> 'array' then raise exception 'invalid_value'; end if;
  select array_agg(distinct lower(x)) into ids from jsonb_array_elements_text(p_to) x where lower(x) <> a.username;
  n := coalesce(array_length(ids, 1), 0);
  if n < 1 or n > (case when p_kind = 'omok' then 1 else 3 end) then raise exception 'invalid_value'; end if;
  perform throttle_do('bg:' || a.id, 20, 60);
  update board_games set status = 'closed', updated_at = now() where status in ('lobby', 'play') and updated_at < now() - interval '2 hours';
  if exists (select 1 from board_games where kind = p_kind and status in ('lobby', 'play') and players @> jsonb_build_array(jsonb_build_object('id', a.username))) then
    return jsonb_build_object('ok', false, 'error', 'already-in-game'); end if;
  if exists (select 1 from board_games where kind = p_kind and status in ('lobby', 'play') and exists (select 1 from jsonb_array_elements(players) p where p->>'id' = any(ids))) then
    return jsonb_build_object('ok', false, 'error', 'target-busy'); end if;
  select jsonb_build_array(jsonb_build_object('id', a.username, 'name', a.display_name)) || coalesce(jsonb_agg(jsonb_build_object('id', c.username, 'name', c.display_name)), '[]'::jsonb)
    into pl from accounts c where c.username = any(ids);
  if jsonb_array_length(pl) <> n + 1 then raise exception 'not_found'; end if;
  insert into board_games (kind, host, players, accepted) values (p_kind, a.username, pl, jsonb_build_array(a.username)) returning * into g;
  return jsonb_build_object('ok', true, 'game', bg_json(g));
end $$;

create or replace function public.bry_bg_respond(p_token text, p_id bigint, p_accept boolean) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); g biryeong_private.board_games;
begin
  select * into g from board_games where id = p_id for update;
  if not found or g.status <> 'lobby' or not g.players @> jsonb_build_array(jsonb_build_object('id', a.username)) then return jsonb_build_object('ok', false, 'error', 'gone'); end if;
  if not p_accept then
    update board_games set status = 'closed', state = jsonb_build_object('declined', a.display_name), updated_at = now() where id = p_id returning * into g;
  else
    update board_games set accepted = case when accepted @> to_jsonb(a.username) then accepted else accepted || to_jsonb(a.username) end, updated_at = now() where id = p_id returning * into g;
    if jsonb_array_length(g.accepted) >= jsonb_array_length(g.players) then update board_games set status = 'play', updated_at = now() where id = p_id returning * into g; end if;
  end if;
  return jsonb_build_object('ok', true, 'game', bg_json(g));
end $$;

create or replace function public.bry_bg_mine(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  return jsonb_build_object('games', (select coalesce(jsonb_agg(bg_json(g) order by g.id desc), '[]'::jsonb) from board_games g
    where g.players @> jsonb_build_array(jsonb_build_object('id', a.username)) and not g.hidden @> to_jsonb(a.username)
      and (g.status in ('lobby', 'play', 'done') or (g.status = 'closed' and g.updated_at > now() - interval '1 minute' and g.host = a.username))
      and g.updated_at > now() - interval '6 hours'));
end $$;

create or replace function public.bry_bg_put(p_token text, p_id bigint, p_version int, p_state jsonb, p_done boolean default false) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); g biryeong_private.board_games;
begin
  if p_state is null or jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 200000 then raise exception 'invalid_value'; end if;
  select * into g from board_games where id = p_id for update;
  if not found or g.status not in ('play') or not g.players @> jsonb_build_array(jsonb_build_object('id', a.username)) then return jsonb_build_object('ok', false, 'error', 'gone'); end if;
  if g.version <> p_version then return jsonb_build_object('ok', false, 'error', 'stale', 'game', bg_json(g)); end if;
  update board_games set state = p_state, version = version + 1, status = case when p_done then 'done' else 'play' end, updated_at = now() where id = p_id returning * into g;
  return jsonb_build_object('ok', true, 'game', bg_json(g));
end $$;

create or replace function public.bry_bg_close(p_token text, p_id bigint) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  update board_games set hidden = case when hidden @> to_jsonb(a.username) then hidden else hidden || to_jsonb(a.username) end,
    status = case when status = 'lobby' and host = a.username then 'closed' else status end, updated_at = now()
    where id = p_id and players @> jsonb_build_array(jsonb_build_object('id', a.username));
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.bry_bg_invite(text, text, jsonb), public.bry_bg_respond(text, bigint, boolean), public.bry_bg_mine(text), public.bry_bg_put(text, bigint, int, jsonb, boolean), public.bry_bg_close(text, bigint) from public;
grant execute on function public.bry_bg_invite(text, text, jsonb), public.bry_bg_respond(text, bigint, boolean), public.bry_bg_mine(text), public.bry_bg_put(text, bigint, int, jsonb, boolean), public.bry_bg_close(text, bigint) to anon, authenticated;

-- ── 16) 업적 「나는야 모범생」(V.01-26): 지난 주 어느 수업이건 주간 랭킹 3위 안에 든 적이 있으면 알려 준다 ──────────────
-- 끝난 주(이번 주 이전)만 본다. 같은 점수는 같은 등수(공동 3위도 든다). 화면이 접속할 때 · 30분마다 물어보고, 들었으면 업적을 띄운다.
create or replace function public.bry_rank_top3_mine(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); r record;
begin
  select s.course, s.week_start into r from scores s
    where s.account_id = a.id and s.week_start < week0()
      and (select count(*) from scores o where o.course = s.course and o.week_start = s.week_start and o.score > s.score) < 3
    order by s.week_start limit 1;
  if not found then return jsonb_build_object('at', null); end if;
  return jsonb_build_object('at', to_char(r.week_start + 7, 'YYYY-MM-DD'), 'course', r.course);
end $$;
revoke all on function public.bry_rank_top3_mine(text) from public;
grant execute on function public.bry_rank_top3_mine(text) to anon, authenticated;

-- ── 17) 급식실 교내 신문(V.01-27): 관리자가 날짜별 신문을 미리 여러 날 치 써 두면, 그날(한국 시각) 급식실에 실리고 학생들이 그 아래 사연을 단다 ──
create table if not exists biryeong_private.cafeteria_papers (
  paper_date date        primary key,
  title      text        not null default '',
  body       text        not null default '',
  updated_at timestamptz not null default now()
);
revoke all on biryeong_private.cafeteria_papers from anon, authenticated;

-- 그날의 신문 + 그 신문에 달린 사연. 아직 오지 않은 날의 신문은 관리자에게만 보인다.
create or replace function public.bry_stories(p_token text, p_date text default null) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); today date := (now() at time zone 'Asia/Seoul')::date;
  d date := case when p_date ~ '^\d{4}-\d{2}-\d{2}$' then p_date::date else (now() at time zone 'Asia/Seoul')::date end;
begin
  return jsonb_build_object('date', d,
    'paper', (select jsonb_build_object('title', p.title, 'body', p.body) from cafeteria_papers p where p.paper_date = d and (d <= today or a.role = 'admin')),
    'stories',
    (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'no', s.no, 'body', s.body, 'created_at', s.created_at, 'mine', s.author = a.id) order by s.id), '[]'::jsonb)
     from (select x.*, row_number() over (order by x.id) as no from cafeteria_stories x where (x.created_at at time zone 'Asia/Seoul')::date = d order by x.id limit 300) s));
end $$;

-- 관리자: 써 둔 신문 목록(어제부터 앞으로)
create or replace function public.bry_papers(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  if a.role <> 'admin' then raise exception 'forbidden'; end if;
  return jsonb_build_object('today', to_char((now() at time zone 'Asia/Seoul')::date, 'YYYY-MM-DD'), 'papers', (select coalesce(jsonb_agg(jsonb_build_object('date', to_char(p.paper_date, 'YYYY-MM-DD'), 'title', p.title, 'body', p.body) order by p.paper_date), '[]'::jsonb)
    from cafeteria_papers p where p.paper_date >= (now() at time zone 'Asia/Seoul')::date - 1));
end $$;

-- 관리자: 여러 날 치를 한 번에 저장. p_items = [{date:'YYYY-MM-DD', title, body}] · 제목과 본문이 모두 비면 그날 신문을 지운다.
create or replace function public.bry_papers_save(p_token text, p_items jsonb) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); it jsonb; d date; t text; b text; n int := 0;
begin
  if a.role <> 'admin' then raise exception 'forbidden'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 60 then raise exception 'invalid_value'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    if coalesce(it->>'date', '') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'invalid_value'; end if;
    d := (it->>'date')::date; t := left(btrim(coalesce(it->>'title', '')), 80); b := left(btrim(coalesce(it->>'body', '')), 4000);
    if t = '' and b = '' then delete from cafeteria_papers where paper_date = d;
    else insert into cafeteria_papers (paper_date, title, body) values (d, t, b)
      on conflict (paper_date) do update set title = excluded.title, body = excluded.body, updated_at = now(); end if;
    n := n + 1;
  end loop;
  perform log(a, 'cafeteria_paper', null, n || '일 치');
  return jsonb_build_object('ok', true, 'saved', n);
end $$;

revoke all on function public.bry_papers(text), public.bry_papers_save(text, jsonb) from public;
grant execute on function public.bry_papers(text), public.bry_papers_save(text, jsonb) to anon, authenticated;

-- ── 18) 강화한 무구 주고받기(V.01-43): 벼룩시장에 무구 한 벌씩(강화 · 특수 강화째) 올리고 산다 ──
--   선물(bry_gift)은 payload.weapons 를 그대로 실어 나르므로 고칠 것이 없다. 벼룩시장만 바뀐다.
--   무구 매물은 wdata(꾸러미 { base, enh, special })가 붙은 1개짜리 매물이다. 쌓지 않고 한 벌씩 따로 보이고, 따로 산다.
alter table biryeong_private.market add column if not exists wdata jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'market_wdata_check') then
    alter table biryeong_private.market add constraint market_wdata_check check (wdata is null or (jsonb_typeof(wdata) = 'object' and octet_length(wdata::text) <= 400 and qty = 1));
  end if;
end $$;

create or replace function public.bry_market(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  perform throttle_do('mkt:' || a.id, 60, 60);
  return jsonb_build_object(
    'items', (select coalesce(jsonb_agg(jsonb_build_object('item', t.item, 'qty', t.qty, 'min', t.min, 'levels', t.levels) order by t.item), '[]'::jsonb) from (
      select l.item, sum(l.q)::int qty, min(l.price) min, jsonb_agg(jsonb_build_array(l.price, l.q) order by l.price) levels
        from (select m.item, m.price, sum(m.qty)::int q from market m where m.seller <> a.id and m.wdata is null group by m.item, m.price) l group by l.item) t),
    'weapons', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'item', w.item, 'price', w.price, 'w', w.wdata) order by w.item, w.price, w.id), '[]'::jsonb) from (
      select m.id, m.item, m.price, m.wdata from market m where m.seller <> a.id and m.wdata is not null order by m.item, m.price, m.id limit 300) w),
    'mine', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'item', m.item, 'qty', m.qty, 'price', m.price, 'at', m.created_at, 'w', m.wdata) order by m.id desc), '[]'::jsonb) from market m where m.seller = a.id));
end $$;

create or replace function public.bry_market_post(p_token text, p_items jsonb) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); e jsonb;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then raise exception 'invalid_value'; end if;
  for e in select * from jsonb_array_elements(p_items) loop
    if coalesce(e->>'item', '') !~ '^[a-z0-9][a-z0-9-]{0,47}$' or (e->>'item') like 'st-%' or coalesce(e->>'qty', '') !~ '^[0-9]{1,3}$' or coalesce(e->>'price', '') !~ '^[0-9]{1,5}$'
       or (e->>'qty')::int < 1 or (e->>'price')::int < 1 then raise exception 'invalid_value'; end if;
    if e ? 'w' and (jsonb_typeof(e->'w') <> 'object' or octet_length((e->'w')::text) > 400 or (e->>'qty')::int <> 1 or coalesce(e->'w'->>'base', '') <> (e->>'item')) then raise exception 'invalid_value'; end if;
  end loop;
  perform throttle_do('mktpost:' || a.id, 30, 3600);
  if (select count(*) from market where seller = a.id) + jsonb_array_length(p_items) > 60 then raise exception 'market_full'; end if;
  insert into market (seller, item, qty, price, wdata) select a.id, x->>'item', (x->>'qty')::int, (x->>'price')::int, case when x ? 'w' then x->'w' end from jsonb_array_elements(p_items) x;
  return jsonb_build_object('ok', true, 'count', jsonb_array_length(p_items));
end $$;

create or replace function public.bry_market_cancel(p_token text, p_id bigint) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); m biryeong_private.market;
begin
  perform throttle_do('mktcancel:' || a.id, 60, 3600);
  delete from market where id = p_id and seller = a.id returning * into m;
  if not found then raise exception 'not_found'; end if;   -- 이미 팔렸다
  insert into grants (target, payload, note, by_admin, gift_from) values (a.id,
    case when m.wdata is not null then jsonb_build_object('weapons', jsonb_build_array(m.wdata)) else jsonb_build_object('items', jsonb_build_object(m.item, m.qty)) end,
    '벼룩시장에서 거둔 물건', '', '벼룩시장');
  return jsonb_build_object('ok', true, 'item', m.item, 'qty', m.qty);
end $$;

create or replace function public.bry_market_buy(p_token text, p_cart jsonb, p_paid int) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); e jsonb; m record; want int; took int; got int; cost bigint := 0; s text;
  items jsonb := '{}'; short jsonb := '{}'; pay jsonb := '{}';
begin
  if jsonb_typeof(p_cart) <> 'array' or jsonb_array_length(p_cart) not between 1 and 20 or coalesce(p_paid, -1) not between 0 and 100000000 then raise exception 'invalid_value'; end if;
  perform throttle_do('mktbuy:' || a.id, 40, 600);
  for e in select * from jsonb_array_elements(p_cart) loop
    if coalesce(e->>'item', '') !~ '^[a-z0-9][a-z0-9-]{0,47}$' or coalesce(e->>'qty', '') !~ '^[0-9]{1,3}$' or (e->>'qty')::int < 1 then raise exception 'invalid_value'; end if;
    want := (e->>'qty')::int; got := 0;
    for m in select * from market where item = e->>'item' and seller <> a.id and wdata is null order by price, id for update loop
      exit when want <= 0;
      took := least(want, m.qty);
      if took = m.qty then delete from market where id = m.id; else update market set qty = qty - took where id = m.id; end if;
      want := want - took; got := got + took; cost := cost + took::bigint * m.price;
      s := m.seller::text;
      if pay -> s is null then pay := pay || jsonb_build_object(s, jsonb_build_object('money', 0, 'sold', '{}'::jsonb)); end if;
      pay := jsonb_set(pay, array[s, 'money'], to_jsonb((pay #>> array[s, 'money'])::bigint + took::bigint * m.price));
      pay := jsonb_set(pay, array[s, 'sold', m.item], to_jsonb(coalesce((pay #>> array[s, 'sold', m.item])::int, 0) + took));
    end loop;
    if got > 0 then items := jsonb_set(items, array[e->>'item'], to_jsonb(coalesce((items ->> (e->>'item'))::int, 0) + got)); end if;
    if want > 0 then short := jsonb_set(short, array[e->>'item'], to_jsonb(coalesce((short ->> (e->>'item'))::int, 0) + want)); end if;
  end loop;
  if cost = 0 then raise exception 'sold_out'; end if;
  if cost > p_paid then raise exception 'price_changed'; end if;
  for s in select jsonb_object_keys(pay) loop
    insert into grants (target, payload, note, by_admin, gift_from) values (s::bigint, jsonb_build_object('money', (pay #>> array[s, 'money'])::bigint, 'sold', pay #> array[s, 'sold']), '벼룩시장에서 팔렸다', '', '벼룩시장');
  end loop;
  insert into grants (target, payload, note, by_admin, gift_from) values (a.id, jsonb_build_object('items', items, 'money', p_paid - cost), '벼룩시장에서 산 물건', '', '벼룩시장');
  return jsonb_build_object('ok', true, 'items', items, 'cost', cost, 'change', p_paid - cost, 'short', short);
end $$;

-- 무구 한 벌 사기: 매물 번호로 고른다. 화면이 먼저 값을 덜어 p_paid 로 보내고, 무구와 거스름돈은 우편으로 들어간다.
create or replace function public.bry_market_buy_weapon(p_token text, p_id bigint, p_paid int) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); m biryeong_private.market;
begin
  if coalesce(p_paid, -1) not between 0 and 100000000 then raise exception 'invalid_value'; end if;
  perform throttle_do('mktbuy:' || a.id, 40, 600);
  select * into m from market where id = p_id and wdata is not null for update;
  if not found then raise exception 'sold_out'; end if;
  if m.seller = a.id then raise exception 'invalid_value'; end if;
  if m.price > p_paid then raise exception 'price_changed'; end if;
  delete from market where id = m.id;
  insert into grants (target, payload, note, by_admin, gift_from) values (m.seller, jsonb_build_object('money', m.price, 'sold', jsonb_build_object(m.item, 1)), '벼룩시장에서 팔렸다', '', '벼룩시장');
  insert into grants (target, payload, note, by_admin, gift_from) values (a.id, jsonb_build_object('weapons', jsonb_build_array(m.wdata), 'money', p_paid - m.price), '벼룩시장에서 산 물건', '', '벼룩시장');
  return jsonb_build_object('ok', true, 'item', m.item, 'cost', m.price, 'change', p_paid - m.price);
end $$;
revoke all on function public.bry_market_buy_weapon(text, bigint, int) from public;
grant execute on function public.bry_market_buy_weapon(text, bigint, int) to anon, authenticated;

-- ── 19) 일행 최대 4명(V.01-51) ──
--   도깨비들의 터 일행(rooms)과 일행 전투 모집(stage 'room:…')은 4명까지. 본편 이야기 전투 모집은 그대로 3명.
create or replace function public.bry_party_join(p_token text, p_id bigint, p_member jsonb) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); p biryeong_private.parties;
begin
  if octet_length(coalesce(p_member::text, '')) > 6000 then raise exception 'invalid_value'; end if;
  select * into p from parties where id = p_id for update;
  if not found or p.status <> 'open' then raise exception 'not_found'; end if;
  if exists (select 1 from jsonb_array_elements(p.members) x where x->>'u' = a.username) then return jsonb_build_object('party', party_json(p)); end if;
  if jsonb_array_length(p.members) >= (case when p.stage like 'room:%' then 4 else 3 end) then raise exception 'party_full'; end if;
  update parties set members = members || jsonb_build_array(jsonb_build_object('u', a.username, 'name', coalesce(p_member->>'name', a.display_name), 'm', p_member)), updated_at = now(), seq = seq + 1
    where id = p_id returning * into p;
  return jsonb_build_object('party', party_json(p));
end $$;

create or replace function public.bry_party_list(p_token text, p_stage text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  return jsonb_build_object('parties', (select coalesce(jsonb_agg(party_json(p) order by p.id desc), '[]'::jsonb)
    from parties p where p.stage = p_stage and p.status = 'open' and p.updated_at > now() - interval '15 minutes' and jsonb_array_length(p.members) < (case when p.stage like 'room:%' then 4 else 3 end)));
end $$;

create or replace function public.bry_party_help_list(p_token text, p_foes jsonb) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  if jsonb_typeof(coalesce(p_foes, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_foes, '[]'::jsonb)) > 40 then raise exception 'invalid_value'; end if;
  perform throttle_do('helplist:' || a.id, 30, 60);
  return jsonb_build_object('parties', (select coalesce(jsonb_agg(party_json(p) order by p.id desc), '[]'::jsonb)
    from parties p where p.foe in (select jsonb_array_elements_text(coalesce(p_foes, '[]'::jsonb))) and p.status = 'open' and p.updated_at > now() - interval '15 minutes' and p.host <> a.id and jsonb_array_length(p.members) < (case when p.stage like 'room:%' then 4 else 3 end)
      and not (p.members @> jsonb_build_array(jsonb_build_object('u', a.username)))));
end $$;

create or replace function public.bry_invite(p_token text, p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); t biryeong_private.accounts; r biryeong_private.rooms;
begin
  select * into t from accounts where username = lower(btrim(coalesce(p_username, '')));
  if not found or t.id = a.id then raise exception 'not_found'; end if;
  perform throttle_do('invite:' || a.id, 12, 600);
  r := my_room(a);
  if r.id is not null and r.members->0->>'u' <> a.username then raise exception 'not_leader'; end if;
  if r.id is not null and jsonb_array_length(r.members) >= 4 then raise exception 'party_full'; end if;
  if r.id is not null and r.members @> jsonb_build_array(jsonb_build_object('u', t.username)) then raise exception 'already_member'; end if;
  update invites set status = 'expired' where from_id = a.id and to_id = t.id and status = 'pending';
  insert into invites (from_id, to_id) values (a.id, t.id);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.bry_invite_answer(p_token text, p_id bigint, p_accept boolean) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); i biryeong_private.invites; f biryeong_private.accounts; r biryeong_private.rooms; me jsonb;
begin
  select * into i from invites where id = p_id and to_id = a.id for update;
  if not found or i.status <> 'pending' or i.created_at < now() - interval '10 minutes' then raise exception 'not_found'; end if;
  if not p_accept then update invites set status = 'declined' where id = i.id; return jsonb_build_object('ok', true); end if;
  select * into f from accounts where id = i.from_id;
  me := jsonb_build_object('u', a.username, 'name', a.display_name);
  r := my_room(f);
  if r.id is not null and r.members->0->>'u' <> f.username then update invites set status = 'expired' where id = i.id; raise exception 'not_leader'; end if;
  if r.id is not null and jsonb_array_length(r.members) >= 4 and not (r.members @> jsonb_build_array(jsonb_build_object('u', a.username))) then update invites set status = 'expired' where id = i.id; raise exception 'party_full'; end if;
  update invites set status = 'accepted' where id = i.id;
  if r.id is null then
    insert into rooms (kind, members, everyone) values ('invite', jsonb_build_array(jsonb_build_object('u', f.username, 'name', f.display_name)), jsonb_build_array(jsonb_build_object('u', f.username, 'name', f.display_name))) returning * into r;
    perform room_open_notice(r.id, false);
  end if;
  perform public.bry_room_leave(p_token, x.id) from rooms x where x.status = 'open' and x.id <> r.id and x.kind = 'invite' and x.members @> jsonb_build_array(jsonb_build_object('u', a.username));
  if not (r.members @> jsonb_build_array(jsonb_build_object('u', a.username))) then
    update rooms set members = members || jsonb_build_array(me),
      everyone = case when everyone @> jsonb_build_array(jsonb_build_object('u', a.username)) then everyone else everyone || jsonb_build_array(me) end where id = r.id;
    insert into room_msgs (room_id, body) values (r.id, format('[%s 님이 일행에 들어왔습니다.]', a.display_name));
  end if;
  return jsonb_build_object('ok', true, 'room', r.id);
end $$;

create or replace function public.bry_presence(p_token text, p_seen bigint default 0) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); r biryeong_private.rooms;
begin
  perform maint_tick();
  r := my_room(a);
  return jsonb_build_object(
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'from', card(f), 'at', i.created_at) order by i.id), '[]'::jsonb)
      from invites i join accounts f on f.id = i.from_id where i.to_id = a.id and i.status = 'pending' and i.created_at > now() - interval '10 minutes'),
    'room', case when r.id is null then null else room_json(r) || jsonb_build_object('last', (select coalesce(max(id), 0) from room_msgs where room_id = r.id),
      'unread', (select count(*) from room_msgs m where m.room_id = r.id and m.id > coalesce(p_seen, 0) and m.sender <> a.username)) end,
    'mail', (select count(*) from grants g where (g.target = a.id or g.target is null) and g.created_at > now() - interval '30 days' and not exists (select 1 from grant_claims c where c.grant_id = g.id and c.account_id = a.id)),
    -- vD.01 안 읽은 밀담 수도 여기서 — 밀담 알림(띠링)이 25~30초 안에 온다
    'dm', (select count(*) from dm_threads t where a.id in (t.user_low, t.user_high) and t.last_by is not null and t.last_by <> a.id and t.last_at > case when t.user_low = a.id then t.seen_low else t.seen_high end),
    'fight', case when r.id is null then null else (select party_json(p) || jsonb_build_object('host_name', (select x->>'name' from jsonb_array_elements(p.members) x limit 1))
      from parties p where p.stage = 'room:' || r.id and p.status = 'open' and p.host <> a.id and p.updated_at > now() - interval '15 minutes' and jsonb_array_length(p.members) < 4
        and not (p.members @> jsonb_build_array(jsonb_build_object('u', a.username))) order by p.id desc limit 1) end,
    -- vD.02.3 관리자의 팝업 공지(정해 둔 시간 안에 접속해 있는 사람에게 한 번 뜬다)
    'popup', (select jsonb_build_object('id', pp.id, 'body', pp.body, 'reload', pp.reload, 'at', pp.created_at) from popups pp where pp.until > now() order by pp.id desc limit 1),
    'bell', case when r.id is null then null else
      (select jsonb_build_object('id',b.id,'room',b.room_id,'sender',b.sender,'name',b.name,'at',b.at)
       from room_bells b where b.room_id = r.id order by b.id desc limit 1) end);
end $$;

-- ════════ V.01-73 알림 · 보이는 칭호 · 우편함(보낸 것 · 시스템 나눔) · 서신 다섯 칸 · 내 기숙사 ════════
-- ── 5) V.01-76 내 기숙사: 방 · 문 잠그기 · 초대(5분) · 향(하루 한 번) · 함께 있는 사람과 짧은 말 ──
create table if not exists biryeong_private.dorm_rooms (
  account_id bigint primary key references biryeong_private.accounts on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  locked     boolean     not null default false,
  updated_at timestamptz not null default now()
);
create table if not exists biryeong_private.dorm_incense (
  host_id bigint not null references biryeong_private.accounts on delete cascade,
  from_id bigint not null references biryeong_private.accounts on delete cascade,
  day     date   not null,
  primary key (host_id, from_id, day)
);
create index if not exists dorm_incense_day on biryeong_private.dorm_incense (day);
-- 초대장: 5분 안에 들어가야 한다. 들어간 뒤(used)에는 나갈 때까지 유효하다
create table if not exists biryeong_private.dorm_invites (
  id         bigint generated always as identity primary key,
  host_id    bigint not null references biryeong_private.accounts on delete cascade,
  guest_id   bigint not null references biryeong_private.accounts on delete cascade,
  created_at timestamptz not null default now(),
  used       boolean not null default false,
  seen_at    timestamptz,
  unique (host_id, guest_id)
);
create table if not exists biryeong_private.dorm_talk (
  id      bigint generated always as identity primary key,
  host_id bigint not null references biryeong_private.accounts on delete cascade,
  sender  text   not null,
  name    text   not null,
  body    text   not null,
  at      timestamptz not null default now()
);
create index if not exists dorm_talk_host on biryeong_private.dorm_talk (host_id, id);
alter table biryeong_private.dorm_rooms enable row level security; alter table biryeong_private.dorm_incense enable row level security;
alter table biryeong_private.dorm_invites enable row level security; alter table biryeong_private.dorm_talk enable row level security;
revoke all on biryeong_private.dorm_rooms, biryeong_private.dorm_incense, biryeong_private.dorm_invites, biryeong_private.dorm_talk from anon, authenticated;

create or replace function biryeong_private.dorm_week(p_host bigint) returns int language sql stable set search_path = biryeong_private as $$
  select count(*)::int from dorm_incense where host_id = p_host and day >= date_trunc('week', now() at time zone 'Asia/Seoul')::date $$;
create or replace function biryeong_private.dorm_invited(p_host bigint, p_guest bigint) returns boolean language sql stable set search_path = biryeong_private as $$
  select exists (select 1 from dorm_invites i join accounts h on h.id = i.host_id where i.host_id = p_host and i.guest_id = p_guest and h.last_seen > now() - interval '3 minutes'
    and (i.created_at > now() - interval '5 minutes' or (i.used and i.seen_at > now() - interval '2 minutes'))) $$;

create or replace function public.bry_dorm_save(p_token text, p_data jsonb) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 60000 then raise exception 'invalid_value'; end if;
  perform throttle_do('dormsave:' || a.id, 30, 600);
  insert into dorm_rooms (account_id, data) values (a.id, p_data) on conflict (account_id) do update set data = excluded.data, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.bry_dorm_mine(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  return jsonb_build_object('locked', coalesce((select locked from dorm_rooms where account_id = a.id), false), 'incense', dorm_week(a.id));
end $$;
create or replace function public.bry_dorm_lock(p_token text, p_locked boolean) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  insert into dorm_rooms (account_id, locked) values (a.id, coalesce(p_locked, false)) on conflict (account_id) do update set locked = excluded.locked;
  return jsonb_build_object('locked', coalesce(p_locked, false));
end $$;
-- 방 목록(가구 자료는 빼고). 한 번도 꾸미지 않은 방은 보이지 않는다
create or replace function public.bry_dorm_list(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  perform throttle_do('dormlist:' || a.id, 30, 60);
  return jsonb_build_object('rooms', (select coalesce(jsonb_agg(jsonb_build_object('username', x.username, 'name', x.display_name, 'locked', r.locked, 'invited', r.locked and dorm_invited(x.id, a.id),
      'w', r.data->'w', 'h', r.data->'h', 'gi', coalesce(r.data->'gi', '0'::jsonb), 'incense', dorm_week(x.id), 'updated_at', r.updated_at) order by r.updated_at desc), '[]'::jsonb)
    from (select * from dorm_rooms where data ? 'items' order by updated_at desc limit 300) r join accounts x on x.id = r.account_id
    where x.id <> a.id and (x.banned_until is null or x.banned_until < now())));
end $$;
create or replace function public.bry_dorm_view(p_token text, p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); h biryeong_private.accounts; r biryeong_private.dorm_rooms; inv boolean;
begin
  perform throttle_do('dormview:' || a.id, 60, 60);
  select * into h from accounts where username = lower(btrim(coalesce(p_username, '')));
  if not found then raise exception 'not_found'; end if;
  select * into r from dorm_rooms where account_id = h.id;
  inv := dorm_invited(h.id, a.id);
  if h.id <> a.id and coalesce(r.locked, false) and not inv then raise exception 'locked'; end if;
  if r.account_id is null and not inv then raise exception 'not_found'; end if;
  if inv then update dorm_invites set used = true, seen_at = now() where host_id = h.id and guest_id = a.id; end if;
  return jsonb_build_object('username', h.username, 'name', h.display_name, 'data', coalesce(r.data, '{}'::jsonb), 'locked', coalesce(r.locked, false), 'invited', inv, 'incense', dorm_week(h.id));
end $$;
create or replace function public.bry_dorm_incense(p_token text, p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); h bigint; n int;
begin
  select x.id into h from accounts x join dorm_rooms r on r.account_id = x.id where x.username = lower(btrim(coalesce(p_username, '')));
  if h is null then raise exception 'not_found'; end if;
  if h = a.id then raise exception 'self'; end if;
  insert into dorm_incense (host_id, from_id, day) values (h, a.id, (now() at time zone 'Asia/Seoul')::date) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'already'; end if;
  delete from dorm_incense where day < (now() at time zone 'Asia/Seoul')::date - 30;
  return jsonb_build_object('ok', true, 'incense', dorm_week(h));
end $$;
create or replace function public.bry_dorm_invite(p_token text, p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); g bigint;
begin
  perform throttle_do('dorminv:' || a.id, 20, 300);
  select id into g from accounts where username = lower(btrim(coalesce(p_username, ''))) and last_seen > now() - interval '3 minutes';
  if g is null or g = a.id then raise exception 'not_found'; end if;
  insert into dorm_invites (host_id, guest_id) values (a.id, g) on conflict (host_id, guest_id) do update set created_at = now(), used = false, seen_at = null;
  delete from dorm_invites where created_at < now() - interval '1 day';
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.bry_dorm_kick(p_token text, p_username text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  delete from dorm_invites where host_id = a.id and guest_id = (select id from accounts where username = lower(btrim(coalesce(p_username, ''))));
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.bry_dorm_leave(p_token text, p_host text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  delete from dorm_invites where guest_id = a.id and used and host_id = (select id from accounts where username = lower(btrim(coalesce(p_host, ''))));
  return jsonb_build_object('ok', true);
end $$;
-- 함께 있기: 주인과 초대받은 손님만. 몇 초마다 부른다(말이 있으면 함께 남긴다)
create or replace function public.bry_dorm_sync(p_token text, p_host text, p_after bigint default 0, p_body text default '') returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); h biryeong_private.accounts; b text := left(btrim(coalesce(p_body, '')), 120);
begin
  select * into h from accounts where username = lower(btrim(coalesce(p_host, '')));
  if not found then raise exception 'not_found'; end if;
  if h.id <> a.id and not dorm_invited(h.id, a.id) then raise exception 'left'; end if;
  if h.id <> a.id then update dorm_invites set used = true, seen_at = now() where host_id = h.id and guest_id = a.id; end if;
  if b <> '' then
    perform throttle_do('dormtalk:' || a.id, 20, 60);
    insert into dorm_talk (host_id, sender, name, body) values (h.id, a.username, a.display_name, b);
    delete from dorm_talk where at < now() - interval '1 day';
  end if;
  return jsonb_build_object(
    'people', (select coalesce(jsonb_agg(jsonb_build_object('username', x.username, 'name', x.display_name, 'title', x.title_id)), '[]'::jsonb) from accounts x
      where x.id = h.id or x.id in (select i.guest_id from dorm_invites i where i.host_id = h.id and i.used and i.seen_at > now() - interval '30 seconds')),
    'msgs', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'u', m.sender, 'name', m.name, 'body', m.body, 'at', m.at) order by m.id), '[]'::jsonb)
      from (select * from dorm_talk where host_id = h.id and id > coalesce(p_after, 0) and at > now() - interval '2 hours' order by id desc limit 40) m));
end $$;
do $$ declare f text; begin
  foreach f in array array['bry_dorm_save(text, jsonb)', 'bry_dorm_mine(text)', 'bry_dorm_lock(text, boolean)', 'bry_dorm_list(text)', 'bry_dorm_view(text, text)', 'bry_dorm_incense(text, text)', 'bry_dorm_invite(text, text)', 'bry_dorm_kick(text, text)', 'bry_dorm_leave(text, text)', 'bry_dorm_sync(text, text, bigint, text)'] loop
    execute 'revoke all on function public.' || f || ' from public'; execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop; end $$;

-- ── 1) 알림: 일행 대화의 마지막 말 · 내 글에 달린 새 댓글 ─────────────────
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'biryeong_private' and table_name = 'accounts' and column_name = 'reply_seen') then
    alter table biryeong_private.accounts add column reply_seen bigint not null default 0;
    update biryeong_private.accounts set reply_seen = coalesce((select max(id) from biryeong_private.posts), 0); -- 예전 댓글까지 한꺼번에 울리지 않게
  end if;
end $$;
create or replace function public.bry_presence(p_token text, p_seen bigint default 0) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); r biryeong_private.rooms;
begin
  perform maint_tick();
  r := my_room(a);
  return jsonb_build_object(
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'from', card(f), 'at', i.created_at) order by i.id), '[]'::jsonb)
      from invites i join accounts f on f.id = i.from_id where i.to_id = a.id and i.status = 'pending' and i.created_at > now() - interval '10 minutes'),
    'room', case when r.id is null then null else room_json(r) || jsonb_build_object('last', (select coalesce(max(id), 0) from room_msgs where room_id = r.id),
      'unread', (select count(*) from room_msgs m where m.room_id = r.id and m.id > coalesce(p_seen, 0) and m.sender <> a.username),
      -- V.01-73 다른 화면에서도 누가 무슨 말을 했는지 보인다
      'last_msg', (select jsonb_build_object('id', m.id, 'name', m.name, 'body', left(m.body, 120)) from room_msgs m where m.room_id = r.id and m.id > coalesce(p_seen, 0) and m.sender <> a.username order by m.id desc limit 1)) end,
    -- V.01-73 낮새들의 터: 내 글에 달린 새 댓글(내가 쓴 것은 빼고 · 읽은 곳까지는 accounts.reply_seen)
    'replies', (select jsonb_build_object('count', count(*), 'list', coalesce((jsonb_agg(jsonb_build_object('id', x.id, 'post', x.parent_id, 'name', x.name, 'body', left(x.body, 120)) order by x.id desc) filter (where x.rn <= 5)), '[]'::jsonb))
      from (select c.id, c.parent_id, c.body, f.display_name as name, row_number() over (order by c.id desc) as rn
        from posts p join posts c on c.parent_id = p.id join accounts f on f.id = c.author
        where p.author = a.id and p.parent_id is null and c.author <> a.id and c.id > a.reply_seen) x),
    -- V.01-76 방 초대장(5분)
    'dorm', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'at', i.created_at, 'from', card(h)) order by i.id), '[]'::jsonb) from dorm_invites i join accounts h on h.id = i.host_id
      where i.guest_id = a.id and not i.used and i.created_at > now() - interval '5 minutes'),
    'mail', (select count(*) from grants g where (g.target = a.id or g.target is null) and g.created_at > now() - interval '30 days' and not exists (select 1 from grant_claims c where c.grant_id = g.id and c.account_id = a.id)),
    -- vD.01 안 읽은 밀담 수도 여기서 — 밀담 알림(띠링)이 25~30초 안에 온다
    'dm', (select count(*) from dm_threads t where a.id in (t.user_low, t.user_high) and t.last_by is not null and t.last_by <> a.id and t.last_at > case when t.user_low = a.id then t.seen_low else t.seen_high end),
    'fight', case when r.id is null then null else (select party_json(p) || jsonb_build_object('host_name', (select x->>'name' from jsonb_array_elements(p.members) x limit 1))
      from parties p where p.stage = 'room:' || r.id and p.status = 'open' and p.host <> a.id and p.updated_at > now() - interval '15 minutes' and jsonb_array_length(p.members) < 4
        and not (p.members @> jsonb_build_array(jsonb_build_object('u', a.username))) order by p.id desc limit 1) end,
    -- vD.02.3 관리자의 팝업 공지(정해 둔 시간 안에 접속해 있는 사람에게 한 번 뜬다)
    'popup', (select jsonb_build_object('id', pp.id, 'body', pp.body, 'reload', pp.reload, 'at', pp.created_at) from popups pp where pp.until > now() order by pp.id desc limit 1),
    'bell', case when r.id is null then null else
      (select jsonb_build_object('id',b.id,'room',b.room_id,'sender',b.sender,'name',b.name,'at',b.at)
       from room_bells b where b.room_id = r.id order by b.id desc limit 1) end);
end $$;
create or replace function public.bry_reply_seen(p_token text, p_id bigint) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  update accounts set reply_seen = greatest(reply_seen, least(coalesce(p_id, 0), coalesce((select max(id) from posts), 0))) where id = a.id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.bry_reply_seen(text, bigint) from public;
grant execute on function public.bry_reply_seen(text, bigint) to anon, authenticated;

-- ── 2) 보이는 칭호: 이름 옆에 붙는다(접속자 · 일행 대화 · 낮새들의 터 · 밀담) ─────────────
alter table biryeong_private.accounts add column if not exists title_id text not null default '';
create or replace function biryeong_private.card(a biryeong_private.accounts) returns jsonb language sql stable as $$
  select jsonb_build_object('username', a.username, 'display_name', a.display_name, 'avatar_symbol', a.avatar_symbol, 'accent', a.accent, 'chat_title', a.chat_title, 'role', a.role, 'title', a.title_id) $$;
create or replace function public.bry_title_set(p_token text, p_title text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token);
begin
  if coalesce(p_title, '') !~ '^[A-Za-z0-9_-]{0,60}$' then raise exception 'invalid_value'; end if;
  if a.title_id is distinct from coalesce(p_title, '') then update accounts set title_id = coalesce(p_title, '') where id = a.id; end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.bry_title_set(text, text) from public;
grant execute on function public.bry_title_set(text, text) to anon, authenticated;
create or replace function biryeong_private.room_json(r biryeong_private.rooms) returns jsonb language sql stable as $$
  select jsonb_build_object('id', r.id, 'kind', r.kind, 'status', r.status, 'members', r.members, 'everyone', r.everyone, 'created_at', r.created_at, 'ended_at', r.ended_at,
    'leader', r.members->0->>'u',
    'titles', (select coalesce(jsonb_object_agg(x.username, x.title_id), '{}'::jsonb) from biryeong_private.accounts x
      where x.title_id <> '' and x.username in (select e->>'u' from jsonb_array_elements(coalesce(r.everyone, r.members)) e))) $$;

-- ── 3) 우편함: 보낸 것도 함께(예전에 보낸 것까지) · 유저 서신과 시스템 우편을 가른다 ────────
create index if not exists grants_gift_by on biryeong_private.grants (gift_by, id desc) where gift_by is not null;
create or replace function public.bry_mail_list(p_token text) returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); same_name boolean;
begin
  perform throttle_do('mail:' || a.id, 20, 60);
  -- 보낸 계정이 적히기 전(gift_by 가 빈) 선물: 표시 이름이 나와 같고, 그 이름을 쓰는 사람이 나뿐일 때만 내가 보낸 것으로 본다
  same_name := (select count(*) from accounts where display_name = a.display_name) = 1;
  return jsonb_build_object(
    'mail', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'payload', g.payload, 'note', g.note, 'gift_from', g.gift_from, 'admin', g.gift_from is null, 'everyone', g.target is null,
        'system', g.gift_from is null or (g.gift_from = '벼룩시장' and g.gift_by is null), 'created_at', g.created_at, 'claimed_at', c.claimed_at) order by g.id desc), '[]'::jsonb)
      from (
        (select * from grants where target = a.id and gift_from is not null and not (gift_from = '벼룩시장' and gift_by is null) order by id desc limit 300)
        union all
        (select * from grants where (target = a.id or target is null) and (gift_from is null or (gift_from = '벼룩시장' and gift_by is null)) and created_at > now() - interval '90 days' order by id desc limit 200)) g
        left join grant_claims c on c.grant_id = g.id and c.account_id = a.id
      where g.target is not null or c.claimed_at is not null),
    'sent', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'payload', g.payload, 'note', g.note, 'to_user', t.username, 'to_name', t.display_name, 'created_at', g.created_at, 'claimed_at', c.claimed_at) order by g.id desc), '[]'::jsonb)
      from (select * from grants where target is not null and (gift_by = a.id or (gift_by is null and same_name and gift_from = a.display_name and gift_from <> '벼룩시장')) order by id desc limit 300) g
        left join accounts t on t.id = g.target left join grant_claims c on c.grant_id = g.id and c.account_id = g.target));
end $$;

-- ── 4) 서신 동봉 다섯 칸 · 하사 아이템 가짓수 늘리기 ─────────────────────────
create or replace function public.bry_gift(p_token text, p_username text, p_payload jsonb, p_note text default '') returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := who(p_token); t biryeong_private.accounts; n bigint; letter boolean := coalesce(p_payload->>'letter', '') = 'true';
begin
  select * into t from accounts where username = lower(btrim(coalesce(p_username, '')));
  if not found or t.id = a.id then raise exception 'not_found'; end if;
  if jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 8000 or coalesce((p_payload->>'money')::int, 0) not between 0 and 100000
     or coalesce((p_payload->>'spirit')::int, 0) <> 0 or (select count(*) from jsonb_object_keys(coalesce(p_payload->'items', '{}'::jsonb))) + jsonb_array_length(coalesce(p_payload->'weapons', '[]'::jsonb)) > 5 then raise exception 'invalid_value'; end if;
  if letter and btrim(coalesce(p_note, '')) = '' then raise exception 'invalid_value'; end if;
  perform throttle_do('gift:' || a.id, 30, 3600);
  insert into grants (target, payload, note, by_admin, gift_from, gift_by)
    values (t.id, p_payload, left(coalesce(p_note, ''), case when letter then 500 else 200 end), '', a.display_name, a.id) returning id into n;
  -- vD.04.2 우정 편지를 보내면 보낸 사람과 받는 사람이 서로 친구가 된다
  if coalesce(p_payload->'items', '{}'::jsonb) ? 'friendship-letter' then
    insert into friends (a, b) values (least(a.id, t.id), greatest(a.id, t.id)) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true, 'id', n, 'friend', coalesce(p_payload->'items', '{}'::jsonb) ? 'friendship-letter');
end $$;
create or replace function public.bry_admin_grant(p_token text, p_username text, p_payload jsonb, p_note text default '') returns jsonb
  language plpgsql security definer set search_path = biryeong_private, public, extensions as $$
declare a biryeong_private.accounts := adm(p_token); t bigint; n bigint;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' or octet_length(p_payload::text) > 60000 or length(coalesce(p_note, '')) > 200 then raise exception 'invalid_value'; end if;
  if coalesce(btrim(p_username), '') <> '' then
    select id into t from accounts where username = lower(btrim(p_username));
    if t is null then raise exception 'user_not_found'; end if;
  end if;
  insert into grants (target, payload, note, by_admin) values (t, p_payload, coalesce(p_note, ''), a.username) returning id into n;
  perform log(a, 'grant', coalesce(nullif(btrim(coalesce(p_username, '')), ''), '(모두)'), p_payload::text);
  return jsonb_build_object('id', n);
end $$;
-- ════════ /V.01-73 ════════

-- ════════ V.01-78 집계 보기 두 개의 Supabase 보안 경고(Security Definer View) 없애기 ════════
--   표 수 · 기여 합계만 돌려주는 함수를 거쳐 읽는다. 누가 무엇을 골랐는지는 지금처럼 밖에서 볼 수 없다.
create or replace function public.bry_story_tally_rows() returns table (branch text, option smallint, votes int)
  language sql stable security definer set search_path = pg_catalog, public, biryeong_private as $$
  select c.branch, c.option, count(*)::int from public.story_choices c join biryeong_private.accounts a on a.username = c.account group by c.branch, c.option $$;
create or replace function public.bry_story_contrib_rows() returns table (event text, total int, players int)
  language sql stable security definer set search_path = pg_catalog, public as $$
  select c.event, sum(c.amount)::int, count(distinct c.player_id)::int from public.story_contrib c group by c.event $$;
revoke all on function public.bry_story_tally_rows(), public.bry_story_contrib_rows() from public;
grant execute on function public.bry_story_tally_rows(), public.bry_story_contrib_rows() to anon, authenticated;
create or replace view public.story_tally with (security_invoker = on) as select branch, option, votes from public.bry_story_tally_rows();
create or replace view public.story_contrib_totals with (security_invoker = on) as select event, total, players from public.bry_story_contrib_rows();
grant select on public.story_tally, public.story_contrib_totals to anon, authenticated;
-- ════════ /V.01-78 ════════

-- ── 7) 버전 ───────────────────────────────────────────────────────
create or replace function public.bry_status() returns jsonb language sql stable security definer set search_path = biryeong_private as $$
  select jsonb_build_object('ok', true, 'version', 'V.01', 'admin_code_set', exists (select 1 from admin_secret),
    'wiped_at', (select wiped_at from maint where id = 1)) $$;
revoke all on function public.bry_status() from public;
grant execute on function public.bry_status() to anon, authenticated;

commit;
notify pgrst, 'reload schema';
