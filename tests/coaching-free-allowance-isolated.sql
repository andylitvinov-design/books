-- Synthetic accounts only. Run with psql -v migration=/absolute/path/to/migration.sql.
\set ON_ERROR_STOP on
do $$ begin
 if current_database() <> 'hh_coaching_allowance_test' or to_regnamespace('app') is not null then
  raise exception 'Expected a fresh isolated coaching allowance database';
 end if;
end $$;
do $$ begin
 if not exists(select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
 if not exists(select 1 from pg_roles where rolname='hh_app_backend') then create role hh_app_backend nologin nobypassrls; end if;
 if exists(select 1 from pg_roles where rolname='hh_app_backend' and (rolsuper or rolbypassrls)) then
  raise exception 'Unsafe test backend role';
 end if;
end $$;
create schema auth;
create schema app;
create schema app_private;
create function auth.uid() returns uuid language sql stable as
 $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$;
create table app.accounts(id uuid primary key, status text not null, timezone text not null);
create function app_private.account_active() returns boolean language sql stable security definer set search_path='' as
 $$ select exists(select 1 from app.accounts where id=auth.uid() and status='active') $$;
grant usage on schema auth,app,app_private to hh_app_backend;
grant select,update on app.accounts to hh_app_backend;
create table app_private.my_coach_protocol_records(
 account_id uuid not null, protocol_id uuid not null, primary key(account_id,protocol_id)
);
-- These fixtures assert full reservations and deliberately age intervals.
-- Choose a real accounting zone comfortably away from midnight, independently
-- of the runner start time. Keep explicit Toronto DST assertions below.
-- Never modify the production clock, reset window or reservation cap.
select set_config('hh.test.allowance_primary_zone',
 case when extract(hour from clock_timestamp() at time zone 'UTC') between 4 and 19
      then 'UTC' else 'Pacific/Honolulu' end,false);
select set_config('hh.test.allowance_secondary_zone',
 case when extract(hour from clock_timestamp() at time zone 'America/Toronto') between 4 and 19
      then 'America/Toronto' else 'Pacific/Honolulu' end,false);
insert into app.accounts values
 ('10000000-0000-4000-8000-000000000001','active',current_setting('hh.test.allowance_primary_zone')),
 ('10000000-0000-4000-8000-000000000002','active',current_setting('hh.test.allowance_secondary_zone')),
 ('10000000-0000-4000-8000-000000000003','active',current_setting('hh.test.allowance_primary_zone')),
 ('10000000-0000-4000-8000-000000000004','active',current_setting('hh.test.allowance_primary_zone')),
 ('10000000-0000-4000-8000-000000000005','active',current_setting('hh.test.allowance_primary_zone'));
\ir ../supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql
\i :migration
\ir ../supabase/migrations/20261202221931_hh_coaching_allowance_hosted_jwt_identity.sql
-- Hosted custom roles cannot resolve auth.uid() directly. Policies and the
-- verified account helper retain their exact owner checks.
revoke usage on schema auth from hh_app_backend;
do $$ begin
 if has_schema_privilege('hh_app_backend','auth','USAGE') then raise exception 'Hosted schema boundary not reproduced'; end if;
end $$;

set role hh_app_backend;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001"}',false);
do $$
declare
 operation constant uuid := '20000000-0000-4000-8000-000000000001';
 protocol constant uuid := '30000000-0000-4000-8000-000000000001';
 first_lease record;
 replay record;
 alternate record;
begin
 select * into first_lease from app_private.reserve_coaching_free_allowance(operation,protocol,1200);
 if first_lease.result <> 'reserved' or first_lease.reserved_seconds <> 1200 or first_lease.remaining_seconds <> 1500 then
  raise exception 'Unexpected reservation: %', first_lease;
 end if;
 select * into replay from app_private.reserve_coaching_free_allowance(operation,protocol,1200);
 if replay.result <> 'replayed' or replay.expires_at <> first_lease.expires_at then
  raise exception 'Replay extended or issued another reservation: %', replay;
 end if;
 select * into alternate from app_private.reserve_coaching_free_allowance(gen_random_uuid(),gen_random_uuid(),900);
 if alternate.result <> 'busy' then raise exception 'Overlapping alternate transport: %', alternate; end if;
 begin
  perform app_private.reserve_coaching_free_allowance(operation,gen_random_uuid(),1200);
  raise exception 'Operation replay bypassed protocol binding';
 exception when sqlstate '22023' then null; end;
end $$;

-- Age reserved intervals without waiting for the real wall clock in tests.
reset role;
update app_private.coaching_free_allowance_leases
 set started_at=started_at-interval '21 minutes',expires_at=expires_at-interval '21 minutes';
set role hh_app_backend;
do $$
declare
 second_lease record;
 operation constant uuid := '20000000-0000-4000-8000-000000000002';
 protocol constant uuid := '30000000-0000-4000-8000-000000000002';
begin
 if app_private.settle_coaching_free_allowance('20000000-0000-4000-8000-000000000001',
   '30000000-0000-4000-8000-000000000001',0) <> 'expired' then
  raise exception 'Expired ambiguous issuance was refunded';
 end if;
 select * into second_lease from app_private.reserve_coaching_free_allowance(operation,protocol,900);
 if second_lease.result <> 'reserved' or second_lease.remaining_seconds <> 600 then
  raise exception 'Expired unknown interval failed to consume its reservation: %', second_lease;
 end if;
end $$;
reset role;
update app_private.coaching_free_allowance_leases
 set started_at=started_at-interval '16 minutes',expires_at=expires_at-interval '16 minutes'
 where operation_id='20000000-0000-4000-8000-000000000002';
set role hh_app_backend;
do $$
declare third_lease record;
begin
 select * into third_lease from app_private.reserve_coaching_free_allowance(
  '20000000-0000-4000-8000-000000000003',gen_random_uuid(),1200);
 if third_lease.result <> 'reserved' or third_lease.reserved_seconds <> 600 or third_lease.remaining_seconds <> 0 then
  raise exception 'Third session was not clamped to the final 10 minutes: %', third_lease;
 end if;
end $$;
reset role;
update app_private.coaching_free_allowance_leases
 set started_at=started_at-interval '11 minutes',expires_at=expires_at-interval '11 minutes'
 where operation_id='20000000-0000-4000-8000-000000000003';
set role hh_app_backend;
do $$
declare fourth_lease record;
begin
 select * into fourth_lease from app_private.reserve_coaching_free_allowance(gen_random_uuid(),gen_random_uuid(),300);
 if fourth_lease.result <> 'exhausted' or fourth_lease.remaining_seconds <> 0 then
  raise exception 'A fourth session exceeded 2700 seconds: %', fourth_lease;
 end if;
end $$;

select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002"}',false);
do $$
declare
 independent record;
 exported jsonb;
begin
 if exists(select 1 from app_private.coaching_free_allowance_leases) then raise exception 'Other account lease visible'; end if;
 exported := app_private.export_coaching_free_allowance();
 if exported is distinct from '{"timezone":null,"reservations":[]}'::jsonb then
  raise exception 'Empty allowance export revealed another account: %', exported;
 end if;
 select * into independent from app_private.reserve_coaching_free_allowance(gen_random_uuid(),gen_random_uuid(),300);
 if independent.result <> 'reserved' or independent.remaining_seconds <> 2400 then
  raise exception 'Second account was not isolated: %', independent;
 end if;
 exported := app_private.export_coaching_free_allowance();
 if exported->>'timezone' is distinct from current_setting('hh.test.allowance_secondary_zone') or
    jsonb_array_length(exported->'reservations') is distinct from 1 or
    exported#>>'{reservations,0,reservedSeconds}' is distinct from '300' or
    (exported->'reservations'->0) ?| array['operationId','accountId'] then
  raise exception 'Unexpected allowance export projection: %', exported;
 end if;
end $$;
reset role;
update app.accounts set timezone='Asia/Tokyo' where id='10000000-0000-4000-8000-000000000002';
set role hh_app_backend;
do $$ begin
 if app_private.coaching_free_allowance_timezone() <> current_setting('hh.test.allowance_secondary_zone') then
  raise exception 'Changing the profile timezone reset the accounting window';
 end if;
end $$;
reset role;
insert into app_private.coaching_free_session_days(account_id,calendar_day,protocol_id)
 values('10000000-0000-4000-8000-000000000003',(clock_timestamp() at time zone current_setting('hh.test.allowance_primary_zone'))::date,gen_random_uuid());
set role hh_app_backend;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000003"}',false);
-- Unverified historical/private use cannot become Gemini Live Free usage.
reset role;
insert into app_private.clarity_live_credential_windows
 (account_id,lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms)
 select '10000000-0000-4000-8000-000000000003',gen_random_uuid(),gen_random_uuid(),1,gen_random_uuid(),n,n+1200000
 from (select floor(extract(epoch from clock_timestamp())*1000)::bigint n) t;
insert into app_private.coaching_direct_live_windows values
 ('10000000-0000-4000-8000-000000000003',floor(extract(epoch from clock_timestamp())*1000)::bigint+1200000);
set role hh_app_backend;
do $$
declare allowed record; balance record;
 operation constant uuid := '20000000-0000-4000-8000-000000000030';
 protocol constant uuid := '30000000-0000-4000-8000-000000000030';
begin
 select * into balance from app_private.read_coaching_free_allowance();
 if balance.remaining_seconds <> 2700 or balance.busy then
  raise exception 'Unverified private/legacy history affected the Free allowance: %', balance;
 end if;
 select * into allowed from app_private.reserve_coaching_free_allowance(operation,protocol,180);
 if allowed.result <> 'reserved' or allowed.remaining_seconds <> 2520 then
  raise exception 'Legacy private windows blocked verified Free reservation: %', allowed;
 end if;
 -- Complete the mutating settlement before reading its balance.
 if app_private.settle_coaching_free_allowance(operation,protocol,0) <> 'settled' then
  raise exception 'Independent verified failed Free start did not settle';
 end if;
 select * into balance from app_private.read_coaching_free_allowance();
 if balance.remaining_seconds <> 2700 or balance.busy then
  raise exception 'Independent verified failed Free start did not restore its allowance: %', balance;
 end if;
 if (select count(*) from app_private.coaching_free_session_days) <> 1 or
    (select count(*) from app_private.clarity_live_credential_windows where provider_closed_at_ms is null) <> 1 or
    (select count(*) from app_private.coaching_direct_live_windows) <> 1 then
  raise exception 'Free accounting changed or removed independent legacy/private fences';
 end if;
end $$;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000004"}',false);
do $$
declare
 operation constant uuid := '20000000-0000-4000-8000-000000000004';
 protocol constant uuid := '30000000-0000-4000-8000-000000000004';
 status record;
begin
 perform app_private.reserve_coaching_free_allowance(operation,protocol,300);
 if app_private.settle_coaching_free_allowance(operation,protocol,0) <> 'settled' then
  raise exception 'Verified failed issuance settlement did not complete';
 end if;
 if app_private.settle_coaching_free_allowance(operation,protocol,0) <> 'replayed' then
  raise exception 'Verified failed issuance settlement did not replay safely';
 end if;
 select * into status from app_private.read_coaching_free_allowance();
 if status.remaining_seconds <> 2700 or status.busy then
  raise exception 'Verified failed issuance did not restore its unused allowance: %', status;
 end if;
end $$;
-- Exercise real stored functions at the JS/PostgreSQL precision boundary.
-- A zero-media close may be in the starting millisecond; positive or earlier
-- observations remain unverified and cannot refund a delayed provider hold.
do $$
begin
 perform app_private.reserve_coaching_free_allowance(
  '20000000-0000-4000-8000-000000000040',
  '30000000-0000-4000-8000-000000000040',1,12);
end $$;
reset role;
with precise as materialized (
 select date_trunc('milliseconds',clock_timestamp()-interval '1 second')+interval '500 microseconds' as stamp
)
update app_private.coaching_free_allowance_leases l
 set started_at=precise.stamp,expires_at=precise.stamp+(l.reserved_seconds+l.start_delay_seconds)*interval '1 second'
 from precise where l.operation_id='20000000-0000-4000-8000-000000000040';
set role hh_app_backend;
do $$
declare held app_private.coaching_free_allowance_leases%rowtype; observed timestamptz; balance record;
begin
 select * into held from app_private.coaching_free_allowance_leases
  where operation_id='20000000-0000-4000-8000-000000000040';
 observed:=date_trunc('milliseconds',held.started_at);
 if observed>=held.started_at then raise exception 'Precision fixture lost its microseconds'; end if;
 if app_private.settle_coaching_free_allowance(held.operation_id,held.protocol_id,1,observed)<>'unverified' then
  raise exception 'Positive usage accepted before the actual server start';
 end if;
 if app_private.settle_coaching_free_allowance(held.operation_id,held.protocol_id,0,observed-interval '1 millisecond')<>'unverified' then
  raise exception 'An earlier zero-media observation was accepted';
 end if;
 if app_private.settle_coaching_free_allowance(held.operation_id,held.protocol_id,0,null)<>'unverified' then
  raise exception 'A missing delayed-provider close was accepted';
 end if;
 if app_private.settle_coaching_free_allowance(held.operation_id,held.protocol_id,0,observed)<>'settled' then
  raise exception 'A verified zero-media close in the starting millisecond was charged';
 end if;
 if app_private.settle_coaching_free_allowance(held.operation_id,held.protocol_id,0,observed)<>'replayed' then
  raise exception 'Zero-media precision settlement did not replay safely';
 end if;
 if (select verified_seconds from app_private.coaching_free_allowance_leases where operation_id=held.operation_id)<>0 then
  raise exception 'Zero-media normalization manufactured active seconds';
 end if;
 select * into balance from app_private.read_coaching_free_allowance();
 if balance.remaining_seconds<>2700 or balance.busy then
  raise exception 'Zero-media precision settlement failed to release the unused window: %',balance;
 end if;
end $$;
do $$ begin
 if (select reset_at-opened_at from app_private.coaching_free_allowance_window('2026-03-08 16:00Z','America/Toronto')) <> interval '23 hours' or
    (select reset_at-opened_at from app_private.coaching_free_allowance_window('2026-11-01 16:00Z','America/Toronto')) <> interval '25 hours' then
  raise exception 'Wrong reset window across Toronto daylight saving transitions';
 end if;
end $$;
reset role;
set role hh_app_backend;
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000005"}',false);
do $$
declare
 operation constant uuid := '20000000-0000-4000-8000-000000000005';
 protocol constant uuid := '30000000-0000-4000-8000-000000000005';
 delayed record;
begin
 select * into delayed from app_private.reserve_coaching_free_allowance(operation,protocol,300,335);
 if delayed.result <> 'reserved' or delayed.reserved_seconds <> 300 or delayed.remaining_seconds <> 2400 then
  raise exception 'Delayed credential reserved idle time as active minutes: %', delayed;
 end if;
 if (select expires_at-started_at from app_private.coaching_free_allowance_leases where operation_id=operation) <> interval '635 seconds' then
  raise exception 'Delayed credential did not block other sessions through the latest possible end';
 end if;
 if app_private.settle_coaching_free_allowance(operation,protocol,0) <> 'unverified' then
  raise exception 'An ordinary stop released a delayed provider credential';
 end if;
end $$;
reset role;
update app_private.coaching_free_allowance_leases
 set started_at=started_at-interval '700 seconds',expires_at=expires_at-interval '700 seconds'
 where operation_id='20000000-0000-4000-8000-000000000005';
set role hh_app_backend;
do $$
declare held record;
begin
 select * into held from app_private.coaching_free_allowance_leases;
 if app_private.settle_coaching_free_allowance(held.operation_id,held.protocol_id,50,held.expires_at+interval '1 second') <> 'unverified' then
  raise exception 'A provider observation outside the reservation was accepted';
 end if;
 if app_private.settle_coaching_free_allowance(held.operation_id,held.protocol_id,50,held.started_at+interval '370 seconds') <> 'settled' then
  raise exception 'A verified provider history receipt did not settle';
 end if;
 if (select remaining_seconds from app_private.read_coaching_free_allowance()) <> 2650 then
  raise exception 'A verified provider history receipt did not release unused time';
 end if;
end $$;
reset role;
do $$ begin
 if has_function_privilege('authenticated','app_private.reserve_coaching_free_allowance(uuid,uuid,integer)','EXECUTE') or
    has_function_privilege('authenticated','app_private.export_coaching_free_allowance()','EXECUTE') or
    has_function_privilege('anon','app_private.export_coaching_free_allowance()','EXECUTE') or
    has_table_privilege('anon','app_private.coaching_free_allowance_leases','SELECT') then
  raise exception 'Coaching allowance leaked to public roles';
 end if;
end $$;
delete from app.accounts where id='10000000-0000-4000-8000-000000000002';
do $$ begin
 if exists(select 1 from app_private.coaching_free_allowance_leases where account_id='10000000-0000-4000-8000-000000000002') then
  raise exception 'Account removal did not erase allowance records';
 end if;
end $$;
