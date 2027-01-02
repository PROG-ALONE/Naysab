\set ON_ERROR_STOP on
\set QUIET on
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000000a','a@x.io',now()),('00000000-0000-0000-0000-00000000000b','b@x.io',now()),('00000000-0000-0000-0000-0000000000ad','boss@x.io',now()),('00000000-0000-0000-0000-0000000000ae','Boss@x.io',null);
insert into mh.admins values ('boss@x.io');
create schema tt; create function tt.t(ok boolean, name text) returns text language plpgsql as $$ begin if ok is not true then raise exception 'FAIL %', name; end if; return 'ok ' || name; end $$;
create function tt.bad(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
grant usage on schema tt to authenticated, anon;
\t on
set role anon;
select tt.t(tt.bad('select mh_me()'), 'anon cannot call');
set role authenticated;
select tt.t(tt.bad('select mh_me()'), 'no session');
select tt.t(tt.bad('select * from mh.items'), 'tables closed');
select tt.t(tt.bad('select mh.is_admin(null)'), 'internal functions closed');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select tt.t(mh_me('iPhone', true) @> '{"admin":false,"plan":"trial","write":true}', 'new account gets a trial');
select tt.t(jsonb_array_length(mh_sync(0,'[{"id":"t1","kind":"task","data":{"t":"x"},"mtime":100},{"id":"t2","kind":"task","data":{},"mtime":100}]')->'items')=2, 'push then pull');
select tt.t(mh_sync(0,'[{"id":"t1","kind":"task","data":{"t":"old"},"mtime":50}]')->'items' @> '[{"id":"t1","data":{"t":"x"}}]', 'older write loses');
select tt.t(mh_sync(0,'[{"id":"t1","kind":"task","gone":true,"data":{"t":"z"},"mtime":200}]')->'items' @> '[{"id":"t1","gone":true,"data":{}}]', 'delete keeps no content');
select tt.t(tt.bad($q$select mh_sync(0,'[{"id":"zz1","kind":"evil","mtime":1}]')$q$), 'unknown kind refused');
select tt.t(tt.bad('select mh_admin_overview()') and tt.bad('select mh_admin_accounts()') and tt.bad($q$select mh_admin_code('',null,1)$q$) and tt.bad($q$select mh_admin_plan('00000000-0000-0000-0000-00000000000a','paid')$q$) and tt.bad('select mh_admin_notes()') and tt.bad('select mh_admin_codes()'), 'user cannot use admin');
select mh_feedback('idea', 5, 'hello');
select tt.t(tt.bad($q$select mh_push('https://evil.com/x','a','b')$q$), 'foreign push endpoint refused');
select mh_push('https://web.push.apple.com/x','a','b');
select mh_reminders(jsonb_build_array(jsonb_build_object('key','k1','at',now()-interval '1 minute','title','T','url','/#buy'),jsonb_build_object('key','k2','at',now()+interval '90 days','title','T'),jsonb_build_object('key','k3','at',now()+interval '1 day','title','T','url','https://evil')));
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select mh_me();
select tt.t(mh_sync(0)->'items' = '[]', 'users isolated');
select mh_sync(0,'[{"id":"t2","kind":"task","data":{"b":1},"mtime":999}]');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select tt.t(mh_sync(0)->'items' @> '[{"id":"t2","data":{}}]' and not mh_sync(0)->'items' @> '[{"id":"t2","data":{"b":1}}]', 'same id does not cross users');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ae';
select tt.t(tt.bad('select mh_admin_overview()'), 'unconfirmed admin email refused');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
select tt.t(mh_me() @> '{"admin":true,"write":true}', 'admin account also uses the app');
select tt.t((mh_admin_overview()->>'users')::int = 2 and mh_admin_overview()->'kinds' @> '{"task":2}', 'overview excludes admin');
select mh_admin_code('هدية', 30, 1) as c1 \gset
select mh_admin_code('دائم', null, 1) as c2 \gset
select tt.t(mh_admin_codes()->'codes' @> jsonb_build_array(jsonb_build_object('plain', :'c1')), 'admin sees an unused code');
select tt.t(mh_admin_accounts('a@')->'n' = '1', 'search');
select tt.t(jsonb_array_length(mh_admin_notes()) = 1, 'notes');
reset role; update mh.accounts set trial_until = now() - interval '1 hour' where user_id = '00000000-0000-0000-0000-00000000000a';
select tt.t((select count(*) from mh.reminders) = 1, 'reminders filtered');
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select tt.t(mh_sync(0,'[{"id":"t9","kind":"task","data":{},"mtime":1}]') @> '{"write":false}' and not mh_sync(0)->'items' @> '[{"id":"t9"}]', 'ended trial reads but does not write');
select tt.t(mh_redeem('WRONG') @> '{"why":"bad"}', 'wrong code');
select tt.t(mh_redeem(lower(replace(:'c1','-',' '))) @> '{"ok":true}', 'code accepted in any case');
select tt.t(mh_redeem(:'c1') @> '{"why":"used"}', 'code once'); reset role; select tt.t((select plain is null from mh.codes where hint = right(:'c1', 4)) and (select count(*) = 1 from mh.grants where how = 'code'), 'used code is wiped and logged'); set role authenticated;
select tt.t(mh_redeem(:'c2') @> '{"ok":true}' and mh_me()->'until' = 'null' and mh_me()->'write' = 'true', 'lifetime code');
do $$ begin for i in 1..8 loop perform mh_redeem('X'); end loop; end $$;
select tt.t(mh_redeem('X') @> '{"why":"wait"}', 'guessing limited');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
select mh_admin_plan('00000000-0000-0000-0000-00000000000b', 'stopped');
select tt.t(tt.bad('select mh_delete_me()'), 'admin cannot self-delete');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select tt.t(mh_me() @> '{"plan":"stopped","write":false}' and mh_redeem(:'c1') @> '{"why":"stopped"}', 'stopped account');
select mh_delete_me();
reset role;
select tt.t(not exists(select 1 from mh.items where user_id = '00000000-0000-0000-0000-00000000000b'), 'delete removes everything');
-- ---------- العادات المشتركة ----------
reset role;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000c1','h@x.io',now()),('00000000-0000-0000-0000-0000000000c2','w@x.io',now()),('00000000-0000-0000-0000-0000000000c3','z@x.io',now());
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select mh_me();
select mh_circle_new('بيتنا', 'couple', 'أبو سارة')->>'id' as c \gset
select mh_circle_invite(:'c') as inv \gset
select tt.t(length(:'inv') = 9, 'invite code');
select mh_sync(0, jsonb_build_array(jsonb_build_object('id','hw1','kind','habit','mtime',1,'data',jsonb_build_object('t','ورد','goal',1,'sh',:'c')), jsonb_build_object('id','l:hw1:'||current_date,'kind','log','mtime',1,'data',jsonb_build_object('h','hw1','d',current_date,'v',1,'memo','سر','mood','🙂')), jsonb_build_object('id','priv','kind','habit','mtime',1,'data',jsonb_build_object('t','خاصة')), jsonb_build_object('id','l:priv:'||current_date,'kind','log','mtime',1,'data',jsonb_build_object('h','priv','d',current_date,'v',9))));
select mh_circle_share(:'c', 'hw1', '{"t":"ورد","goal":1}');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c3'; select mh_me();
select tt.t(tt.bad(format('select mh_circle_share(%L,%L,%L)', :'c', 'x1', '{}')) and tt.bad(format('select mh_circle_invite(%L)', :'c')) and mh_circles() = '[]', 'outsider sees and does nothing');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select mh_me();
select tt.t(mh_circle_join('ZZZZ-ZZZZ', 'x') @> '{"why":"bad"}', 'wrong invite');
select tt.t(mh_circle_join(lower(:'inv'), 'أم سارة') @> '{"ok":true}', 'join by invite');
select tt.t(mh_circle_join(:'inv', 'x') @> '{"ok":false}', 'invite works once');
select tt.t(mh_circles()->0->'members'->0->'habits'->'hw1'->>current_date::text = '1', 'partner progress visible');
select tt.t(mh_circles()::text not like '%سر%' and mh_circles()::text not like '%خاصة%' and mh_circles()::text not like '%priv%' and mh_circles()::text not like '%x.io%' and mh_circles()::text not like '%0000000000c1%', 'memo, private habits, email and user id hidden');
select tt.t(mh_circles()->0->'members'->1->'habits' = '{}', 'partner who did not add the habit shows nothing');
select mh_circle_share(:'c', 'hw1', '{"t":"تخريب"}');
select tt.t(mh_circles()->0->'shared'->0->'d'->>'t' = 'ورد', 'only the owner edits a shared habit');
select mh_circle_share(:'c', 'hw1', '{}', false);
select tt.t(jsonb_array_length(mh_circles()->0->'shared') = 1, 'only the owner stops sharing');
select mh_cheer(:'c', (mh_circles()->0->'members'->0->>'id')::uuid, '❤️'); select mh_cheer(:'c', (mh_circles()->0->'members'->0->>'id')::uuid, '🔥');
select tt.t(tt.bad(format('select mh_cheer(%L,%L,%L)', :'c', (mh_circles()->0->'members'->1->>'id'), '❤️')) and tt.bad(format('select mh_cheer(%L,%L,%L)', :'c', (mh_circles()->0->'members'->0->>'id'), '<b>')), 'no self cheer, no free text');
select mh_circle_invite(:'c') as inv2 \gset
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c3';
select tt.t(mh_circle_join(:'inv2', 'z') @> '{"why":"full"}', 'couple is two');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t(mh_circles()->0->'got' = '[{"nick":"أم سارة","e":"🔥"}]', 'cheer received'); select mh_reminders('[]');
reset role; select tt.t((select count(*) from mh.reminders where user_id = '00000000-0000-0000-0000-0000000000c1') = 1, 'one cheer notice a day, kept by a new schedule'); set role authenticated;
select mh_sync(0, jsonb_build_array(jsonb_build_object('id','hw1','kind','habit','mtime',9,'data',jsonb_build_object('t','ورد','goal',1))));
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
select tt.t(mh_circles()->0->'members'->0->'habits' = '{}', 'taking a habit back hides its log at once');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select mh_circle_leave(:'c');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select tt.t(jsonb_array_length(mh_circles()->0->'members') = 1, 'leaving'); select mh_circle_leave(:'c'); reset role; select tt.t(not exists (select 1 from mh.circles), 'empty circle removed');
-- ---------- صَرح ----------
create function tt.jwt(s text, k text) returns text language sql as $$ select 'h.' || rtrim(translate(replace(encode(convert_to(json_build_object('sub', s, 'n', 'ﷺ')::text, 'UTF8'), 'base64'), E'\n', ''), '+/', '-_'), '=') || '.' || k $$; grant execute on function tt.jwt to authenticated;
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t(mh_sarh_link('x') @> '{"why":"session"}' and mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'fake')) @> '{"why":"session"}', 'forged sarh session refused');
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'down')) @> '{"why":"net"}', 'sarh down');
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'none')) @> '{"ok":true,"licence":"trial_not_started"}' and mh_me()->>'plan' = 'trial', 'linked without a licence stays trial');
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'good')) @> '{"ok":true}' and mh_me() @> '{"plan":"paid","write":true,"until":null}', 'sarh licence activates');
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000002', 'good')) @> '{"why":"other"}', 'account keeps its sarh account');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'good')) @> '{"why":"taken"}', 'one licence, one account');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'gone')) @> '{"ok":true}' and mh_me()->>'plan' = 'trial', 'refund at sarh ends it');
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'ice')) @> '{"ok":true,"licence":"frozen"}' and mh_me()->>'plan' = 'trial', 'frozen product never activates');
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'good'))->>'licence' = 'lifetime' and mh_me()->>'plan' = 'paid', 'thaw activates again');
select tt.t(mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'ice'))->>'licence' = 'frozen' and mh_me()->>'plan' = 'trial', 'freeze suspends sarh activation');
select mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'good'));
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad'; select mh_admin_plan('00000000-0000-0000-0000-0000000000c1', 'trial'); select mh_admin_plan('00000000-0000-0000-0000-0000000000c1', 'paid');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select mh_sarh_link(tt.jwt('11111111-0000-0000-0000-000000000001', 'gone'));
select tt.t(mh_me() @> '{"plan":"paid","sarh":true}', 'a refund at sarh does not touch what the admin gave');
-- الصدارة
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t(mh_board()->'me'->>'name' like 'سائر %' and mh_board()->'me'->'show' = '{}', 'board starts with an alias and points only');
select mh_board_join('', false); select tt.t((mh_board()->'rows'->0->>'name') like 'سائر %' and (mh_board()->'rows')::text not like '%@%', 'everyone is listed under an alias, never an email');
select tt.t(mh_board_join('<b>x')->>'why' = 'name' and mh_board_join('a@b.c')->>'why' = 'name' and mh_board_join('07701234567')->>'why' = 'name' and mh_board_join('x')->>'why' = 'name', 'no markup, email or phone as a name');
select tt.t(mh_board_join('  علي   حسن ')->>'name' = 'علي حسن', 'joins with a clean name');
select mh_sync(0, jsonb_build_array(jsonb_build_object('id','bt1','kind','task','mtime',5,'data',jsonb_build_object('t','سر','d',(now() at time zone 'Asia/Baghdad')::date,'done',1)), jsonb_build_object('id','l:bh:'||(now() at time zone 'Asia/Baghdad')::date,'kind','log','mtime',5,'data',jsonb_build_object('h','bh','v',2))));
select mh_board_push(jsonb_build_array(jsonb_build_object('d',(now() at time zone 'Asia/Baghdad')::date,'p',9999,'c',400), jsonb_build_object('d','2020-01-01','p',50,'c',50)));
select tt.t(mh_board()->'rows'->0 @> '{"n":1,"name":"علي حسن","pct":100,"tasks":1,"habits":3,"pts":195,"me":true}', 'server counts the work and caps the points');
select tt.t(mh_board()::text not like '%سر%' and mh_board()::text not like '%@%' and mh_board()::text not like '%0000-0000%', 'board shows no titles, emails or ids');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
select tt.t(mh_board_join('علي حسن')->>'why' = 'taken', 'names are unique');
select tt.t(mh_board()->'rows'->0 @> '{"me":false,"pct":null,"tasks":null,"pts":195}' and tt.bad('select mh_admin_board()') and tt.bad('select mh_admin_stars()'), 'others see the row, not the admin list');
-- صفحة الشخص: لا يخرج إلا ما سمح به
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select mh_board_card('{"habits":true,"goals":false,"email":true}', '{"habits":[{"t":"قراءة"}],"goals":[{"t":"خاص"}],"email":"a@b.c","city":"x","lv":3}');
select (mh_board()->'rows'->0->>'id') as pid \gset
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
select tt.t(mh_board_profile(:'pid')->'card' = '{"habits":[{"t":"قراءة"}],"lv":3}' and mh_board_profile(:'pid')::text not like '%خاص%' and mh_board_profile(:'pid')::text not like '%@%' and mh_board_profile(:'pid')->>'me' = 'false', 'profile shows only what its owner allowed');
select tt.t(mh_board_profile(gen_random_uuid()) is null and mh_board_profile(:'pid')::text not like '%0000-0000%', 'no unknown profile and no account id');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select mh_board_card('{}', '{"habits":[1]}');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select tt.t(mh_board_profile(:'pid')->'card' = '{}', 'withdrawing a section hides it at once');
-- الأهل: قسم مشترك وإرسال
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select mh_circle_new('بيتنا', 'family', 'أبو علي')->>'id' as fc \gset
select mh_circle_invite(:'fc') as fcode \gset
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select tt.t((mh_circle_join(:'fcode', 'أم علي')->>'ok')::boolean, 'family invite works');
select mh_circle_snap(:'fc', '{"tasks":true,"road":false,"notes":true}', '{"tasks":[{"t":"موعد"}],"road":[{"t":"سر"}],"notes":"سر"}');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t(mh_circle_views()::text like '%موعد%' and mh_circle_views()::text not like '%سر%', 'member sees only the shared section');
select (select m->>'id' from jsonb_array_elements(mh_circles()->0->'members') m where not (m->>'me')::boolean) as mid \gset
select mh_circle_send(:'fc', :'mid', 'buy', ' خبز ', null, null); select tt.t(jsonb_array_length(mh_circle_views()->'inbox') = 0, 'sender does not receive it');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select tt.t(mh_circle_views()->'inbox'->0 @> '{"kind":"buy","t":"خبز","nick":"أبو علي"}', 'member receives what was sent');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select mh_circle_take((mh_circle_views()->'inbox'->0->>'id')::uuid);
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad'; select tt.t(mh_circle_views()->'members' = '[]' and tt.bad(format('select mh_circle_send(%L, %L, ''task'', ''x'')', :'fc', :'mid')) and tt.bad(format('select mh_circle_snap(%L, ''{}'', ''{}'')', :'fc')), 'outsider sees and sends nothing');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select mh_circle_take((mh_circle_views()->'inbox'->0->>'id')::uuid); select tt.t(mh_circle_views()->'inbox' = '[]', 'taken once'); select mh_circle_leave(:'fc');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select tt.t(mh_circle_views()::text not like '%موعد%', 'leaving hides the shared section'); select mh_circle_leave(:'fc');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad'; select mh_admin_board_hide((mh_admin_board()->0->>'id')::uuid, true);
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select tt.t(mh_board()::text not like '%علي حسن%', 'admin can hide a name');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select tt.t((mh_board()->'me'->>'hidden')::boolean, 'owner knows it is hidden'); select mh_board_join('', false);
select tt.t(mh_board()->'me'->>'name' like 'سائر %' and not (mh_board()->'me'->>'hidden')::boolean, 'leaving returns to an alias');
-- ---------- 0007: الأخذ والآراء والهدايا والنبضة ----------
select mh_board_card('{"road":true}', '{"road":[{"t":"قراءة","m":600}],"tasks":["سر"]}');
select (select x->>'id' from jsonb_array_elements(mh_board()->'rows') x where (x->>'me')::boolean) as oid \gset
select mh_note('{"kind":"bug","stars":4,"parts":{"what":"الزر لا يعمل","want":"يفتح"},"place":{"tab":"tasks","name":"إنجاز","x":10,"evil":"z"},"dev":"iPhone"}');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
select tt.t(mh_took('board', :'oid', array['قراءة', ' ']) and not mh_took('board', gen_random_uuid(), array['x']) and not mh_took('board', :'oid', array['']), 'taking a stop is recorded');
select tt.t(tt.bad('select mh_admin_report(current_date, current_date)') and tt.bad('select mh_admin_live()') and tt.bad('select mh_admin_people(''{}'')') and tt.bad('select mh_admin_give(null, null, null, '''', ''now'')') and tt.bad('select mh_admin_note_set(1, ''ok'', 50)') and tt.bad('select mh_admin_drop(''code'', ''1'')') and tt.bad('select mh_admin_user(gen_random_uuid())') and tt.bad('select mh.activate(gen_random_uuid(), null, ''gift'', '''')'), 'user cannot use the new admin calls');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t(mh_me()->'takes'->0->>'what' = 'قراءة' and mh_me()->'takes'->0->>'name' like 'سائر %' and (mh_me()->'takes')::text not like '%@%', 'owner learns what was taken and by which board name');
select mh_seen(); select tt.t(mh_me()->'takes' = '[]', 'seen once'); select mh_beat(5000, 'iPhone', '8.0'); select mh_beat(5000, 'iPhone', '8.0');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
select (x->>'id')::bigint as nid from jsonb_array_elements(mh_admin_notes()) x where x->>'kind' = 'bug' limit 1 \gset
select tt.t((mh_admin_user('00000000-0000-0000-0000-0000000000c1')->>'sec')::int <= 20, 'minutes follow the server clock');
select tt.t(exists (select 1 from jsonb_array_elements(mh_admin_notes()) x where x->'place' = '{"tab":"tasks","name":"إنجاز","x":10}' and x->'parts'->>'want' = 'يفتح'), 'note keeps its place and parts, nothing else');
select mh_admin_note_set(:nid, 'ok', 50, 'شكراً'); select mh_admin_note_set(:nid, 'done', 50); select mh_admin_note_set(:nid, 'done', 30);
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t((mh_me()->>'bonus')::int = 30 and jsonb_array_length(mh_me()->'gifts') = 1 and mh_my_notes()->0->>'reply' = 'شكراً', 'approved note gives points once');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
select tt.t(mh_admin_give(array['00000000-0000-0000-0000-0000000000c1']::uuid[], array['New@x.io', 'w@x.io', 'bad'], 30, 'هدية', 'code') = '{"done":2,"waiting":1}', 'codes for a person and by email');
select mh_admin_give(array['00000000-0000-0000-0000-0000000000c3']::uuid[], null, null, 'هدية', 'now');
select tt.t(mh_admin_people('{"f":"free"}')::text like '%z@x.io%' and mh_admin_people('{"f":"trial"}')::text not like '%z@x.io%' and mh_admin_people('{"f":"paid","q":"z@"}')->>'n' = '1' and (mh_admin_report(current_date - 6, current_date)->>'acts')::int >= 2 and jsonb_array_length(mh_admin_report(current_date - 6, current_date)->'days') between 6 and 7, 'segments and report');
select tt.t((mh_admin_live()->>'online')::int >= 3 and mh_admin_user('00000000-0000-0000-0000-0000000000c3')->>'by' = 'gift' and mh_admin_user('00000000-0000-0000-0000-0000000000c1')::text not like '%ورد%', 'live and detail carry counts, never titles');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select mh_me()->'codes'->0->>'c' as gc \gset
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2'; select tt.t(mh_redeem(:'gc') @> '{"why":"bad"}' and mh_me()->'codes'->0->>'c' <> :'gc', 'a personal code works only for its owner');
reset role; delete from mh.tries; set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1'; select tt.t(mh_redeem(:'gc') @> '{"ok":true}' and mh_me()->'codes' = '[]' and mh_me()->>'by' = 'gift', 'owner activates it');
reset role; insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000c9', 'new@x.io', now()); set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9'; select tt.t(mh_me() @> '{"plan":"paid","by":"gift"}', 'a waiting email is active on first sign-in');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad'; select mh_admin_drop('note', :'nid'); select mh_admin_drop('code', (mh_admin_codes()->'codes'->0->>'id')); select tt.t(mh_admin_codes()->'waiting' = '[]' and not exists (select 1 from jsonb_array_elements(mh_admin_notes()) x where (x->>'id')::bigint = :nid), 'admin can delete'); select mh_admin_drop('user', '00000000-0000-0000-0000-0000000000c9'); select tt.t(mh_admin_people('{"q":"new@"}')->>'n' = '0', 'and delete an account');
reset role;
select tt.t(not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('mh') and has_function_privilege('authenticated', p.oid, 'execute')) and not exists (select 1 from pg_proc p where p.proname like 'mh\_%' and has_function_privilege('anon', p.oid, 'execute')), 'no internal or anonymous access');
select tt.t((select bool_and(relrowsecurity) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'mh' and c.relkind = 'r'), 'RLS on every table');
-- 9.0
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select tt.t(mh_beat(30, 'iPhone', '9.0') >= 1 and mh_live() >= 1, 'a beat returns how many are online');
select tt.t(mh_board_join('حيدر') @> '{"ok":true}', 'named');
select mh_board_card('{"pic":true}', '{"pic":"data:image/webp;base64,AAAA","pc":"data:image/svg+xml;base64,AAAA","lv":2}');
select tt.t((select count(distinct (x->>'n')) = count(*) from jsonb_array_elements(mh_board()->'rows') x), 'no two people share a rank');
select tt.t(mh_board_profile((select (x->>'id')::uuid from jsonb_array_elements(mh_board()->'rows') x where (x->>'me')::boolean))->'card' ? 'pic' and not (mh_board()->'rows')::text like '%svg%', 'photo shows when allowed, and only a real image');
select mh_board_card('{}', '{"pic":"data:image/webp;base64,AAAA","pc":"data:image/webp;base64,AAAA"}');
select tt.t((mh_board()->'rows')::text not like '%data:image%', 'photo hidden unless allowed');
select tt.t(jsonb_typeof(mh_board_log(7)) = 'array' and not mh_push_has('https://x') and not mh_push_try('https://x', 'a', 'b'), 'log and push check');
select tt.t(tt.bad('select mh_admin_person(''00000000-0000-0000-0000-0000000000c1'', current_date, current_date)') and tt.bad('select mh_admin_export(current_date, current_date)'), 'person and export are admin only');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
select tt.t((mh_admin_person('00000000-0000-0000-0000-0000000000c1', current_date - 6, current_date) #>> '{p,visits}')::int >= 1 and jsonb_array_length(mh_admin_person('00000000-0000-0000-0000-0000000000c1', current_date - 6, current_date)->'byday') = 7 and jsonb_array_length(mh_admin_export(current_date - 6, current_date)) >= 3, 'admin reads each visit and exports all');
select tt.t(mh_admin_person('00000000-0000-0000-0000-0000000000c1', current_date - 6, current_date)::text not like '%ورد%', 'still no titles');
reset role;
