-- لوحة الأدمن الكاملة: متصلون الآن ودقائق الاستخدام، تفعيل بضغطة وهدايا وأكواد موجّهة، تقارير لأي مدة، آراء محددة المكان بنقاط، والصدارة للجميع بأقل ما يُعرض.
-- لا يرى الأدمن نص مهمة ولا عادة ولا عبادة: أعداد فقط.
begin;
alter table mh.accounts add column if not exists sec bigint not null default 0, add column if not exists ver text not null default '' check (length(ver) <= 20), add column if not exists bonus integer not null default 0 check (bonus between 0 and 1000000);
alter table mh.accounts drop constraint if exists accounts_paid_by_check; alter table mh.accounts add constraint accounts_paid_by_check check (paid_by in ('', 'code', 'sarh', 'admin', 'gift'));
alter table mh.days add column if not exists sec integer not null default 0, add column if not exists opens integer not null default 0, add column if not exists platform text not null default '' check (length(platform) <= 20);
-- plain: يبقى ظاهراً للأدمن حتى يُستعمل الكود، ثم يُمحى ولا تبقى إلا بصمته
alter table mh.codes add column if not exists plain text check (length(plain) <= 24), add column if not exists for_user uuid references auth.users (id) on delete cascade;
create index if not exists codes_for on mh.codes (for_user) where for_user is not null;
create table if not exists mh.grants (id bigint generated always as identity primary key, user_id uuid not null references auth.users (id) on delete cascade, how text not null check (how in ('code', 'sarh', 'admin', 'gift')), days integer, note text not null default '' check (length(note) <= 120), at timestamptz not null default now());
create index if not exists grants_user on mh.grants (user_id, at desc); create index if not exists grants_at on mh.grants (at desc);
-- تفعيل ينتظر صاحبه: بريد لم يسجل بعد
create table if not exists mh.waiting (email text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 120), days integer check (days between 1 and 3650), note text not null default '' check (length(note) <= 120), at timestamptz not null default now());
create table if not exists mh.bonus (id bigint generated always as identity primary key, user_id uuid not null references auth.users (id) on delete cascade, pts integer not null check (pts between 1 and 1000), day date not null, why text not null default '' check (length(why) <= 120), seen boolean not null default false);
create index if not exists bonus_user on mh.bonus (user_id, day);
alter table mh.feedback add column if not exists place jsonb not null default '{}'::jsonb check (jsonb_typeof(place) = 'object' and pg_column_size(place) < 2500), add column if not exists parts jsonb not null default '{}'::jsonb check (jsonb_typeof(parts) = 'object' and pg_column_size(parts) < 9000),
  add column if not exists dev text not null default '' check (length(dev) <= 80), add column if not exists status text not null default 'new' check (status in ('new', 'ok', 'done', 'no')), add column if not exists pts integer not null default 0 check (pts between 0 and 1000), add column if not exists reply text not null default '' check (length(reply) <= 400);
-- من أخذ محطة أو مهمة من غيره: اسمه في الصدارة واسم المأخوذ فقط
create table if not exists mh.takes (id bigint generated always as identity primary key, owner uuid not null references auth.users (id) on delete cascade, by_user uuid not null references auth.users (id) on delete cascade, name text not null check (length(name) <= 30), what text not null check (length(what) between 1 and 160), at timestamptz not null default now(), seen boolean not null default false);
create index if not exists takes_owner on mh.takes (owner, at desc); create index if not exists takes_by on mh.takes (by_user, at);
do $$ declare t text; begin foreach t in array array['grants', 'waiting', 'bonus', 'takes'] loop execute format('alter table mh.%I enable row level security', t); execute format('revoke all on mh.%I from public, anon, authenticated', t); end loop; end $$;

-- ---------- المستخدم ----------
-- الاسم الأول في الصدارة مستعار حتى يختار صاحبه غيره
create or replace function mh.seat(u uuid) returns void language plpgsql security definer set search_path = '' as $$
declare n text; begin
  if exists (select 1 from mh.board where user_id = u) then return; end if;
  for i in 1..8 loop n := 'سائر ' || (1000 + floor(random() * 99000))::int; exit when not exists (select 1 from mh.board where name = n); end loop;
  insert into mh.board (user_id, name) values (u, n) on conflict do nothing;
end $$;
create or replace function mh.tell(u uuid, k text, t text, b text) returns void language sql security definer set search_path = '' as $$
  insert into mh.reminders (user_id, key, at, title, body, url) values (u, left(k, 120), now(), left(t, 120), left(b, 200), '/#board') on conflict do nothing $$;

create or replace function mh.activate(u uuid, p_days integer, p_how text, p_note text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update mh.accounts set paid_until = case when p_days is null or (plan = 'paid' and paid_until is null) then null else greatest(now(), case when plan = 'paid' then paid_until else now() end) + make_interval(days => p_days) end, plan = 'paid' where user_id = u;
  update mh.accounts set paid_by = p_how where user_id = u;
  insert into mh.grants (user_id, how, days, note) values (u, p_how, p_days, left(coalesce(p_note, ''), 120));
end $$;

create or replace function public.mh_me(p_platform text default '', p_installed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); a mh.accounts; w mh.waiting; m text; begin
  if mh.is_admin(u) then return jsonb_build_object('admin', true, 'name', 'صَرح', 'plan', 'paid', 'write', true, 'until', null, 'vapid', (select c.pub from mh.push_conf c)); end if;
  insert into mh.accounts as x (user_id, name, platform, installed_at)
  select u, left(coalesce(nullif(z.raw_user_meta_data ->> 'full_name', ''), split_part(z.email, '@', 1), ''), 60), left(coalesce(p_platform, ''), 20), case when p_installed then now() end from auth.users z where z.id = u
  on conflict (user_id) do update set last_seen = now(), platform = excluded.platform, installed_at = coalesce(x.installed_at, excluded.installed_at);
  select lower(email) into m from auth.users where id = u and email_confirmed_at is not null;
  delete from mh.waiting where email = m returning * into w; if found then perform mh.activate(u, w.days, 'gift', w.note); end if;
  insert into mh.days as d (day, user_id, opens, platform) values (mh.today(), u, 1, left(coalesce(p_platform, ''), 20)) on conflict (day, user_id) do update set opens = d.opens + 1, platform = excluded.platform;
  perform mh.seat(u); select * into a from mh.accounts where user_id = u;
  return jsonb_build_object('admin', false, 'name', a.name, 'plan', a.plan, 'write', mh.can_write(u), 'now', now(), 'until', case a.plan when 'trial' then a.trial_until when 'paid' then a.paid_until end, 'sarh', a.sarh_user is not null, 'by', a.paid_by,
    'vapid', (select c.pub from mh.push_conf c), 'board', (select b.name from mh.board b where b.user_id = u), 'bonus', a.bonus,
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('pts', b.pts, 'why', b.why)) from mh.bonus b where b.user_id = u and not b.seen), '[]'::jsonb),
    'takes', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'what', t.what, 'at', t.at) order by t.at desc) from (select * from mh.takes where owner = u and not seen order by at desc limit 20) t), '[]'::jsonb),
    'codes', coalesce((select jsonb_agg(jsonb_build_object('c', c.plain, 'days', c.days)) from mh.codes c where c.for_user = u and c.plain is not null and c.disabled_at is null and c.uses < c.max_uses), '[]'::jsonb));
end $$;
create or replace function public.mh_seen() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); begin update mh.bonus set seen = true where user_id = u and not seen; update mh.takes set seen = true where owner = u and not seen; end $$;

-- نبضة كل دقيقة والتطبيق أمام صاحبه. الزمن يُحسب بساعة الخادم فلا يُنفخ
create or replace function public.mh_beat(p_sec integer, p_platform text default '', p_ver text default '') returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); s integer; begin
  if mh.is_admin(u) then return; end if;
  select least(greatest(coalesce(p_sec, 0), 0), 90, greatest(0, extract(epoch from now() - last_seen)::integer + 5)) into s from mh.accounts where user_id = u for update; if s is null then return; end if;
  update mh.accounts set last_seen = now(), sec = sec + s, ver = left(coalesce(p_ver, ''), 20) where user_id = u;
  insert into mh.days as d (day, user_id, sec, platform) values (mh.today(), u, s, left(coalesce(p_platform, ''), 20)) on conflict (day, user_id) do update set sec = d.sec + excluded.sec;
end $$;

create or replace function public.mh_redeem(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); c mh.codes; h bytea := sha256(convert_to(upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')); begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 7));
  if (select count(*) from mh.tries where user_id = u and at > now() - interval '1 hour') >= 10 then return jsonb_build_object('ok', false, 'why', 'wait'); end if;
  insert into mh.tries (user_id) values (u);
  if not exists (select 1 from mh.accounts where user_id = u and plan <> 'stopped') then return jsonb_build_object('ok', false, 'why', 'stopped'); end if;
  select * into c from mh.codes where hash = h for update;
  if not found or c.disabled_at is not null or (c.for_user is not null and c.for_user <> u) then return jsonb_build_object('ok', false, 'why', 'bad'); end if;
  if c.uses >= c.max_uses or exists (select 1 from mh.code_uses where code_id = c.id and user_id = u) then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  insert into mh.code_uses (code_id, user_id) values (c.id, u);
  update mh.codes set uses = uses + 1, plain = case when uses + 1 >= max_uses then null else plain end where id = c.id;
  perform mh.activate(u, c.days, case when c.for_user is null then 'code' else 'gift' end, '•••• ' || c.hint || case when c.label = '' then '' else ' · ' || c.label end);
  return jsonb_build_object('ok', true);
end $$;
-- تفعيل صَرح يظهر في السجل أيضاً
do $$ declare d text := pg_get_functiondef('public.mh_sarh_link(text)'::regprocedure); a text := 'update mh.accounts set plan = ''paid'', paid_until = null, paid_by = ''sarh'' where user_id = u and not (plan = ''paid'' and paid_until is null);'; begin
  if position('mh.grants' in d) > 0 then return; end if; if position(a in d) = 0 then raise exception 'mh_sarh_link changed'; end if;
  execute replace(d, a, a || ' if found then insert into mh.grants (user_id, how, note) values (u, ''sarh'', ''من متجر صَرح''); end if;'); end $$;

create or replace function public.mh_note(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); k text := p ->> 'kind'; s int := (p ->> 'stars')::int; b text; begin
  if jsonb_typeof(p) <> 'object' or pg_column_size(p) > 12000 then raise exception 'too_big' using errcode = '22023'; end if;
  if (select count(*) from mh.feedback where user_id = u and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many' using errcode = '54000'; end if;
  b := left(btrim(coalesce(p #>> '{parts,what}', '') || coalesce(E'\n' || nullif(p #>> '{parts,want}', ''), '')), 2000);
  insert into mh.feedback (user_id, kind, stars, body, place, parts, dev) values (u, k, s, b, mh.pick(coalesce(p -> 'place', '{}'), array['tab', 'in', 'name', 'kind', 'sel', 'x', 'y', 'w', 'h', 'vw', 'vh']), mh.pick(coalesce(p -> 'parts', '{}'), array['what', 'want', 'how', 'good']), left(coalesce(p ->> 'dev', ''), 80));
end $$;
create or replace function public.mh_my_notes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); begin return (select coalesce(jsonb_agg(jsonb_build_object('kind', f.kind, 'body', f.body, 'at', f.created_at, 'status', f.status, 'pts', f.pts, 'reply', f.reply, 'place', f.place) order by f.id desc), '[]'::jsonb) from (select * from mh.feedback where user_id = u order by id desc limit 30) f); end $$;

-- ---------- الصدارة: الجميع، والنقاط وحدها تظهر حتى يسمح صاحبها بغيرها ----------
create or replace function public.mh_board_join(p_name text, p_on boolean default true) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); n text := btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]\s]+', ' ', 'g')); begin
  if not p_on then delete from mh.board where user_id = u; perform mh.seat(u); return jsonb_build_object('ok', true, 'name', (select name from mh.board where user_id = u)); end if;
  if not mh.can_write(u) then raise exception 'read_only' using errcode = '42501'; end if;
  if length(n) not between 2 and 24 or n ~ '[<>@]|https?:|www\.|\d{6,}' then return jsonb_build_object('ok', false, 'why', 'name'); end if;
  if exists (select 1 from mh.board where lower(name) = lower(n) and user_id <> u) then return jsonb_build_object('ok', false, 'why', 'taken'); end if;
  insert into mh.board (user_id, name) values (u, n) on conflict (user_id) do update set name = excluded.name; return jsonb_build_object('ok', true, 'name', n);
end $$;
create or replace function public.mh_board_card(p_show jsonb, p_card jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); s jsonb := mh.pick(p_show, array['pct', 'count', 'week', 'habits', 'tasks', 'goals', 'streak', 'road']); begin
  if not mh.can_write(u) then return; end if; if pg_column_size(p_card) > 9000 then raise exception 'too_big' using errcode = '22023'; end if;
  update mh.board set show = s, card = mh.pick(p_card, mh.allowed(s) || array['who', 'lv']), card_at = now() where user_id = u;
end $$;
create or replace function public.mh_board_profile(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); b mh.board; k text[]; begin
  select * into b from mh.board where id = p_id and (not hidden or user_id = u); if not found then return null; end if; k := mh.allowed(b.show);
  return jsonb_build_object('id', b.id, 'name', b.name, 'me', b.user_id = u, 'show', to_jsonb(k), 'card', mh.pick(b.card, k || array['who', 'lv']), 'at', b.card_at,
    'days', case when 'pct' = any (k) then coalesce((select jsonb_agg(jsonb_build_object('d', x.day, 'p', x.pts, 'c', x.pct) order by x.day) from mh.board_days x where x.user_id = b.user_id and x.day > mh.today() - 30), '[]'::jsonb) end,
    'sum', (select jsonb_build_object('pts', coalesce(sum(x.pts), 0) + coalesce((select sum(z.pts) from mh.bonus z where z.user_id = b.user_id and z.day > mh.today() - 30), 0), 'tasks', case when 'count' = any (k) then coalesce(sum(x.tasks), 0) end, 'habits', case when 'count' = any (k) then coalesce(sum(x.habits), 0) end, 'days', case when 'count' = any (k) then count(*) end) from mh.board_days x where x.user_id = b.user_id and x.day > mh.today() - 30));
end $$;
create or replace function public.mh_board(p_span text default 'day', p_day date default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := mh.uid(); d date := least(greatest(coalesce(p_day, mh.today()), mh.today() - 1), mh.today() + 1); a date := d - case p_span when 'week' then 6 when 'month' then 29 else 0 end; begin
  return (with s as (select b.user_id, b.id, b.name, b.hidden, mh.allowed(b.show) k, b.card -> 'who' who, (b.card ->> 'lv')::int lv, coalesce(sum(x.pts), 0)::int + coalesce((select sum(z.pts) from mh.bonus z where z.user_id = b.user_id and z.day between a and d), 0)::int pts, round(avg(x.pct))::int pct, coalesce(sum(x.tasks), 0)::int tasks, coalesce(sum(x.habits), 0)::int habits, count(x.day)::int days
      from mh.board b left join mh.board_days x on x.user_id = b.user_id and x.day between a and d join mh.accounts c on c.user_id = b.user_id where c.last_seen > now() - interval '45 days' group by b.user_id, b.id, b.name, b.hidden, b.show, b.card),
    r as (select s.*, rank() over (order by pts desc) n from s where not hidden)
    select jsonb_build_object('n', (select count(*) from r), 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'n', q.n, 'name', q.name, 'pts', q.pts, 'lv', q.lv, 'who', q.who, 'pct', case when q.user_id = u or 'pct' = any (q.k) then q.pct end, 'tasks', case when q.user_id = u or 'count' = any (q.k) then q.tasks end, 'habits', case when q.user_id = u or 'count' = any (q.k) then q.habits end, 'days', q.days, 'road', 'road' = any (q.k), 'me', q.user_id = u) order by q.n, q.name) from (select * from r order by n, name limit 100) q), '[]'::jsonb),
      'me', (select jsonb_build_object('name', b.name, 'hidden', b.hidden, 'show', b.show, 'n', (select r.n from r where r.user_id = u)) from mh.board b where b.user_id = u)));
end $$;
-- أخذ محطات من صفحة سمح صاحبها بمساره، أو من عضو في الأهل شارك قسمه. يُسجَّل اسم ما أُخذ ويُخبَر صاحبه
create or replace function public.mh_took(p_kind text, p_id uuid, p_what text[]) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.writer(); o uuid; n text; w text[]; begin
  w := (select coalesce(array_agg(left(btrim(x), 160)), '{}') from (select x from unnest(p_what) x where btrim(coalesce(x, '')) <> '' limit 40) z); if cardinality(w) = 0 then return false; end if;
  if p_kind = 'board' then select b.user_id into o from mh.board b where b.id = p_id and not b.hidden and mh.allowed(b.show) && array['road', 'habits', 'tasks']; select name into n from mh.board where user_id = u;
  else select m.user_id, me.nick into o, n from mh.members m join mh.members me on me.circle = m.circle and me.user_id = u where m.id = p_id and mh.allowed(m.share) && array['road', 'tasks']; end if;
  if o is null or o = u then return false; end if; if (select count(*) from mh.takes where by_user = u and at > now() - interval '1 day') >= 120 then raise exception 'too_many' using errcode = '54000'; end if;
  insert into mh.takes (owner, by_user, name, what) select o, u, coalesce(n, 'سائر'), x from unnest(w) x;
  perform mh.tell(o, 'tk:' || u || ':' || mh.today(), coalesce(n, 'سائر') || ' سار على خطاك', case when cardinality(w) = 1 then 'أخذ منك: ' || w[1] else 'أخذ ' || cardinality(w) || ' محطات من مسارك' end); return true;
end $$;

-- ---------- الأدمن ----------
create or replace function mh.state_of(a mh.accounts) returns text language sql stable set search_path = '' as $$
  select case when a.plan = 'stopped' then 'stopped' when a.plan = 'paid' and (a.paid_until is null or a.paid_until > now()) then 'paid' when a.plan = 'trial' and a.trial_until > now() then 'trial' else 'expired' end $$;
create or replace function public.mh_admin_live() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform mh.require_admin(); return jsonb_build_object('online', (select count(*) from mh.accounts where last_seen > now() - interval '2 minutes'), 'today', (select count(*) from mh.days where day = mh.today()), 'users', (select count(*) from mh.accounts), 'unseen', (select count(*) from mh.feedback where status = 'new'),
  'who', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'platform', x.platform) order by x.last_seen desc) from (select name, platform, last_seen from mh.accounts where last_seen > now() - interval '2 minutes' order by last_seen desc limit 12) x), '[]'::jsonb)); end $$;

create or replace function public.mh_admin_report(p_a date, p_b date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b date := least(p_b, mh.today()); a date := greatest(p_a, b - 400); n int := b - a + 1; begin
  perform mh.require_admin(); if a > b then raise exception 'bad_range' using errcode = '22023'; end if;
  return (with ac as (select x.*, mh.state_of(x) st, (x.created_at at time zone 'Asia/Baghdad')::date jd from mh.accounts x), dy as (select * from mh.days where day between a and b), pv as (select * from mh.days where day between a - n and a - 1)
    select jsonb_build_object('a', a, 'b', b, 'users', (select count(*) from ac), 'states', (select coalesce(jsonb_object_agg(st, c), '{}') from (select st, count(*) c from ac group by 1) z), 'by', (select coalesce(jsonb_object_agg(k, c), '{}') from (select coalesce(nullif(paid_by, ''), 'admin') k, count(*) c from ac where st = 'paid' group by 1) z),
      'new', (select count(*) from ac where jd between a and b), 'new0', (select count(*) from ac where jd between a - n and a - 1), 'active', (select count(distinct user_id) from dy), 'active0', (select count(distinct user_id) from pv), 'sec', (select coalesce(sum(sec), 0) from dy), 'sec0', (select coalesce(sum(sec), 0) from pv), 'opens', (select coalesce(sum(opens), 0) from dy),
      'acts', (select count(*) from mh.grants where (at at time zone 'Asia/Baghdad')::date between a and b), 'hows', (select coalesce(jsonb_object_agg(how, c), '{}') from (select how, count(*) c from mh.grants where (at at time zone 'Asia/Baghdad')::date between a and b group by 1) z),
      'installed', (select count(*) from ac where installed_at is not null), 'push', (select count(distinct user_id) from mh.push), 'platforms', (select coalesce(jsonb_object_agg(p, c), '{}') from (select coalesce(nullif(platform, ''), '؟') p, count(*) c from ac group by 1) z),
      'kinds', (select coalesce(jsonb_object_agg(kind, c), '{}') from (select kind, count(*) c from mh.items where not gone group by 1) z), 'kept', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where last_seen > created_at + interval '7 days') / count(*)) end from ac where created_at < now() - interval '7 days'),
      'notes', (select coalesce(jsonb_object_agg(kind, c), '{}') from (select kind, count(*) c from mh.feedback where (created_at at time zone 'Asia/Baghdad')::date between a and b group by 1) z), 'stars', (select round(avg(stars), 1) from mh.feedback where kind = 'praise' and (created_at at time zone 'Asia/Baghdad')::date between a and b),
      'days', (select jsonb_agg(jsonb_build_object('d', g.d, 'act', coalesce(q.c, 0), 'sec', coalesce(q.s, 0), 'new', (select count(*) from ac where jd = g.d)) order by g.d) from (select a + i d from generate_series(0, n - 1) i) g left join (select day, count(*) c, sum(sec) s from dy group by 1) q on q.day = g.d),
      'top', (select coalesce(jsonb_agg(jsonb_build_object('id', z.user_id, 'name', z.name, 'sec', z.s, 'days', z.c) order by z.s desc), '[]') from (select d.user_id, ac.name, sum(d.sec) s, count(*) c from dy d join ac on ac.user_id = d.user_id group by 1, 2 order by 3 desc limit 8) z)));
end $$;

create or replace function public.mh_admin_people(p jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare q text := lower(btrim(left(coalesce(p ->> 'q', ''), 80))); f text := coalesce(p ->> 'f', 'all'); o int := greatest(coalesce((p ->> 'o')::int, 0), 0); begin
  perform mh.require_admin();
  return (with z as (select a.*, u.email, mh.state_of(a) st from mh.accounts a join auth.users u on u.id = a.user_id where q = '' or strpos(lower(coalesce(u.email, '')), q) > 0 or strpos(lower(a.name), q) > 0),
    w as (select * from z where f = 'all' or f = st or (f = 'online' and last_seen > now() - interval '2 minutes') or (f = 'idle' and last_seen < now() - interval '7 days') or (f = 'ending' and ((st = 'trial' and trial_until < now() + interval '12 hours') or (st = 'paid' and paid_until < now() + interval '7 days'))) or (f = 'free' and st = 'paid' and paid_by in ('gift', 'admin', '')) or (f = 'code' and st = 'paid' and paid_by = 'code') or (f = 'sarh' and st = 'paid' and paid_by = 'sarh') or (f = 'installed' and installed_at is not null) or (f = 'phone' and platform in ('iPhone', 'Android')) or (f = 'desk' and platform in ('Mac', 'Windows', 'Linux')) or (f = 'pad' and platform = 'iPad'))
    select jsonb_build_object('n', (select count(*) from w), 'rows', coalesce((select jsonb_agg(jsonb_build_object('id', r.user_id, 'name', r.name, 'email', r.email, 'joined', r.created_at, 'seen', r.last_seen, 'online', r.last_seen > now() - interval '2 minutes', 'platform', r.platform, 'installed', r.installed_at is not null, 'plan', r.st, 'by', r.paid_by, 'sec', r.sec, 'until', case r.plan when 'trial' then r.trial_until else r.paid_until end) order by r.last_seen desc)
      from (select * from w order by last_seen desc limit least(coalesce((p ->> 'l')::int, 40), 500) offset o) r), '[]'::jsonb)));
end $$;
create or replace function public.mh_admin_user(p_user uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform mh.require_admin(); return (select jsonb_build_object('id', a.user_id, 'name', a.name, 'email', u.email, 'joined', a.created_at, 'seen', a.last_seen, 'platform', a.platform, 'installed', a.installed_at, 'ver', a.ver, 'plan', mh.state_of(a), 'by', a.paid_by, 'until', case a.plan when 'trial' then a.trial_until else a.paid_until end, 'sec', a.sec, 'bonus', a.bonus, 'sarh', a.sarh_user is not null,
    'google', coalesce(u.raw_app_meta_data -> 'providers' ? 'google', false), 'push', exists (select 1 from mh.push where user_id = a.user_id), 'board', (select name from mh.board where user_id = a.user_id), 'circles', (select count(*) from mh.members where user_id = a.user_id),
    'days', (select count(*) from mh.days where user_id = a.user_id), 'opens', (select coalesce(sum(opens), 0) from mh.days where user_id = a.user_id), 'month', (select jsonb_agg(jsonb_build_object('d', g.d, 's', coalesce(x.sec, 0), 'on', x.day is not null) order by g.d) from (select mh.today() - i d from generate_series(0, 29) i) g left join mh.days x on x.user_id = a.user_id and x.day = g.d),
    'kinds', (select coalesce(jsonb_object_agg(kind, c), '{}') from (select kind, count(*) c from mh.items where user_id = a.user_id and not gone group by 1) z), 'done', (select count(*) from mh.items where user_id = a.user_id and kind = 'task' and not gone and data ? 'done'),
    'grants', (select coalesce(jsonb_agg(jsonb_build_object('how', g.how, 'days', g.days, 'note', g.note, 'at', g.at) order by g.at desc), '[]') from mh.grants g where g.user_id = a.user_id), 'notes', (select count(*) from mh.feedback where user_id = a.user_id)) from mh.accounts a join auth.users u on u.id = a.user_id where a.user_id = p_user); end $$;

create or replace function mh.make_code(p_label text, p_days int, p_uses int, p_for uuid) returns text language plpgsql security definer set search_path = '' as $$
declare c text := mh.new_code(16); s text; begin s := substr(c, 1, 4) || '-' || substr(c, 5, 4) || '-' || substr(c, 9, 4) || '-' || substr(c, 13, 4);
  insert into mh.codes (hash, hint, label, days, max_uses, plain, for_user) values (sha256(convert_to(c, 'UTF8')), right(c, 4), left(coalesce(btrim(p_label), ''), 80), p_days, coalesce(p_uses, 1), s, p_for); return s; end $$;
create or replace function public.mh_admin_code(p_label text, p_days int, p_uses int) returns text language plpgsql security definer set search_path = '' as $$
begin perform mh.require_admin(); return mh.make_code(p_label, p_days, p_uses, null); end $$;
-- تفعيل مباشر أو كود موجّه، لواحد أو لمحددين أو لكل شريحة. والبريد الذي لم يسجل ينتظر صاحبه
create or replace function public.mh_admin_give(p_users uuid[], p_emails text[], p_days int, p_note text, p_mode text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r uuid; e text; n int := 0; w int := 0; ids uuid[]; begin
  perform mh.require_admin(); if p_mode not in ('now', 'code') or p_days not between 1 and 3650 then raise exception 'bad_mode' using errcode = '22023'; end if;
  if coalesce(cardinality(p_users), 0) > 2000 or coalesce(cardinality(p_emails), 0) > 200 then raise exception 'too_many' using errcode = '54000'; end if;
  ids := coalesce(p_users, '{}');
  foreach e in array coalesce(p_emails, '{}') loop e := lower(btrim(e)); continue when e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 120; select a.user_id into r from auth.users u join mh.accounts a on a.user_id = u.id where lower(u.email) = e;
    if found then ids := ids || r; else insert into mh.waiting (email, days, note) values (e, p_days, left(coalesce(p_note, ''), 120)) on conflict (email) do update set days = excluded.days, note = excluded.note, at = now(); w := w + 1; end if; end loop;
  for r in select distinct a.user_id from mh.accounts a where a.user_id = any (ids) loop
    if p_mode = 'now' then perform mh.activate(r, p_days, 'gift', p_note); perform mh.tell(r, 'gf:' || gen_random_uuid(), 'نَيْسَب مفعّل لك', 'فعّلت إدارة صَرح حسابك. افتحه وأكمل طريقك.');
    else perform mh.make_code(p_note, p_days, 1, r); perform mh.tell(r, 'gf:' || gen_random_uuid(), 'وصلك كود تفعيل', 'هدية من صَرح تنتظرك داخل نَيْسَب.'); end if; n := n + 1; end loop;
  return jsonb_build_object('done', n, 'waiting', w);
end $$;
create or replace function public.mh_admin_codes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform mh.require_admin(); return jsonb_build_object('codes', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'hint', c.hint, 'plain', c.plain, 'label', c.label, 'days', c.days, 'max', c.max_uses, 'uses', c.uses, 'at', c.created_at, 'off', c.disabled_at is not null, 'for', (select a.name from mh.accounts a where a.user_id = c.for_user), 'who', (select jsonb_agg(a.name) from mh.code_uses x join mh.accounts a on a.user_id = x.user_id where x.code_id = c.id)) order by c.id desc), '[]'::jsonb) from (select * from mh.codes order by id desc limit 300) c),
  'log', (select coalesce(jsonb_agg(jsonb_build_object('id', g.user_id, 'name', a.name, 'email', u.email, 'how', g.how, 'days', g.days, 'note', g.note, 'at', g.at) order by g.at desc), '[]'::jsonb) from (select * from mh.grants order by at desc limit 100) g join mh.accounts a on a.user_id = g.user_id join auth.users u on u.id = g.user_id),
  'waiting', (select coalesce(jsonb_agg(jsonb_build_object('email', w.email, 'days', w.days, 'note', w.note, 'at', w.at) order by w.at desc), '[]'::jsonb) from mh.waiting w)); end $$;
create or replace function public.mh_admin_notes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform mh.require_admin(); return (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'kind', f.kind, 'stars', f.stars, 'body', f.body, 'parts', f.parts, 'place', f.place, 'dev', f.dev, 'at', f.created_at, 'status', f.status, 'pts', f.pts, 'reply', f.reply, 'seen', f.status <> 'new', 'name', f.name, 'user', f.user_id) order by f.id desc), '[]'::jsonb)
  from (select x.*, a.name from mh.feedback x left join mh.accounts a on a.user_id = x.user_id order by x.id desc limit 300) f); end $$;
-- النقاط تُمنح مرة لكل رأي: تعديلها يضيف الفرق أو ينقصه
create or replace function public.mh_admin_note_set(p_id bigint, p_status text, p_pts int default null, p_reply text default null) returns void language plpgsql security definer set search_path = '' as $$
declare f mh.feedback; n int; begin
  perform mh.require_admin(); select * into f from mh.feedback where id = p_id for update; if not found then return; end if; n := least(greatest(coalesce(p_pts, f.pts), 0), 1000);
  update mh.feedback set status = p_status, pts = n, reply = left(coalesce(p_reply, reply), 400), seen_at = now() where id = p_id;
  if n <> f.pts then update mh.accounts set bonus = greatest(0, bonus + n - f.pts) where user_id = f.user_id; delete from mh.bonus where user_id = f.user_id and why = 'fb:' || p_id; if n > 0 then insert into mh.bonus (user_id, pts, day, why) values (f.user_id, n, mh.today(), 'fb:' || p_id); end if; end if;
  if n > f.pts then perform mh.tell(f.user_id, 'fb:' || p_id || ':' || n, 'شكراً لك، وصلتك ' || n || ' نقطة', 'رأيك أفاد نَيْسَب، ونقاطه في حسابك الآن.'); end if;
end $$;
create or replace function public.mh_admin_drop(p_kind text, p_id text) returns void language plpgsql security definer set search_path = '' as $$
begin perform mh.require_admin();
  if p_kind = 'note' then delete from mh.feedback where id = p_id::bigint; elsif p_kind = 'code' then delete from mh.codes where id = p_id::bigint; elsif p_kind = 'waiting' then delete from mh.waiting where email = p_id;
  elsif p_kind = 'user' then if mh.is_admin(p_id::uuid) then raise exception 'forbidden' using errcode = '42501'; end if; delete from auth.users where id = p_id::uuid and exists (select 1 from mh.accounts a where a.user_id = id); else raise exception 'bad_kind' using errcode = '22023'; end if; end $$;
create or replace function public.mh_admin_plan(p_user uuid, p_plan text) returns void language plpgsql security definer set search_path = '' as $$
begin perform mh.require_admin();
  if p_plan = 'trial' then update mh.accounts set plan = 'trial', paid_until = null, trial_until = now() + interval '48 hours' where user_id = p_user; elsif p_plan = 'paid' then perform mh.activate(p_user, null, 'admin', ''); elsif p_plan = 'stopped' then update mh.accounts set plan = 'stopped', paid_until = null where user_id = p_user; else raise exception 'bad_plan' using errcode = '22023'; end if; end $$;

insert into mh.board (user_id, name) select a.user_id, 'سائر ' || (100000 + row_number() over ()) from mh.accounts a where not exists (select 1 from mh.board b where b.user_id = a.user_id);
do $$ declare f record; begin for f in select p.oid::regprocedure s, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'mh' or (n.nspname = 'public' and p.proname like 'mh\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s); if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.s); end if; end loop; end $$;
commit;
