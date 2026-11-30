-- Synthetic sessions only. Requires the coaching allowance and video migrations.
\set ON_ERROR_STOP on
begin;
do $$ begin
 if current_database()<>'hh_6022_simli_route_test' or
    to_regprocedure('app_private.claim_caesar_paired_voice_window(uuid,uuid,uuid)') is null then
   raise exception 'Expected isolated Caesar pairing database';
 end if;
 if has_function_privilege('authenticated','app_private.claim_caesar_paired_voice_window(uuid,uuid,uuid)','EXECUTE')
    or has_function_privilege('anon','app_private.claim_caesar_paired_voice_window(uuid,uuid,uuid)','EXECUTE') then
   raise exception 'Browser role can claim a voice window';
 end if;
end $$;
create temporary table caesar_pair_fixture as select
 '52000000-0000-4000-8000-000000000001'::uuid as owner_id,
 '52000000-0000-4000-8000-000000000002'::uuid as other_id,
 '53000000-0000-4000-8000-000000000001'::uuid as session_id,
 '54000000-0000-4000-8000-000000000001'::uuid as protocol_id,
 date_trunc('milliseconds',clock_timestamp())-interval '5 seconds' as started;
grant select on caesar_pair_fixture to hh_app_backend;
insert into app.accounts(id,status,timezone)
select owner_id,'active','UTC' from caesar_pair_fixture
union all select other_id,'active','UTC' from caesar_pair_fixture;
insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,start_delay_seconds)
select owner_id,session_id,session_id,current_date,started,started+interval '395 seconds',60,335 from caesar_pair_fixture;
insert into app_private.lukas_video_reservations(session_id,actor_id,month_key,provider_cycle,kind,state,target,
 video_reserved,provider_reserved,created_at,issue_deadline,latest_possible_end,mint_attempted_at)
select session_id,owner_id,'2026-11','synthetic','customer','uncertain','coach',
 60,65,started,started+interval '30 seconds',started+interval '395 seconds',started+interval '1 second'
from caesar_pair_fixture;

set local role hh_app_backend;
do $$ declare f record;
begin
 select * into f from caesar_pair_fixture;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',f.owner_id)::text,true);
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id)) then
   raise exception 'An uncertain mint must not permit voice';
 end if;
end $$;
reset role;
update app_private.lukas_video_reservations set simli_token_issued_at=(select started+interval '2 seconds' from caesar_pair_fixture),
 client_stop_requested_at=clock_timestamp() where session_id=(select session_id from caesar_pair_fixture);
set local role hh_app_backend;
do $$ declare f record;
begin
 select * into f from caesar_pair_fixture;
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id)) then
   raise exception 'A client stop must prevent new voice';
 end if;
end $$;
reset role;
-- Reset only the synthetic fixture marker; the application never clears it.
update app_private.lukas_video_reservations set client_stop_requested_at=null where session_id=(select session_id from caesar_pair_fixture);
insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms)
select owner_id,floor(extract(epoch from clock_timestamp()+interval '2 minutes')*1000) from caesar_pair_fixture;
set local role hh_app_backend;
do $$ declare f record;
begin
 select * into f from caesar_pair_fixture;
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id)) then
   raise exception 'Another live voice window was overwritten';
 end if;
end $$;
reset role;
delete from app_private.coaching_direct_live_windows where account_id=(select owner_id from caesar_pair_fixture);
set local role hh_app_backend;
do $$ declare f record; paired record;
begin
 select * into f from caesar_pair_fixture;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',f.other_id)::text,true);
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id))
  or exists(select from app_private.claim_caesar_paired_voice_window(f.other_id,f.session_id,f.protocol_id)) then
   raise exception 'Another account claimed the same video window';
 end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',f.owner_id)::text,true);
 select * into paired from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id);
 if paired.expires_at_ms is distinct from floor(extract(epoch from f.started+interval '62 seconds')*1000)::bigint
    or paired.reserved_at_ms>=paired.expires_at_ms then raise exception 'Paired expiry exceeded the video window'; end if;
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,gen_random_uuid())) then
   raise exception 'The same video grant issued another voice window';
 end if;
 if (select count(*) from app_private.coaching_free_allowance_leases where account_id=f.owner_id)<>1
    or (select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=f.owner_id)<>paired.expires_at_ms then
   raise exception 'The paired voice did not share the exact video allowance';
 end if;
end $$;
reset role;
update app_private.lukas_video_reservations set
 created_at=created_at-interval '10 minutes',issue_deadline=issue_deadline-interval '10 minutes',
 latest_possible_end=latest_possible_end-interval '10 minutes',
 mint_attempted_at=mint_attempted_at-interval '10 minutes',simli_token_issued_at=simli_token_issued_at-interval '10 minutes'
 where session_id=(select session_id from caesar_pair_fixture);
update app_private.coaching_free_allowance_leases set started_at=started_at-interval '10 minutes',
 expires_at=expires_at-interval '10 minutes' where operation_id=(select session_id from caesar_pair_fixture);
set local role hh_app_backend;
do $$ declare f record;
begin
 select * into f from caesar_pair_fixture;
 if not app_private.reconcile_expired_caesar_video(f.session_id,10,15,f.started-interval '9 minutes') then
   raise exception 'The verified video receipt was not recorded';
 end if;
 if not exists(select from app_private.coaching_free_allowance_leases where operation_id=f.session_id and verified_seconds is null)
   or not exists(select from app_private.lukas_video_reservations where session_id=f.session_id and state='settled' and provider_charged=15) then
   raise exception 'Video settlement refunded unverified voice time';
 end if;
end $$;
reset role;
rollback;
