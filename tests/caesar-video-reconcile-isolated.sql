-- Synthetic fixture. Run after the coaching allowance and both video migrations.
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
  if app_private.reconcile_expired_caesar_video(f.session_id,null,null,null)
    or app_private.reconcile_expired_caesar_video(f.session_id,20,24,f.started)
    or not app_private.reconcile_expired_caesar_video(f.session_id,20,24,f.started+interval '80 seconds')
    or app_private.reconcile_expired_caesar_video(f.session_id,20,24,f.started+interval '80 seconds') then
    raise exception 'Provider receipt, mint or idempotency check failed';
  end if;
  if exists(select from app_private.coaching_free_allowance_leases where account_id=f.owner_id) then
    raise exception 'Reconciliation exposed the other account allowance';
  end if;
end $$;
reset role;
do $$ begin
  if not exists(select from app_private.coaching_free_allowance_leases l join video_reconcile_fixture f
    on l.account_id=f.owner_id and l.operation_id=f.session_id where l.verified_seconds=20)
    or not exists(select from app_private.lukas_video_reservations r join video_reconcile_fixture f using(session_id)
      where r.state='settled' and r.video_charged=20 and r.provider_charged=24 and not r.overrun) then
    raise exception 'Video and daily allowance did not settle atomically';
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
      and verified_seconds is null) then raise exception 'The overrun must retain the full allowance charge'; end if;
end $$;
rollback;
