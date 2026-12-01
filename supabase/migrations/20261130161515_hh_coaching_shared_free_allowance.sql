-- Shared account allowance. Deploying the schema does not switch existing transports.
-- An adapter must enforce expires_at server-side and settle only after trusted termination.
create table app_private.coaching_free_allowance_accounts (
 account_id uuid primary key references app.accounts(id) on delete cascade,
 timezone text not null
);
create table app_private.coaching_free_allowance_leases (
 account_id uuid not null references app.accounts(id) on delete cascade,
 operation_id uuid not null,
 protocol_id uuid not null,
 calendar_day date not null,
 started_at timestamptz not null,
 expires_at timestamptz not null,
 reserved_seconds integer not null check(reserved_seconds between 1 and 2700),
 start_delay_seconds integer not null default 0 check(start_delay_seconds between 0 and 86399),
 verified_seconds integer check(verified_seconds between 0 and reserved_seconds),
 primary key(account_id,operation_id),
 check(expires_at=started_at+(reserved_seconds+start_delay_seconds)*interval '1 second')
);
create index coaching_free_allowance_by_day on app_private.coaching_free_allowance_leases(account_id,calendar_day);
create index coaching_free_allowance_open on app_private.coaching_free_allowance_leases(account_id,expires_at) where verified_seconds is null;

alter table app_private.coaching_free_allowance_accounts enable row level security;
alter table app_private.coaching_free_allowance_accounts force row level security;
alter table app_private.coaching_free_allowance_leases enable row level security;
alter table app_private.coaching_free_allowance_leases force row level security;
revoke all on app_private.coaching_free_allowance_accounts,app_private.coaching_free_allowance_leases from public,anon,authenticated;
grant select,insert on app_private.coaching_free_allowance_accounts,app_private.coaching_free_allowance_leases to hh_app_backend;
grant update(verified_seconds) on app_private.coaching_free_allowance_leases to hh_app_backend;
create policy coaching_free_allowance_account_select on app_private.coaching_free_allowance_accounts for select to hh_app_backend
 using(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coaching_free_allowance_account_insert on app_private.coaching_free_allowance_accounts for insert to hh_app_backend
 with check(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coaching_free_allowance_lease_select on app_private.coaching_free_allowance_leases for select to hh_app_backend
 using(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coaching_free_allowance_lease_insert on app_private.coaching_free_allowance_leases for insert to hh_app_backend
 with check(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coaching_free_allowance_lease_update on app_private.coaching_free_allowance_leases for update to hh_app_backend
 using(account_id=(select auth.uid()) and (select app_private.account_active()))
 with check(account_id=(select auth.uid()) and (select app_private.account_active()));

-- The allowance timezone starts at the persisted account zone and is pinned at
-- first reservation. Editing the general profile cannot create a new budget.
create function app_private.coaching_free_allowance_timezone() returns text
 language sql stable set search_path=pg_catalog as $$
 select coalesce(quota.timezone,zone.name,'UTC')
  from app.accounts account
  left join app_private.coaching_free_allowance_accounts quota on quota.account_id=account.id
  left join pg_timezone_names zone on zone.name=account.timezone
  where account.id=auth.uid() and app_private.account_active()
$$;

create function app_private.coaching_free_allowance_window(p_now timestamptz,p_timezone text)
 returns table(calendar_day date,opened_at timestamptz,reset_at timestamptz)
 language sql stable set search_path=pg_catalog as $$
 select day,day::timestamp at time zone p_timezone,(day+1)::timestamp at time zone p_timezone
 from (select (p_now at time zone p_timezone)::date as day) local_date
$$;

create function app_private.coaching_free_allowance_snapshot(p_now timestamptz,p_timezone text)
 returns table(calendar_day date,remaining_seconds integer,reset_at timestamptz,busy boolean)
 language sql stable set search_path=pg_catalog as $$
 select w.calendar_day,
  case when legacy.used or older_window.busy then 0
       else greatest(0,2700-coalesce(usage.seconds,0))::integer end,
  w.reset_at,older_window.busy or usage.busy
 from app_private.coaching_free_allowance_window(p_now,p_timezone) w
 cross join lateral (
  -- Legacy slots lack measured duration. Keep their whole overlapping UTC day
  -- unavailable, without rewriting history or granting unverifiable refunds.
  select exists(select 1 from app_private.coaching_free_session_days d
   where d.account_id=auth.uid()
     and d.calendar_day between (w.opened_at at time zone 'UTC')::date
      and ((w.reset_at-interval '1 microsecond') at time zone 'UTC')::date) as used
 ) legacy
 cross join lateral (
  select exists(select 1 from app_private.clarity_live_credential_windows c
   where c.account_id=auth.uid() and c.provider_closed_at_ms is null
     and c.possible_expires_at_ms>extract(epoch from p_now)*1000)
   or exists(select 1 from app_private.coaching_direct_live_windows c
   where c.account_id=auth.uid() and c.possible_expires_at_ms>extract(epoch from p_now)*1000) as busy
 ) older_window
 cross join lateral (
  select sum(coalesce(l.verified_seconds,l.reserved_seconds)) as seconds,
   coalesce(bool_or(l.verified_seconds is null and l.expires_at>p_now),false) as busy
   from app_private.coaching_free_allowance_leases l
   where l.account_id=auth.uid() and l.calendar_day=w.calendar_day
 ) usage
$$;

create function app_private.read_coaching_free_allowance()
 returns table(remaining_seconds integer,reset_at timestamptz,busy boolean)
 language sql set search_path=pg_catalog as $$
 select balance.remaining_seconds,balance.reset_at,balance.busy
 from app_private.coaching_free_allowance_timezone() zone(timezone)
 cross join lateral app_private.coaching_free_allowance_snapshot(statement_timestamp(),zone.timezone) balance
 where zone.timezone is not null
$$;

-- Privacy export is available independently of transport activation.
create function app_private.export_coaching_free_allowance() returns jsonb
 language sql stable set search_path=pg_catalog as $$
 select jsonb_build_object(
  'timezone',(select a.timezone from app_private.coaching_free_allowance_accounts a where a.account_id=auth.uid()),
  'reservations',coalesce((select jsonb_agg(jsonb_build_object(
   'protocolId',l.protocol_id,'calendarDay',l.calendar_day,
   'startedAt',l.started_at,'expiresAt',l.expires_at,
   'reservedSeconds',l.reserved_seconds,'verifiedSeconds',l.verified_seconds)
   order by l.started_at,l.operation_id)
   from app_private.coaching_free_allowance_leases l where l.account_id=auth.uid()),'[]'::jsonb))
 where app_private.account_active()
$$;

create function app_private.reserve_coaching_free_allowance(p_operation uuid,p_protocol uuid,p_max_seconds integer,p_start_delay_seconds integer)
 returns table(result text,reserved_seconds integer,remaining_seconds integer,expires_at timestamptz,reset_at timestamptz)
 language plpgsql set search_path=pg_catalog as $$
 declare
  owner_id uuid := auth.uid();
  now_at timestamptz;
  zone text;
  balance record;
  previous app_private.coaching_free_allowance_leases%rowtype;
  seconds integer;
  deadline timestamptz;
 begin
  if p_operation is null or p_protocol is null or p_max_seconds is null or p_max_seconds not between 1 and 2700
     or p_start_delay_seconds is null or p_start_delay_seconds not between 0 and 86399 then
   raise exception 'Invalid allowance reservation' using errcode='22023';
  end if;
  -- Use the account lock also used by the legacy credential and export paths.
  perform 1 from app.accounts a where a.id=owner_id for update;
  if not found or app_private.account_active() is not true then raise exception 'Active account required' using errcode='42501'; end if;
  now_at := clock_timestamp();
  zone := app_private.coaching_free_allowance_timezone();
  insert into app_private.coaching_free_allowance_accounts(account_id,timezone) values(owner_id,zone)
   on conflict(account_id) do nothing;
  select * into strict balance from app_private.coaching_free_allowance_snapshot(now_at,zone);
  select * into previous from app_private.coaching_free_allowance_leases l where l.account_id=owner_id and l.operation_id=p_operation;
  if found then
   if previous.protocol_id<>p_protocol then raise exception 'Mismatched allowance protocol' using errcode='22023'; end if;
   -- A replay returns the existing deadline and never authorizes a new mint.
   return query select (case when previous.verified_seconds is null and previous.expires_at>now_at then 'replayed' else 'closed' end),
    previous.reserved_seconds,balance.remaining_seconds,previous.expires_at,balance.reset_at;
   return;
  end if;
  -- A token that can connect late holds the account until its latest possible
  -- stop. Its issuance/connection window is not spendable active time.
  seconds := least(p_max_seconds,balance.remaining_seconds,
   floor(extract(epoch from balance.reset_at-now_at))::integer-p_start_delay_seconds);
  if balance.busy or seconds<=0 then
   return query select (case when balance.busy then 'busy' else 'exhausted' end),0,balance.remaining_seconds,null::timestamptz,balance.reset_at;
   return;
  end if;
  deadline := now_at+(seconds+p_start_delay_seconds)*interval '1 second';
  insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,start_delay_seconds)
   values(owner_id,p_operation,p_protocol,balance.calendar_day,now_at,deadline,seconds,p_start_delay_seconds);
  return query select 'reserved'::text,seconds,balance.remaining_seconds-seconds,deadline,balance.reset_at;
 end
$$;
create function app_private.reserve_coaching_free_allowance(p_operation uuid,p_protocol uuid,p_max_seconds integer)
 returns table(result text,reserved_seconds integer,remaining_seconds integer,expires_at timestamptz,reset_at timestamptz)
 language sql set search_path=pg_catalog as $$
 select * from app_private.reserve_coaching_free_allowance(p_operation,p_protocol,p_max_seconds,0)
$$;

-- Server adapter reports verified active seconds only after confirming media is
-- closed or that no provider credential was ever issued. Unknown/expired usage
-- costs the full reservation. Browser stop/client clocks cannot call this.
create function app_private.settle_coaching_free_allowance(p_operation uuid,p_protocol uuid,p_verified_seconds integer,p_observed_end timestamptz)
 returns text language plpgsql set search_path=pg_catalog as $$
 declare
  owner_id uuid := auth.uid();
  previous app_private.coaching_free_allowance_leases%rowtype;
  now_at timestamptz;
  measured_through timestamptz;
 begin
  if p_operation is null or p_protocol is null or p_verified_seconds is null or p_verified_seconds<0 then
   raise exception 'Invalid allowance settlement' using errcode='22023';
  end if;
  perform 1 from app.accounts a where a.id=owner_id for update;
  if not found or app_private.account_active() is not true then raise exception 'Active account required' using errcode='42501'; end if;
  select * into previous from app_private.coaching_free_allowance_leases l where l.account_id=owner_id and l.operation_id=p_operation;
  if not found then return 'missing'; end if;
  if previous.protocol_id<>p_protocol then raise exception 'Mismatched allowance protocol' using errcode='22023'; end if;
  if previous.verified_seconds is not null then
   if previous.verified_seconds<>p_verified_seconds then raise exception 'Mismatched prior settlement' using errcode='22023'; end if;
   return 'replayed';
  end if;
  now_at := clock_timestamp();
  if previous.start_delay_seconds>0 then
   -- Only final provider history can settle a delayed credential. Its
   -- provider-observed end must be inside the original hold, even if reported
   -- after expiry. The ordinary three-argument stop cannot settle this lease.
   if p_observed_end is null or p_observed_end<previous.started_at or
      p_observed_end>previous.expires_at or p_observed_end>now_at then return 'unverified'; end if;
   measured_through:=p_observed_end;
  else
   if p_observed_end is not null then return 'unverified'; end if;
   if now_at>=previous.expires_at then return 'expired'; end if;
   measured_through:=now_at;
  end if;
  if p_verified_seconds>previous.reserved_seconds or
    p_verified_seconds>ceil(extract(epoch from measured_through-previous.started_at)) then
   raise exception 'Reported seconds exceed server elapsed time' using errcode='22023';
  end if;
  update app_private.coaching_free_allowance_leases l set verified_seconds=p_verified_seconds
   where l.account_id=owner_id and l.operation_id=p_operation;
  return 'settled';
 end
$$;
create function app_private.settle_coaching_free_allowance(p_operation uuid,p_protocol uuid,p_verified_seconds integer)
 returns text language sql set search_path=pg_catalog as $$
 select app_private.settle_coaching_free_allowance(p_operation,p_protocol,p_verified_seconds,null)
$$;

revoke all on function app_private.coaching_free_allowance_timezone(),
 app_private.coaching_free_allowance_window(timestamptz,text),
 app_private.coaching_free_allowance_snapshot(timestamptz,text),
 app_private.read_coaching_free_allowance(),
 app_private.export_coaching_free_allowance(),
 app_private.reserve_coaching_free_allowance(uuid,uuid,integer),
 app_private.reserve_coaching_free_allowance(uuid,uuid,integer,integer),
 app_private.settle_coaching_free_allowance(uuid,uuid,integer),
 app_private.settle_coaching_free_allowance(uuid,uuid,integer,timestamptz) from public,anon,authenticated;
grant execute on function app_private.coaching_free_allowance_timezone(),
 app_private.coaching_free_allowance_window(timestamptz,text),
 app_private.coaching_free_allowance_snapshot(timestamptz,text),
 app_private.read_coaching_free_allowance(),
 app_private.export_coaching_free_allowance(),
 app_private.reserve_coaching_free_allowance(uuid,uuid,integer),
 app_private.reserve_coaching_free_allowance(uuid,uuid,integer,integer),
 app_private.settle_coaching_free_allowance(uuid,uuid,integer),
 app_private.settle_coaching_free_allowance(uuid,uuid,integer,timestamptz) to hh_app_backend;
