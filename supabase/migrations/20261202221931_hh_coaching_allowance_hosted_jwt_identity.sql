-- Repair hosted custom-role auth schema lookup; preserve exact auth.uid() claim semantics.
-- No additional privileges, no SECURITY DEFINER, no RLS change, no user data changes.
create or replace function app_private.coaching_free_allowance_timezone() returns text
 language sql stable set search_path=pg_catalog as $$
 select coalesce(quota.timezone,zone.name,'UTC')
  from app.accounts account
  left join app_private.coaching_free_allowance_accounts quota on quota.account_id=account.id
  left join pg_timezone_names zone on zone.name=account.timezone
  where account.id=(coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid) and app_private.account_active()
$$;

create or replace function app_private.coaching_free_allowance_snapshot(p_now timestamptz,p_timezone text)
 returns table(calendar_day date,remaining_seconds integer,reset_at timestamptz,busy boolean)
 language sql stable set search_path=pg_catalog as $$
 select w.calendar_day,
  greatest(0,2700-coalesce(usage.seconds,0))::integer,
  w.reset_at,usage.busy
 from app_private.coaching_free_allowance_window(p_now,p_timezone) w
 -- Legacy day claims and private/direct credential windows have no verified
 -- Gemini Live Free provenance. They retain their independent safety fences,
 -- but cannot consume or block this provider-specific daily allowance.
 cross join lateral (
  select sum(coalesce(l.verified_seconds,l.reserved_seconds)) as seconds,
   coalesce(bool_or(l.verified_seconds is null and l.expires_at>p_now),false) as busy
   from app_private.coaching_free_allowance_leases l
   where l.account_id=(coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid) and l.calendar_day=w.calendar_day
 ) usage
$$;

create or replace function app_private.export_coaching_free_allowance() returns jsonb
 language sql stable set search_path=pg_catalog as $$
 select jsonb_build_object(
  'timezone',(select a.timezone from app_private.coaching_free_allowance_accounts a where a.account_id=(coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid)),
  'reservations',coalesce((select jsonb_agg(jsonb_build_object(
   'protocolId',l.protocol_id,'calendarDay',l.calendar_day,
   'startedAt',l.started_at,'expiresAt',l.expires_at,
   'reservedSeconds',l.reserved_seconds,'verifiedSeconds',l.verified_seconds)
   order by l.started_at,l.operation_id)
   from app_private.coaching_free_allowance_leases l where l.account_id=(coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid)),'[]'::jsonb))
 where app_private.account_active()
$$;

create or replace function app_private.reserve_coaching_free_allowance(p_operation uuid,p_protocol uuid,p_max_seconds integer,p_start_delay_seconds integer)
 returns table(result text,reserved_seconds integer,remaining_seconds integer,expires_at timestamptz,reset_at timestamptz)
 language plpgsql set search_path=pg_catalog as $$
 declare
  owner_id uuid := (coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid);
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

create or replace function app_private.settle_coaching_free_allowance(p_operation uuid,p_protocol uuid,p_verified_seconds integer,p_observed_end timestamptz)
 returns text language plpgsql set search_path=pg_catalog as $$
 declare
  owner_id uuid := (coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))::uuid);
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
   measured_through:=p_observed_end;
   -- JavaScript receipts have millisecond precision. A trusted zero-media
   -- close in the exact starting millisecond represents zero elapsed time,
   -- not an earlier provider event. Never widen this for positive usage.
   if p_verified_seconds=0 and p_observed_end=date_trunc('milliseconds',previous.started_at) then
    measured_through:=previous.started_at;
   end if;
   if measured_through is null or measured_through<previous.started_at or
      measured_through>previous.expires_at or measured_through>now_at then return 'unverified'; end if;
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
