-- نَيْسَب 8: إرسال لا يضيع. كل إرسال يُتابع جوابه، وما فشل يُعاد مرتين ما دام وقته صالحاً، والمستحق يخرج قبل دقيقته لا بعدها.
alter table mh.reminders add column if not exists tries integer not null default 0;
create table mh.outbox (req bigint primary key, user_id uuid not null references auth.users on delete cascade, key text not null, endpoint text not null, at timestamptz not null default now());
alter table mh.outbox enable row level security; revoke all on mh.outbox from public, anon, authenticated;
create or replace function mh.push_due() returns integer language plpgsql security definer set search_path = '' as $$
declare c mh.push_conf; r record; n int := 0; q bigint; begin
  select * into c from mh.push_conf; if c.priv is null then return 0; end if;
  for r in
    with due as (update mh.reminders set sent_at = now(), tries = tries + 1 where (user_id, key) in (select user_id, key from mh.reminders where sent_at is null and at <= now() + interval '25 seconds' order by at limit 300 for update skip locked) returning *)
    select d.user_id, d.key, p.endpoint, jsonb_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth) sub, jsonb_build_object('title', d.title, 'body', d.body, 'url', d.url, 'tag', d.key) msg
    from due d join mh.push p using (user_id) where d.at > now() - interval '30 minutes' and (d.tries <= 1 or not exists (select 1 from mh.outbox s where s.user_id = d.user_id and s.key = d.key and s.endpoint = p.endpoint))
  loop
    q := net.http_post(url := c.url || '/api/push', body := jsonb_build_object('pub', c.pub, 'priv', c.priv, 'sub', r.sub, 'msg', r.msg), headers := '{"content-type":"application/json"}'::jsonb, timeout_milliseconds := 8000);
    insert into mh.outbox (req, user_id, key, endpoint) values (q, r.user_id, r.key, r.endpoint) on conflict do nothing; n := n + 1;
  end loop;
  return n;
end $$;
-- جهاز وصله الإشعار يبقى سجله فلا يتكرر عليه. والذي فشل يُرفع سجله ويعود تذكيره إلى القائمة
create or replace function mh.push_retry() returns integer language plpgsql security definer set search_path = '' as $$
declare n int; begin
  with bad as (delete from mh.outbox s using net._http_response h where h.id = s.req and (h.timed_out or h.status_code is null or h.status_code >= 500) returning s.user_id, s.key),
    up as (update mh.reminders r set sent_at = null from (select distinct user_id, key from bad) b where r.user_id = b.user_id and r.key = b.key and r.tries < 3 and r.at > now() - interval '20 minutes' returning 1)
  select count(*) into n from up; delete from mh.outbox where at < now() - interval '1 hour'; return n;
end $$;
revoke all on function mh.push_due(), mh.push_retry() from public, anon, authenticated;
select cron.schedule('mh-push', '* * * * *', 'select mh.push_retry(); select mh.push_due()');
