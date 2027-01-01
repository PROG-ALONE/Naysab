-- التفعيل من صَرح بلا ربط: قاعدة نَيْسَب تسأل صَرح عن هذا الحساب بنفسها. المتصفح لا يقرر شيئاً.
begin;
create or replace function mh.sarh_status(p_user uuid) returns text language plpgsql security definer set search_path = '' as $$
declare r record; begin
  perform set_config('http.curlopt_timeout_ms', '7000', true);
  select h.status, h.content into r from extensions.http(('POST', 'https://skdnerwznbdvmzxofngv.supabase.co/rest/v1/rpc/sarh_app_status', array[('apikey', 'sb_publishable_qmt-HtXJcK_zAcSf6FOBwA_0FzSbE3h')::extensions.http_header], 'application/json', jsonb_build_object('p_product', 'mihwer', 'p_subject', p_user)::text)::extensions.http_request) h;
  if r.status <> 200 then return 'unknown'; end if; return coalesce(r.content::jsonb ->> 'status', 'unknown');
exception when others then return 'unknown'; end $$;
create or replace function public.mh_sarh_sync() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := mh.uid(); st text; begin
  perform pg_advisory_xact_lock(hashtextextended(u::text, 8)); st := mh.sarh_status(u);
  if st = 'active' then update mh.accounts set plan = 'paid', paid_until = null, paid_by = 'sarh' where user_id = u and plan <> 'stopped' and not (plan = 'paid' and paid_until is null);
  elsif st = 'revoked' then update mh.accounts set plan = 'trial', paid_by = '' where user_id = u and plan = 'paid' and paid_by = 'sarh'; end if;
  return jsonb_build_object('status', st); end $$;
revoke all on function mh.sarh_status(uuid), public.mh_sarh_sync() from public, anon, authenticated;
grant execute on function public.mh_sarh_sync() to authenticated;
commit;
