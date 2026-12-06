-- Synthetic sessions only. Requires the provider-only allowance fixture and video migrations.
-- A Simli/direct window must neither depend on nor change Gemini Free accounting.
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
create temporary table caesar_pair_free_before as
 select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb) as snapshot
 from app_private.coaching_free_allowance_leases l;
-- Isolated setup only, inside the final rollback: a valid pair must work with
-- no canonical Free relation. A cached or matching Free row is not its proof.
alter table app_private.coaching_free_allowance_leases rename to caesar_pair_free_hidden;
-- Resolve subsequent stored-function SQL against the actual absent relation.
discard plans;
do $$ begin
 if to_regclass('app_private.coaching_free_allowance_leases') is not null then
  raise exception 'Free relation was not absent in the pairing proof';
 end if;
end $$;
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
 if (select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=f.owner_id)
      is distinct from paired.expires_at_ms then
   raise exception 'The paired voice lost the exact independent Simli deadline';
 end if;
end $$;
reset role;
alter table app_private.caesar_pair_free_hidden rename to coaching_free_allowance_leases;
do $$ begin
 if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
     from app_private.coaching_free_allowance_leases l)
    is distinct from (select snapshot from caesar_pair_free_before) then
  raise exception 'Pairing changed a Gemini Free row';
 end if;
end $$;
create temporary table caesar_pair_direct_before as
 select to_jsonb(w) as snapshot from app_private.coaching_direct_live_windows w
 where account_id=(select owner_id from caesar_pair_fixture);
update app_private.lukas_video_reservations set
 created_at=created_at-interval '10 minutes',issue_deadline=issue_deadline-interval '10 minutes',
 latest_possible_end=latest_possible_end-interval '10 minutes',
 mint_attempted_at=mint_attempted_at-interval '10 minutes',simli_token_issued_at=simli_token_issued_at-interval '10 minutes'
 where session_id=(select session_id from caesar_pair_fixture);
-- Do not age or rewrite the unrelated Free ledger to match the synthetic Simli row.
set local role hh_app_backend;
do $$ declare f record;
begin
 select * into f from caesar_pair_fixture;
 if not app_private.reconcile_expired_caesar_video(f.session_id,10,15,f.started-interval '9 minutes') then
   raise exception 'The verified video receipt was not recorded';
 end if;
 if not exists(select from app_private.lukas_video_reservations where session_id=f.session_id and state='settled' and provider_charged=15) then
   raise exception 'Verified Simli receipt was not persisted';
 end if;
end $$;
reset role;
do $$ begin
 if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
     from app_private.coaching_free_allowance_leases l)
    is distinct from (select snapshot from caesar_pair_free_before) then
  raise exception 'Simli settlement changed a Gemini Free row';
 end if;
 if (select to_jsonb(w) from app_private.coaching_direct_live_windows w
     where account_id=(select owner_id from caesar_pair_fixture))
    is distinct from (select snapshot from caesar_pair_direct_before) then
  raise exception 'Simli receipt changed or refunded the unverified direct voice window';
 end if;
end $$;

-- empty: each case rolls its synthetic rows back without fabricating a
-- provider stop. The paired direct deadline is real stored-function output.
savepoint caesar_pair_empty;
create temporary table caesar_pair_boundary as select
 '52000000-0000-4000-8000-000000000011'::uuid as owner_id,
 '53000000-0000-4000-8000-000000000011'::uuid as session_id,
 '54000000-0000-4000-8000-000000000011'::uuid as protocol_id,
 date_trunc('milliseconds',clock_timestamp())-interval '5 seconds' as started;
grant select on caesar_pair_boundary to hh_app_backend;
insert into app.accounts(id,status,timezone)
 select owner_id,'active','UTC' from caesar_pair_boundary;

insert into app_private.lukas_video_reservations
 (session_id,actor_id,month_key,provider_cycle,kind,state,target,video_reserved,provider_reserved,
  created_at,issue_deadline,latest_possible_end,mint_attempted_at,simli_token_issued_at)
 select session_id,owner_id,'2026-11','synthetic','customer','uncertain','coach',60,65,
  started,started+interval '30 seconds',started+interval '395 seconds',
  started+interval '1 second',started+interval '2 seconds' from caesar_pair_boundary;
create temporary table caesar_pair_boundary_free_before as
 select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb) as snapshot
 from app_private.coaching_free_allowance_leases l;
set local role hh_app_backend;
do $$ declare f record; paired record; before_balance record; after_balance record;
begin
 select * into f from caesar_pair_boundary;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',f.owner_id)::text,true);
 select remaining_seconds,busy into before_balance from app_private.read_coaching_free_allowance();
 if before_balance.remaining_seconds is distinct from 2700
    or before_balance.busy is distinct from false then
  raise exception 'Incorrect empty Free fixture: %',before_balance;
 end if;
 select * into paired from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id);
 if paired.expires_at_ms is distinct from floor(extract(epoch from f.started+interval '62 seconds')*1000)::bigint
    or paired.reserved_at_ms>=paired.expires_at_ms then
  raise exception 'A empty Free balance affected the independent Simli pair';
 end if;
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,gen_random_uuid())) then
  raise exception 'A empty Free balance permitted a second paired credential';
 end if;
 if (select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=f.owner_id)
      is distinct from paired.expires_at_ms then
  raise exception 'A empty pair did not preserve its exact direct window';
 end if;
 select remaining_seconds,busy into after_balance from app_private.read_coaching_free_allowance();
 if after_balance.remaining_seconds is distinct from before_balance.remaining_seconds
    or after_balance.busy is distinct from before_balance.busy then
  raise exception 'Pairing changed the empty Free balance';
 end if;
end $$;
reset role;
do $$ begin
 if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
     from app_private.coaching_free_allowance_leases l)
    is distinct from (select snapshot from caesar_pair_boundary_free_before) then
  raise exception 'Pairing changed a Free row at the empty boundary';
 end if;
end $$;
rollback to savepoint caesar_pair_empty;
release savepoint caesar_pair_empty;

-- exhausted: each case rolls its synthetic rows back without fabricating a
-- provider stop. The paired direct deadline is real stored-function output.
savepoint caesar_pair_exhausted;
create temporary table caesar_pair_boundary as select
 '52000000-0000-4000-8000-000000000012'::uuid as owner_id,
 '53000000-0000-4000-8000-000000000012'::uuid as session_id,
 '54000000-0000-4000-8000-000000000012'::uuid as protocol_id,
 date_trunc('milliseconds',clock_timestamp())-interval '5 seconds' as started;
grant select on caesar_pair_boundary to hh_app_backend;
insert into app.accounts(id,status,timezone)
 select owner_id,'active','UTC' from caesar_pair_boundary;
insert into app_private.coaching_free_allowance_leases
 (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
 select owner_id,session_id,session_id,(now() at time zone 'UTC')::date,
 now()-interval '2701 seconds',now()-interval '1 second',2700,2700 from caesar_pair_boundary;
insert into app_private.lukas_video_reservations
 (session_id,actor_id,month_key,provider_cycle,kind,state,target,video_reserved,provider_reserved,
  created_at,issue_deadline,latest_possible_end,mint_attempted_at,simli_token_issued_at)
 select session_id,owner_id,'2026-11','synthetic','customer','uncertain','coach',60,65,
  started,started+interval '30 seconds',started+interval '395 seconds',
  started+interval '1 second',started+interval '2 seconds' from caesar_pair_boundary;
create temporary table caesar_pair_boundary_free_before as
 select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb) as snapshot
 from app_private.coaching_free_allowance_leases l;
set local role hh_app_backend;
do $$ declare f record; paired record; before_balance record; after_balance record;
begin
 select * into f from caesar_pair_boundary;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',f.owner_id)::text,true);
 select remaining_seconds,busy into before_balance from app_private.read_coaching_free_allowance();
 if before_balance.remaining_seconds is distinct from 0
    or before_balance.busy is distinct from false then
  raise exception 'Incorrect exhausted Free fixture: %',before_balance;
 end if;
 select * into paired from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id);
 if paired.expires_at_ms is distinct from floor(extract(epoch from f.started+interval '62 seconds')*1000)::bigint
    or paired.reserved_at_ms>=paired.expires_at_ms then
  raise exception 'A exhausted Free balance affected the independent Simli pair';
 end if;
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,gen_random_uuid())) then
  raise exception 'A exhausted Free balance permitted a second paired credential';
 end if;
 if (select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=f.owner_id)
      is distinct from paired.expires_at_ms then
  raise exception 'A exhausted pair did not preserve its exact direct window';
 end if;
 select remaining_seconds,busy into after_balance from app_private.read_coaching_free_allowance();
 if after_balance.remaining_seconds is distinct from before_balance.remaining_seconds
    or after_balance.busy is distinct from before_balance.busy then
  raise exception 'Pairing changed the exhausted Free balance';
 end if;
end $$;
reset role;
do $$ begin
 if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
     from app_private.coaching_free_allowance_leases l)
    is distinct from (select snapshot from caesar_pair_boundary_free_before) then
  raise exception 'Pairing changed a Free row at the exhausted boundary';
 end if;
end $$;
rollback to savepoint caesar_pair_exhausted;
release savepoint caesar_pair_exhausted;

-- busy: each case rolls its synthetic rows back without fabricating a
-- provider stop. The paired direct deadline is real stored-function output.
savepoint caesar_pair_busy;
create temporary table caesar_pair_boundary as select
 '52000000-0000-4000-8000-000000000013'::uuid as owner_id,
 '53000000-0000-4000-8000-000000000013'::uuid as session_id,
 '54000000-0000-4000-8000-000000000013'::uuid as protocol_id,
 date_trunc('milliseconds',clock_timestamp())-interval '5 seconds' as started;
grant select on caesar_pair_boundary to hh_app_backend;
insert into app.accounts(id,status,timezone)
 select owner_id,'active','UTC' from caesar_pair_boundary;
insert into app_private.coaching_free_allowance_leases
 (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds)
 select owner_id,session_id,session_id,(now() at time zone 'UTC')::date,
 now(),now()+interval '180 seconds',180 from caesar_pair_boundary;
insert into app_private.lukas_video_reservations
 (session_id,actor_id,month_key,provider_cycle,kind,state,target,video_reserved,provider_reserved,
  created_at,issue_deadline,latest_possible_end,mint_attempted_at,simli_token_issued_at)
 select session_id,owner_id,'2026-11','synthetic','customer','uncertain','coach',60,65,
  started,started+interval '30 seconds',started+interval '395 seconds',
  started+interval '1 second',started+interval '2 seconds' from caesar_pair_boundary;
create temporary table caesar_pair_boundary_free_before as
 select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb) as snapshot
 from app_private.coaching_free_allowance_leases l;
set local role hh_app_backend;
do $$ declare f record; paired record; before_balance record; after_balance record;
begin
 select * into f from caesar_pair_boundary;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',f.owner_id)::text,true);
 select remaining_seconds,busy into before_balance from app_private.read_coaching_free_allowance();
 if before_balance.remaining_seconds is distinct from 2520
    or before_balance.busy is distinct from true then
  raise exception 'Incorrect busy Free fixture: %',before_balance;
 end if;
 select * into paired from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,f.protocol_id);
 if paired.expires_at_ms is distinct from floor(extract(epoch from f.started+interval '62 seconds')*1000)::bigint
    or paired.reserved_at_ms>=paired.expires_at_ms then
  raise exception 'A busy Free balance affected the independent Simli pair';
 end if;
 if exists(select from app_private.claim_caesar_paired_voice_window(f.owner_id,f.session_id,gen_random_uuid())) then
  raise exception 'A busy Free balance permitted a second paired credential';
 end if;
 if (select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=f.owner_id)
      is distinct from paired.expires_at_ms then
  raise exception 'A busy pair did not preserve its exact direct window';
 end if;
 select remaining_seconds,busy into after_balance from app_private.read_coaching_free_allowance();
 if after_balance.remaining_seconds is distinct from before_balance.remaining_seconds
    or after_balance.busy is distinct from before_balance.busy then
  raise exception 'Pairing changed the busy Free balance';
 end if;
end $$;
reset role;
do $$ begin
 if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
     from app_private.coaching_free_allowance_leases l)
    is distinct from (select snapshot from caesar_pair_boundary_free_before) then
  raise exception 'Pairing changed a Free row at the busy boundary';
 end if;
end $$;
rollback to savepoint caesar_pair_busy;
release savepoint caesar_pair_busy;
rollback;
