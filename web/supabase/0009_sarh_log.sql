-- التفعيل القادم من صَرح يُكتب في سجل التفعيل كغيره، فيراه الأدمن بمصدره ووقته
create or replace function public.mh_sarh_sync() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); st text; n int := 0; begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 8)); st := mh.sarh_status(u);
  if st = 'active' then update mh.accounts set plan = 'paid', paid_until = null, paid_by = 'sarh' where user_id = u and plan <> 'stopped' and not (plan = 'paid' and paid_until is null); get diagnostics n = row_count;
    if n > 0 then insert into mh.grants (user_id, how, days, note) values (u, 'sarh', null, 'تفعيل مباشر من صَرح'); end if;
  elsif st = 'revoked' then update mh.accounts set plan = 'trial', paid_by = '' where user_id = u and plan = 'paid' and paid_by = 'sarh'; end if;
  return jsonb_build_object('status', st); end $$;
revoke all on function public.mh_sarh_sync() from public, anon, authenticated; grant execute on function public.mh_sarh_sync() to authenticated;
