-- Synthetic fixture. Run after the allowance fixture and video migrations.
-- Re-run after the paired-window migration too; both reconciler versions must be independent.
\set ON_ERROR_STOP on
begin;
do $$ begin
  if current_database()<>'hh_6022_simli_route_test' or
    to_regprocedure('app_private.reconcile_expired_caesar_video(uuid,integer,integer,timestamp with time zone)') is null then
    raise exception 'Expected isolated video reconciliation database';
  end if;
  if has_function_privilege('authenticated','app_private.reconcile_expired_caesar_video(uuid,integer,integer,timestamp with time zone)','EXECUTE')
    or has_function_privilege('anon','app_private.reconcile_expired_caesar_video(uuid,integer,integer,timestamp with time zone)','EXECUTE')
    or not has_function_privilege('hh_app_backend','app_private.reconcile_expired_caesar_video(uuid,integer,integer,timestamp with time zone)','EXECUTE') then
    raise exception 'Unexpected reconciliation function privileges';
  end if;
end $$;

create temporary table video_reconcile_fixture as select
  '22000000-0000-4000-8000-000000000001'::uuid as owner_id,
  '22000000-0000-4000-8000-000000000002'::uuid as other_id,
  '33000000-0000-4000-8000-000000000001'::uuid as session_id,
  date_trunc('second',now())-interval '15 minutes' as started;
grant select on video_reconcile_fixture to hh_app_backend;
insert into app.accounts(id,status,timezone)
select owner_id,'active','America/Toronto' from video_reconcile_fixture
union all select other_id,'active','America/Toronto' from video_reconcile_fixture;
insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,start_delay_seconds)
select owner_id,session_id,session_id,current_date,started,started+interval '435 seconds',100,335 from video_reconcile_fixture;
insert into app_private.lukas_video_reservations(session_id,actor_id,month_key,provider_cycle,kind,state,target,
  video_reserved,provider_reserved,created_at,issue_deadline,latest_possible_end,mint_attempted_at)
select session_id,owner_id,'2026-11','synthetic','customer','uncertain','coach',
  100,105,started,started+interval '30 seconds',started+interval '435 seconds',started+interval '2 seconds'
from video_reconcile_fixture;

-- Capture every Free row; even a matching session UUID is not Simli time.
create temporary table caesar_reconcile_free_before as
 select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb) as snapshot
 from app_private.coaching_free_allowance_leases l;
set local role hh_app_backend;
select set_config('request.jwt.claims','{}',true);
do $$ declare f record;
begin
  select * into f from video_reconcile_fixture;
  begin
    perform app_private.reconcile_expired_caesar_video(f.session_id,20,24,f.started+interval '80 seconds');
    raise exception 'Session check was bypassed';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',f.other_id)::text,true);
  if exists(select from app_private.coaching_free_allowance_leases where account_id=f.owner_id) then
    raise exception 'Unrelated client allowance visible';
  end if;
end $$;
reset role;
-- This is isolated test setup, rolled back below. The actual reconciler must
-- work when the canonical Gemini Free table does not exist, not just when empty.
alter table app_private.coaching_free_allowance_leases rename to caesar_reconcile_free_hidden;
-- Resolve subsequent stored-function SQL against the actual absent relation.
discard plans;
do $$ begin
  if to_regclass('app_private.coaching_free_allowance_leases') is not null then
    raise exception 'Free relation was not absent in the reconciliation proof';
  end if;
end $$;
set local role hh_app_backend;
do $$ declare f record;
begin
  select * into f from video_reconcile_fixture;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',f.other_id)::text,true);
  if app_private.reconcile_expired_caesar_video(f.session_id,null,null,null) then
    raise exception 'An attempted mint accepted an absent provider receipt';
  end if;
  if app_private.reconcile_expired_caesar_video(f.session_id,20,24,f.started) then
    raise exception 'A receipt predating the mint was accepted';
  end if;
  if not app_private.reconcile_expired_caesar_video(f.session_id,20,24,f.started+interval '80 seconds') then
    raise exception 'Verified Simli receipt depended on Gemini Free schema';
  end if;
  if app_private.reconcile_expired_caesar_video(f.session_id,20,24,f.started+interval '80 seconds') then
    raise exception 'A settled Simli receipt was applied twice';
  end if;
end $$;
reset role;
alter table app_private.caesar_reconcile_free_hidden rename to coaching_free_allowance_leases;
set local role hh_app_backend;
do $$ declare f record;
begin
  select * into f from video_reconcile_fixture;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',f.other_id)::text,true);
  if exists(select from app_private.coaching_free_allowance_leases where account_id=f.owner_id) then
    raise exception 'Reconciliation exposed the other account allowance';
  end if;
end $$;
reset role;
do $$ begin
  if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
      from app_private.coaching_free_allowance_leases l)
     is distinct from (select snapshot from caesar_reconcile_free_before) then
    raise exception 'Simli reconciliation changed a Gemini Free ledger row';
  end if;
  if not exists(select from app_private.lukas_video_reservations r join video_reconcile_fixture f using(session_id)
      where r.state='settled' and r.video_charged=20 and r.provider_charged=24 and not r.overrun) then
    raise exception 'The independent Simli receipt was not recorded';
  end if;
end $$;

insert into app_private.lukas_video_reservations(session_id,actor_id,month_key,provider_cycle,kind,state,target,
  video_reserved,provider_reserved,created_at,issue_deadline,latest_possible_end)
select '33000000-0000-4000-8000-000000000002',owner_id,'2026-11','synthetic','customer','reserved','coach',
  100,105,started,started+interval '30 seconds',started+interval '435 seconds'
from video_reconcile_fixture;
delete from app.accounts where id=(select owner_id from video_reconcile_fixture);
set local role hh_app_backend;
do $$ begin
  if not app_private.reconcile_expired_caesar_video('33000000-0000-4000-8000-000000000002',null,null,null) then
    raise exception 'Deleted account hold without a mint was not released';
  end if;
end $$;
reset role;
do $$ begin
  if not exists(select from app_private.lukas_video_reservations
    where session_id='33000000-0000-4000-8000-000000000002' and state='settled'
      and actor_id is null and provider_charged=0) then raise exception 'Invalid zero-use settlement'; end if;
end $$;
insert into app_private.lukas_video_reservations(session_id,actor_id,month_key,provider_cycle,kind,state,target,
  video_reserved,provider_reserved,created_at,issue_deadline,latest_possible_end,mint_attempted_at)
select '33000000-0000-4000-8000-000000000003',other_id,'2026-11','synthetic','customer','uncertain','coach',
  100,105,started,started+interval '30 seconds',started+interval '435 seconds',started+interval '1 second'
from video_reconcile_fixture;
insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,start_delay_seconds)
select other_id,'33000000-0000-4000-8000-000000000003','33000000-0000-4000-8000-000000000003',current_date,
  started,started+interval '435 seconds',100,335 from video_reconcile_fixture;
create temporary table caesar_reconcile_overrun_free_before as
 select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb) as snapshot
 from app_private.coaching_free_allowance_leases l;
set local role hh_app_backend;
do $$ begin
  if not app_private.reconcile_expired_caesar_video('33000000-0000-4000-8000-000000000003',100,110,
    (select started+interval '200 seconds' from video_reconcile_fixture)) then
    raise exception 'Over-budget evidence was lost';
  end if;
end $$;
reset role;
do $$ begin
  if not exists(select from app_private.lukas_video_reservations where session_id='33000000-0000-4000-8000-000000000003'
    and state='settled' and provider_charged=110 and overrun)
    or not exists(select from app_private.coaching_free_allowance_leases where operation_id='33000000-0000-4000-8000-000000000003'
      and verified_seconds is null) then raise exception 'Simli overrun changed unrelated Free accounting'; end if;
  if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
      from app_private.coaching_free_allowance_leases l)
     is distinct from (select snapshot from caesar_reconcile_overrun_free_before) then
    raise exception 'The overrun changed a Gemini Free ledger row';
  end if;
end $$;

-- Fresh owners establish empty, fully consumed and outstanding Free windows.
-- None is an admission or settlement source for a different provider.
create temporary table caesar_reconcile_boundary_cases(label,owner_id,session_id,remaining,busy) as values
 ('empty','22000000-0000-4000-8000-000000000011'::uuid,'33000000-0000-4000-8000-000000000011'::uuid,2700,false),
 ('exhausted','22000000-0000-4000-8000-000000000012'::uuid,'33000000-0000-4000-8000-000000000012'::uuid,0,false),
 ('busy','22000000-0000-4000-8000-000000000013'::uuid,'33000000-0000-4000-8000-000000000013'::uuid,2520,true);
grant select on caesar_reconcile_boundary_cases to hh_app_backend;
insert into app.accounts(id,status,timezone)
 select owner_id,'active','UTC' from caesar_reconcile_boundary_cases;
insert into app_private.coaching_free_allowance_leases
 (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
 select owner_id,session_id,session_id,(now() at time zone 'UTC')::date,
 now()-interval '2701 seconds',now()-interval '1 second',2700,2700
 from caesar_reconcile_boundary_cases where label='exhausted';
insert into app_private.coaching_free_allowance_leases
 (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds)
 select owner_id,session_id,session_id,(now() at time zone 'UTC')::date,
 now(),now()+interval '180 seconds',180
 from caesar_reconcile_boundary_cases where label='busy';
create temporary table caesar_reconcile_boundaries_free_before as
 select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb) as snapshot
 from app_private.coaching_free_allowance_leases l;
set local role hh_app_backend;
do $$ declare f record; before_balance record; after_balance record;
  started timestamptz := date_trunc('second',clock_timestamp())-interval '15 minutes';
begin
  for f in select * from caesar_reconcile_boundary_cases order by label loop
    perform set_config('request.jwt.claims',jsonb_build_object('sub',f.owner_id)::text,true);
    select remaining_seconds,busy into before_balance from app_private.read_coaching_free_allowance();
    if before_balance.remaining_seconds is distinct from f.remaining
       or before_balance.busy is distinct from f.busy then
      raise exception 'Incorrect % Free boundary fixture: %',f.label,before_balance;
    end if;
    insert into app_private.lukas_video_reservations
     (session_id,actor_id,month_key,provider_cycle,kind,state,target,video_reserved,provider_reserved,
      created_at,issue_deadline,latest_possible_end,mint_attempted_at)
     values(f.session_id,f.owner_id,'2026-11','synthetic','customer','uncertain','coach',
      100,105,started,started+interval '30 seconds',started+interval '435 seconds',started+interval '2 seconds');
    if not app_private.reconcile_expired_caesar_video(f.session_id,20,24,started+interval '80 seconds') then
      raise exception 'Simli could not settle independently at % Free balance',f.label;
    end if;
    if not exists(select from app_private.lukas_video_reservations
       where session_id=f.session_id and state='settled' and video_charged=20 and provider_charged=24 and not overrun) then
      raise exception 'Simli own receipt did not settle at % Free balance',f.label;
    end if;
    select remaining_seconds,busy into after_balance from app_private.read_coaching_free_allowance();
    if after_balance.remaining_seconds is distinct from before_balance.remaining_seconds
       or after_balance.busy is distinct from before_balance.busy then
      raise exception 'Simli changed the % Free boundary',f.label;
    end if;
  end loop;
end $$;
reset role;
do $$ begin
  if (select coalesce(jsonb_agg(to_jsonb(l) order by l.account_id,l.operation_id),'[]'::jsonb)
      from app_private.coaching_free_allowance_leases l)
     is distinct from (select snapshot from caesar_reconcile_boundaries_free_before) then
    raise exception 'Simli boundary cases changed a Gemini Free ledger row';
  end if;
end $$;
rollback;
