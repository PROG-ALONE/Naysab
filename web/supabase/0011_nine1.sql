-- 9.1: هدية تفعيل برسالة تظهر للمستخدم، وتفعيل مدى الحياة من الإهداء، وإهداء جماعي.
-- لا يرى الأدمن نص مهمة ولا عادة ولا عبادة: أعداد فقط. ولا يصل إلى جهاز أحد ولا صوره.
begin;
alter table mh.accounts add column if not exists gift_msg text check (length(gift_msg) <= 400), add column if not exists gift_days int, add column if not exists gift_seen boolean not null default true;

drop function if exists mh.activate(uuid, integer, text, text);
drop function if exists public.mh_admin_give(uuid[], text[], int, text, text);
-- تفعيل مع رسالة هدية اختيارية تظهر للمستخدم مرة واحدة (للتفعيل الإداري والهدية فقط)
create or replace function mh.activate(u uuid, p_days integer, p_how text, p_note text, p_msg text default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  update mh.accounts set paid_until = case when p_days is null or (plan = 'paid' and paid_until is null) then null else greatest(now(), case when plan = 'paid' then paid_until else now() end) + make_interval(days => p_days) end, plan = 'paid' where user_id = u;
  update mh.accounts set paid_by = p_how where user_id = u;
  if p_msg is not null and p_how in ('admin', 'gift') then update mh.accounts set gift_msg = left(p_msg, 400), gift_days = p_days, gift_seen = false where user_id = u; end if;
  insert into mh.grants (user_id, how, days, note) values (u, p_how, p_days, left(coalesce(p_note, ''), 120));
end $$;

create or replace function public.mh_gift_seen() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); begin update mh.accounts set gift_seen = true where user_id = u and not gift_seen; end $$;

-- تفعيل مباشر أو كود موجّه، لواحد أو لمحددين أو لكل شريحة، مع رسالة هدية. والبريد الذي لم يسجل ينتظر صاحبه. مدة فارغة = مدى الحياة
create or replace function public.mh_admin_give(p_users uuid[], p_emails text[], p_days int, p_note text, p_mode text, p_msg text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r uuid; e text; n int := 0; w int := 0; ids uuid[]; begin
  perform mh.require_admin(); if p_mode not in ('now', 'code') or (p_days is not null and p_days not between 1 and 3650) then raise exception 'bad_mode' using errcode = '22023'; end if;
  if coalesce(cardinality(p_users), 0) > 2000 or coalesce(cardinality(p_emails), 0) > 200 then raise exception 'too_many' using errcode = '54000'; end if;
  ids := coalesce(p_users, '{}');
  foreach e in array coalesce(p_emails, '{}') loop e := lower(btrim(e)); continue when e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 120; select a.user_id into r from auth.users u join mh.accounts a on a.user_id = u.id where lower(u.email) = e;
    if found then ids := ids || r; else insert into mh.waiting (email, days, note) values (e, p_days, left(coalesce(p_msg, p_note, ''), 120)) on conflict (email) do update set days = excluded.days, note = excluded.note, at = now(); w := w + 1; end if; end loop;
  for r in select distinct a.user_id from mh.accounts a where a.user_id = any (ids) loop
    if p_mode = 'now' then perform mh.activate(r, p_days, 'gift', p_note, p_msg); perform mh.tell(r, 'gf:' || gen_random_uuid(), 'هدية من صَرح', 'فعّلت الإدارة حسابك في نَيْسَب. افتحه لترى رسالتها.');
    else perform mh.make_code(p_note, p_days, 1, r); perform mh.tell(r, 'gf:' || gen_random_uuid(), 'وصلك كود تفعيل', 'هدية من صَرح تنتظرك داخل نَيْسَب.'); end if; n := n + 1; end loop;
  return jsonb_build_object('done', n, 'waiting', w);
end $$;

-- mh_me مع الهدية غير المرئية بعد (منسوخة كما هي مع إضافة gift)
create or replace function public.mh_me(p_platform text default '', p_installed boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); a mh.accounts; w mh.waiting; m text; begin
  if mh.is_admin(u) then return jsonb_build_object('admin', true, 'name', 'صَرح', 'plan', 'paid', 'write', true, 'until', null, 'vapid', (select c.pub from mh.push_conf c)); end if;
  insert into mh.accounts as x (user_id, name, platform, installed_at)
  select u, left(coalesce(nullif(z.raw_user_meta_data ->> 'full_name', ''), split_part(z.email, '@', 1), ''), 60), left(coalesce(p_platform, ''), 20), case when p_installed then now() end from auth.users z where z.id = u
  on conflict (user_id) do update set last_seen = now(), platform = excluded.platform, installed_at = coalesce(x.installed_at, excluded.installed_at);
  select lower(email) into m from auth.users where id = u and email_confirmed_at is not null;
  delete from mh.waiting where email = m returning * into w; if found then perform mh.activate(u, w.days, 'gift', w.note, w.note); end if;
  insert into mh.days as d (day, user_id, opens, platform) values (mh.today(), u, 1, left(coalesce(p_platform, ''), 20)) on conflict (day, user_id) do update set opens = d.opens + 1, platform = excluded.platform;
  perform mh.seat(u); select * into a from mh.accounts where user_id = u;
  return jsonb_build_object('admin', false, 'name', a.name, 'plan', a.plan, 'write', mh.can_write(u), 'now', now(), 'until', case a.plan when 'trial' then a.trial_until when 'paid' then a.paid_until end, 'sarh', a.sarh_user is not null, 'by', a.paid_by,
    'vapid', (select c.pub from mh.push_conf c), 'board', (select b.name from mh.board b where b.user_id = u), 'bonus', a.bonus,
    'gift', case when not a.gift_seen and a.gift_msg is not null then jsonb_build_object('msg', a.gift_msg, 'days', a.gift_days) end,
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('pts', b.pts, 'why', b.why)) from mh.bonus b where b.user_id = u and not b.seen), '[]'::jsonb),
    'takes', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'what', t.what, 'at', t.at) order by t.at desc) from (select * from mh.takes where owner = u and not seen order by at desc limit 20) t), '[]'::jsonb),
    'codes', coalesce((select jsonb_agg(jsonb_build_object('c', c.plain, 'days', c.days)) from mh.codes c where c.for_user = u and c.plain is not null and c.disabled_at is null and c.uses < c.max_uses), '[]'::jsonb));
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid = p.pronamespace where (n.nspname = 'mh' and p.proname = 'activate') or (n.nspname = 'public' and p.proname in ('mh_me', 'mh_gift_seen', 'mh_admin_give')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.s); end loop;
  for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('mh_me', 'mh_gift_seen', 'mh_admin_give') loop
    execute format('grant execute on function %s to authenticated', f.s); end loop; end $$;
commit;
