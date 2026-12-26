-- نَيْسَب 7: صفحة شخص في الصدارة بما يسمح به هو، ومشاركة قسم مع الأهل، وإرسال مهمة أو غرض إلى عضو.
-- الخصوصية: صاحب الحساب يختار كل خانة بنفسه، ولا يخرج من الخادم إلا ما اختاره. لا بريد ولا مدينة ولا رقم حساب في أي رد.
begin;
alter table mh.board add column if not exists show jsonb not null default '{}'::jsonb check (jsonb_typeof(show) = 'object' and pg_column_size(show) < 600),
  add column if not exists card jsonb not null default '{}'::jsonb check (jsonb_typeof(card) = 'object' and pg_column_size(card) < 9000), add column if not exists card_at timestamptz;
alter table mh.members add column if not exists share jsonb not null default '{}'::jsonb check (jsonb_typeof(share) = 'object' and pg_column_size(share) < 600),
  add column if not exists snap jsonb not null default '{}'::jsonb check (jsonb_typeof(snap) = 'object' and pg_column_size(snap) < 16000), add column if not exists snap_at timestamptz;
alter table mh.circles drop constraint if exists circles_kind_check; alter table mh.circles add constraint circles_kind_check check (kind in ('couple', 'group', 'family'));
-- ما يرسله عضو إلى عضو، وينتظر قبوله
create table if not exists mh.sends (
  id uuid primary key default gen_random_uuid(), circle uuid not null references mh.circles (id) on delete cascade,
  from_user uuid not null references auth.users (id) on delete cascade, to_user uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('task', 'buy')), t text not null check (length(t) between 1 and 160), d date, at text check (at ~ '^\d\d:\d\d$'), created_at timestamptz not null default now()
);
create index if not exists sends_to on mh.sends (to_user, circle); create index if not exists sends_from on mh.sends (from_user); create index if not exists sends_circle on mh.sends (circle);
alter table mh.sends enable row level security; revoke all on mh.sends from public, anon, authenticated;

-- المفاتيح المسموحة فقط، وما عداها يُسقط قبل الحفظ
create or replace function mh.pick(p jsonb, k text[]) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end) e where e.key = any (k) $$;
create or replace function mh.allowed(p jsonb) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(e.key), '{}') from jsonb_each(case when jsonb_typeof(p) = 'object' then p else '{}'::jsonb end) e where e.value = 'true'::jsonb $$;

create or replace function public.mh_board_card(p_show jsonb, p_card jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); k text[] := array['week', 'habits', 'tasks', 'goals', 'streak']; s jsonb := mh.pick(p_show, k); begin
  if not mh.can_write(u) then return; end if;
  if pg_column_size(p_card) > 9000 then raise exception 'too_big' using errcode = '22023'; end if;
  -- لا يُحفظ أصلاً إلا ما سمح به صاحبه
  update mh.board set show = s, card = mh.pick(p_card, mh.allowed(s) || array['who', 'lv']), card_at = now() where user_id = u;
end $$;
create or replace function public.mh_board_profile(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); b mh.board; begin
  select * into b from mh.board where id = p_id and (not hidden or user_id = u); if not found then return null; end if;
  return jsonb_build_object('name', b.name, 'me', b.user_id = u, 'show', to_jsonb(mh.allowed(b.show)), 'card', mh.pick(b.card, mh.allowed(b.show) || array['who', 'lv']), 'at', b.card_at,
    'days', coalesce((select jsonb_agg(jsonb_build_object('d', x.day, 'p', x.pts, 'c', x.pct) order by x.day) from mh.board_days x where x.user_id = b.user_id and x.day > mh.today() - 30), '[]'::jsonb),
    'sum', (select jsonb_build_object('pts', coalesce(sum(x.pts), 0), 'tasks', coalesce(sum(x.tasks), 0), 'habits', coalesce(sum(x.habits), 0), 'days', count(*)) from mh.board_days x where x.user_id = b.user_id and x.day > mh.today() - 30));
end $$;
create or replace function public.mh_board(p_span text default 'day', p_day date default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); d date := least(greatest(coalesce(p_day, mh.today()), mh.today() - 1), mh.today() + 1); a date := d - case p_span when 'week' then 6 when 'month' then 29 else 0 end; begin
  return (with s as (select b.user_id, b.id, b.name, b.hidden, sum(x.pts)::int pts, round(avg(x.pct))::int pct, sum(x.tasks)::int tasks, sum(x.habits)::int habits, count(*)::int days from mh.board b join mh.board_days x on x.user_id = b.user_id where x.day between a and d group by 1, 2, 3, 4),
    r as (select s.*, rank() over (order by pts desc, pct desc) n from s where not hidden and pts > 0)
    select jsonb_build_object('n', (select count(*) from r), 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'n', q.n, 'name', q.name, 'pts', q.pts, 'pct', q.pct, 'tasks', q.tasks, 'habits', q.habits, 'days', q.days, 'me', q.user_id = u) order by q.n, q.name) from (select * from r order by n, name limit 100) q), '[]'::jsonb),
      'me', (select jsonb_build_object('name', b.name, 'hidden', b.hidden, 'show', b.show, 'n', (select r.n from r where r.user_id = u)) from mh.board b where b.user_id = u)));
end $$;

-- ---------- الأهل ----------
create or replace function public.mh_circle_snap(p_circle uuid, p_share jsonb, p_data jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.writer(); s jsonb := mh.pick(p_share, array['road', 'tasks', 'buy', 'goals', 'week']); begin
  perform mh.my_circle(p_circle, u); if pg_column_size(p_data) > 16000 then raise exception 'too_big' using errcode = '22023'; end if;
  update mh.members set share = s, snap = mh.pick(p_data, mh.allowed(s)), snap_at = now() where circle = p_circle and user_id = u;
end $$;
create or replace function public.mh_circle_views() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); begin
  return jsonb_build_object('members', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'circle', m.circle, 'share', to_jsonb(mh.allowed(m.share)), 'snap', mh.pick(m.snap, mh.allowed(m.share)), 'at', m.snap_at)) from mh.members me join mh.members m on m.circle = me.circle where me.user_id = u), '[]'::jsonb),
    'inbox', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'circle', x.circle, 'nick', m.nick, 'kind', x.kind, 't', x.t, 'd', x.d, 'at', x.at) order by x.created_at) from mh.sends x join mh.members m on m.circle = x.circle and m.user_id = x.from_user where x.to_user = u), '[]'::jsonb));
end $$;
create or replace function public.mh_circle_send(p_circle uuid, p_member uuid, p_kind text, p_t text, p_d date default null, p_at text default null) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.writer(); r uuid; n text; x text := left(btrim(regexp_replace(coalesce(p_t, ''), '[[:cntrl:]\s]+', ' ', 'g')), 160); begin
  perform mh.my_circle(p_circle, u); select m.user_id into r from mh.members m where m.id = p_member and m.circle = p_circle and m.user_id <> u; if r is null then raise exception 'not_member' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text, 9));
  if x = '' then raise exception 'empty' using errcode = '22023'; end if; if (select count(*) from mh.sends where from_user = u and to_user = r) >= 20 then raise exception 'too_many' using errcode = '54000'; end if;
  insert into mh.sends (circle, from_user, to_user, kind, t, d, at) values (p_circle, u, r, p_kind, x, p_d, p_at);
  select nick into n from mh.members where circle = p_circle and user_id = u;
  insert into mh.reminders (user_id, key, at, title, body, url) values (r, 'c:s:' || gen_random_uuid(), now(), left(n || case p_kind when 'buy' then ' يطلب شراء' else ' أرسل لك مهمة' end, 120), left(x, 200), '/#board') on conflict do nothing;
end $$;
create or replace function public.mh_circle_take(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin delete from mh.sends where id = p_id and to_user = mh.uid(); end $$;
create or replace function public.mh_circle_leave(p_circle uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); begin
  delete from mh.members where circle = p_circle and user_id = u; if not found then return; end if;
  delete from mh.cheers where circle = p_circle and u in (from_user, to_user); delete from mh.sends where circle = p_circle and u in (from_user, to_user); delete from mh.invites where circle = p_circle and by_user = u;
  delete from mh.circles c where c.id = p_circle and not exists (select 1 from mh.members m where m.circle = c.id);
end $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'mh' or (n.nspname = 'public' and p.proname like 'mh\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s); if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.s); end if; end loop; end $$;
commit;
