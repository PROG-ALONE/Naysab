-- نَيْسَب 9: كل دخول زيارة بمدتها، وتقرير لكل شخص ولكل مدة، ومتصلون الآن للجميع، وصدارة بلا رقم مكرر وبسجل لكل يوم، وصورة يختار صاحبها ظهورها، وفحص إشعار حقيقي.
begin;
create table if not exists mh.visits (id bigint generated always as identity primary key, user_id uuid not null references auth.users (id) on delete cascade, at timestamptz not null default now(), last timestamptz not null default now(), sec integer not null default 0 check (sec >= 0), platform text not null default '' check (length(platform) <= 20));
create index if not exists visits_user on mh.visits (user_id, last desc); create index if not exists visits_at on mh.visits (at);
alter table mh.visits enable row level security; revoke all on mh.visits from public, anon, authenticated;

-- النبضة تمدّ الزيارة المفتوحة، أو تبدأ زيارة إن غاب أكثر من خمس دقائق. وتعيد عدد المتصلين
create or replace function public.mh_live() returns integer language plpgsql stable security definer set search_path = '' as $$
begin perform mh.uid(); return (select count(*) from mh.accounts where last_seen > now() - interval '2 minutes'); end $$;
drop function if exists public.mh_beat(integer, text, text);
create function public.mh_beat(p_sec integer, p_platform text default '', p_ver text default '') returns integer language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); s integer; v bigint; begin
  if mh.is_admin(u) then return public.mh_live(); end if;
  select least(greatest(coalesce(p_sec, 0), 0), 90, greatest(0, extract(epoch from now() - last_seen)::integer + 5)) into s from mh.accounts where user_id = u for update; if s is null then return 0; end if;
  update mh.accounts set last_seen = now(), sec = sec + s, ver = left(coalesce(p_ver, ''), 20) where user_id = u;
  insert into mh.days as d (day, user_id, sec, platform) values (mh.today(), u, s, left(coalesce(p_platform, ''), 20)) on conflict (day, user_id) do update set sec = d.sec + excluded.sec;
  select id into v from mh.visits where user_id = u and last > now() - interval '5 minutes' order by last desc limit 1;
  if v is null then insert into mh.visits (user_id, at, sec, platform) values (u, now() - make_interval(secs => s), s, left(coalesce(p_platform, ''), 20)); delete from mh.visits where user_id = u and at < now() - interval '400 days';
  else update mh.visits set last = now(), sec = sec + s where id = v; end if;
  return (select count(*) from mh.accounts where last_seen > now() - interval '2 minutes');
end $$;

-- ---------- الصورة والصدارة ----------
create or replace function mh.pic_ok(p text, n integer) returns boolean language sql immutable set search_path = '' as $$ select p is not null and length(p) <= n and p ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/=]+$' $$;
create or replace function public.mh_board_card(p_show jsonb, p_card jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); c jsonb := p_card; s jsonb := mh.pick(p_show, array['pct', 'count', 'week', 'habits', 'tasks', 'goals', 'streak', 'road', 'pic']); begin
  if not mh.can_write(u) then return; end if; if pg_column_size(p_card) > 24000 then raise exception 'too_big' using errcode = '22023'; end if;
  if not mh.pic_ok(c ->> 'pic', 12000) then c := c - 'pic'; end if; if not mh.pic_ok(c ->> 'pc', 2600) then c := c - 'pc'; end if;
  update mh.board set show = s, card = mh.pick(c, mh.allowed(s) || array['who', 'lv'] || case when s -> 'pic' = 'true'::jsonb then array['pc'] else '{}'::text[] end), card_at = now() where user_id = u;
end $$;
-- الترتيب: النقاط، ثم ما أُنجز، ثم الأقدم. فلا يتكرر رقم. واليوم المطلوب قد يكون أي يوم مضى من سنة
create or replace function public.mh_board(p_span text default 'day', p_day date default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); d date := least(greatest(coalesce(p_day, mh.today()), mh.today() - 400), mh.today() + 1); a date := d - case p_span when 'week' then 6 when 'month' then 29 else 0 end; begin
  return (with s as (select b.user_id, b.id, b.name, b.hidden, mh.allowed(b.show) k, b.card -> 'who' who, b.card ->> 'pc' pc, (b.card ->> 'lv')::int lv, c.created_at born, coalesce(sum(x.pts), 0)::int + coalesce((select sum(z.pts) from mh.bonus z where z.user_id = b.user_id and z.day between a and d), 0)::int pts, round(avg(x.pct))::int pct, coalesce(sum(x.tasks), 0)::int tasks, coalesce(sum(x.habits), 0)::int habits, count(x.day)::int days
      from mh.board b left join mh.board_days x on x.user_id = b.user_id and x.day between a and d join mh.accounts c on c.user_id = b.user_id where c.last_seen > now() - interval '45 days' and (d >= mh.today() or (c.created_at at time zone 'Asia/Baghdad')::date <= d) group by b.user_id, b.id, b.name, b.hidden, b.show, b.card, c.created_at),
    r as (select s.*, row_number() over (order by pts desc, tasks + habits desc, born, id) n from s where not hidden)
    select jsonb_build_object('n', (select count(*) from r), 'day', d, 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'n', q.n, 'name', q.name, 'pts', q.pts, 'lv', q.lv, 'who', q.who, 'pc', q.pc, 'pct', case when q.user_id = u or 'pct' = any (q.k) then q.pct end, 'tasks', case when q.user_id = u or 'count' = any (q.k) then q.tasks end, 'habits', case when q.user_id = u or 'count' = any (q.k) then q.habits end, 'days', q.days, 'road', 'road' = any (q.k), 'me', q.user_id = u) order by q.n) from (select * from r order by n limit 100) q), '[]'::jsonb),
      'me', (select jsonb_build_object('name', b.name, 'hidden', b.hidden, 'show', b.show, 'n', (select r.n from r where r.user_id = u)) from mh.board b where b.user_id = u)));
end $$;
-- سجل الصدارة: أول ثلاثة في كل يوم، وموضعك أنت
create or replace function public.mh_board_log(p_n integer default 14) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); n int := least(greatest(coalesce(p_n, 14), 1), 60); begin
  return (with r as (select x.day, b.user_id, b.name, b.card ->> 'pc' pc, x.pts, row_number() over (partition by x.day order by x.pts desc, x.tasks + x.habits desc, a.created_at, b.id) k from mh.board_days x join mh.board b on b.user_id = x.user_id and not b.hidden join mh.accounts a on a.user_id = x.user_id where x.day > mh.today() - n and x.day <= mh.today() and x.pts > 0)
    select coalesce(jsonb_agg(z.j order by z.day desc), '[]'::jsonb) from (select r.day, jsonb_build_object('d', r.day, 'top', jsonb_agg(jsonb_build_object('name', r.name, 'pc', r.pc, 'pts', r.pts, 'me', r.user_id = u) order by r.k) filter (where r.k <= 3), 'n', max(r.k) filter (where r.user_id = u), 'pts', max(r.pts) filter (where r.user_id = u), 'of', count(*)) j from r group by r.day) z);
end $$;

-- ---------- الإشعارات ----------
-- هل هذا الجهاز مسجل عندنا؟ وإشعار حقيقي يصل إليه خلال دقيقة
create or replace function public.mh_push_has(p_endpoint text) returns boolean language plpgsql stable security definer set search_path = '' as $$ declare u uuid := mh.uid(); begin return exists (select 1 from mh.push where user_id = u and endpoint = p_endpoint); end $$;
create or replace function public.mh_push_try(p_endpoint text, p_t text, p_b text) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); c mh.push_conf; s mh.push; begin
  select * into s from mh.push where user_id = u and endpoint = p_endpoint; if not found then return false; end if; select * into c from mh.push_conf; if c.priv is null then return false; end if;
  if (select count(*) from mh.tries where user_id = u and at > now() - interval '1 hour') >= 10 then return false; end if; insert into mh.tries (user_id) values (u);
  perform net.http_post(url := c.url || '/api/push', body := jsonb_build_object('pub', c.pub, 'priv', c.priv, 'sub', jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth), 'msg', jsonb_build_object('title', left(p_t, 80), 'body', left(p_b, 160), 'url', '/', 'tag', 'z:try')), headers := '{"content-type":"application/json"}'::jsonb, timeout_milliseconds := 8000); return true;
end $$;

-- ---------- الأدمن: كل شخص بتفاصيله، ولأي مدة ----------
create or replace function public.mh_admin_person(p_user uuid, p_a date, p_b date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b date := least(p_b, mh.today()); a date := greatest(p_a, b - 400); pr jsonb; begin
  perform mh.require_admin(); select data into pr from mh.items where user_id = p_user and kind = 'pref' and not gone limit 1;
  return public.mh_admin_user(p_user) || (with dy as (select * from mh.days where user_id = p_user and day between a and b), vs as (select * from mh.visits where user_id = p_user and (at at time zone 'Asia/Baghdad')::date between a and b), bd as (select * from mh.board_days where user_id = p_user and day between a and b)
    select jsonb_build_object('a', a, 'b', b, 'p', jsonb_build_object('sec', coalesce((select sum(sec) from dy), 0), 'opens', coalesce((select sum(opens) from dy), 0), 'days', (select count(*) from dy), 'pts', coalesce((select sum(pts) from bd), 0), 'tasks', coalesce((select sum(tasks) from bd), 0), 'habits', coalesce((select sum(habits) from bd), 0), 'pct', (select round(avg(pct)) from bd), 'visits', (select count(*) from vs), 'avg', coalesce((select round(avg(sec)) from vs), 0), 'max', coalesce((select max(sec) from vs), 0)),
      'visits', coalesce((select jsonb_agg(jsonb_build_object('at', v.at, 'sec', v.sec, 'platform', v.platform) order by v.at desc) from (select * from vs order by at desc limit 200) v), '[]'::jsonb),
      'hours', coalesce((select jsonb_object_agg(h, c) from (select extract(hour from at at time zone 'Asia/Baghdad')::int h, count(*) c from vs group by 1) z), '{}'::jsonb),
      'byday', coalesce((select jsonb_agg(jsonb_build_object('d', g.d, 'sec', coalesce(x.sec, 0), 'opens', coalesce(x.opens, 0), 'pts', y.pts, 'pct', y.pct, 'tasks', y.tasks, 'habits', y.habits) order by g.d) from (select a + i d from generate_series(0, b - a) i) g left join dy x on x.day = g.d left join bd y on y.day = g.d), '[]'::jsonb),
      'who', jsonb_build_object('y', pr #> '{who,y}', 'g', pr #> '{who,g}', 'city', pr -> 'city', 'cc', pr -> 'cc', 'wake', pr -> 'wake', 'bed', pr -> 'bed', 'pal', pr -> 'pal', 'pray', pr -> 'pray')));
end $$;
create or replace function public.mh_admin_export(p_a date, p_b date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b date := least(p_b, mh.today()); a date := greatest(p_a, b - 400); begin perform mh.require_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'email', u.email, 'joined', x.created_at, 'seen', x.last_seen, 'plan', mh.state_of(x), 'by', x.paid_by, 'platform', x.platform, 'installed', x.installed_at is not null, 'push', exists (select 1 from mh.push p where p.user_id = x.user_id), 'total', x.sec, 'sec', coalesce(d.sec, 0), 'opens', coalesce(d.opens, 0), 'days', coalesce(d.n, 0), 'visits', coalesce(v.n, 0), 'avg', coalesce(v.av, 0), 'pts', coalesce(o.pts, 0), 'tasks', coalesce(o.tasks, 0), 'habits', coalesce(o.habits, 0), 'pct', o.pct) order by coalesce(d.sec, 0) desc), '[]'::jsonb)
    from mh.accounts x join auth.users u on u.id = x.user_id left join lateral (select sum(sec) sec, sum(opens) opens, count(*) n from mh.days where user_id = x.user_id and day between a and b) d on true left join lateral (select count(*) n, round(avg(sec)) av from mh.visits where user_id = x.user_id and (at at time zone 'Asia/Baghdad')::date between a and b) v on true left join lateral (select sum(pts) pts, sum(tasks) tasks, sum(habits) habits, round(avg(pct)) pct from mh.board_days where user_id = x.user_id and day between a and b) o on true); end $$;

do $$ declare f record; begin for f in select p.oid::regprocedure s, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where (n.nspname = 'mh' and p.proname = 'pic_ok') or (n.nspname = 'public' and p.proname in ('mh_live', 'mh_beat', 'mh_board_log', 'mh_push_has', 'mh_push_try', 'mh_admin_person', 'mh_admin_export', 'mh_board', 'mh_board_card')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s); if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.s); end if; end loop; end $$;
commit;
