alter table app_private.lukas_video_reservations
  add column simli_token_issued_at timestamptz,
  add column paired_voice_protocol_id uuid,
  add column client_stop_requested_at timestamptz,
  add constraint lukas_video_paired_voice_requires_issued_token check(
    (simli_token_issued_at is null or (target is not distinct from 'coach' and mint_attempted_at is not null
      and simli_token_issued_at between mint_attempted_at and issue_deadline))
    and (paired_voice_protocol_id is null or simli_token_issued_at is not null)
  );
grant update (simli_token_issued_at,paired_voice_protocol_id,client_stop_requested_at)
  on app_private.lukas_video_reservations to hh_app_backend;

-- Reconcile one expired Caesar hold and its own delayed-start allowance in
-- one transaction. The receipt comes only from the authenticated server's
-- Simli history adapter. Browser roles cannot execute this function.
create or replace function app_private.reconcile_expired_caesar_video(
  p_session uuid, p_video integer, p_provider integer, p_ended timestamptz
) returns boolean
language plpgsql security definer set search_path=pg_catalog
as $$
declare
  hold app_private.lukas_video_reservations%rowtype;
  checked_at timestamptz;
  over_budget boolean := false;
  video_charge integer;
  provider_charge integer;
begin
  if auth.uid() is null or app_private.account_active() is not true then
    raise exception 'Active coaching account required' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(740125, 5638);
  checked_at := clock_timestamp();
  select * into hold from app_private.lukas_video_reservations
    where session_id=p_session and target='coach' and state in ('reserved','uncertain')
      and latest_possible_end<=checked_at
    for update;
  if not found then return false; end if;

  if hold.mint_attempted_at is null then
    if p_video is not null or p_provider is not null or p_ended is not null then return false; end if;
    video_charge := 0;
    provider_charge := 0;
  else
    if p_video is null or p_provider is null or p_ended is null
      or p_video<0 or p_provider<p_video or p_ended<date_trunc('second',hold.mint_attempted_at)
      or p_ended>checked_at then return false;
    end if;
    over_budget := p_video>hold.video_reserved or p_provider>hold.provider_reserved or p_ended>hold.latest_possible_end;
    video_charge := least(p_video,hold.video_reserved);
    provider_charge := p_provider;
  end if;

  -- An attached direct voice credential has no trusted short-stop receipt.
  -- Retain the original shared allowance for both media until its natural end.
  if hold.actor_id is not null and not over_budget and hold.paired_voice_protocol_id is null then
    -- Keep the same account lock ordering as reservation and normal settlement.
    perform 1 from app.accounts where id=hold.actor_id for update;
    update app_private.coaching_free_allowance_leases as lease
      set verified_seconds=video_charge
      where lease.account_id=hold.actor_id and lease.operation_id=hold.session_id
        and lease.protocol_id=hold.session_id and lease.verified_seconds is null
        and lease.reserved_seconds=hold.video_reserved and lease.start_delay_seconds>0
        and lease.expires_at>=hold.latest_possible_end
        and (hold.mint_attempted_at is null or
          (p_ended between lease.started_at and lease.expires_at
           and video_charge<=ceil(extract(epoch from p_ended-lease.started_at))));
  end if;

  update app_private.lukas_video_reservations
    set state='settled',video_charged=video_charge,provider_charged=provider_charge,
      overrun=over_budget,settled_at=checked_at
    where session_id=hold.session_id;
  return true;
end
$$;

-- One trusted voice credential can use the active video session's account
-- allowance. No second allowance lease or provider retry is created here.
create function app_private.claim_caesar_paired_voice_window(p_actor uuid,p_session uuid,p_protocol uuid)
 returns table(reserved_at_ms bigint,expires_at_ms bigint)
 language plpgsql security invoker set search_path=pg_catalog
 as $$
 declare
  hold app_private.lukas_video_reservations%rowtype;
  now_ms bigint;
  end_ms bigint;
 begin
  if p_actor is null or p_actor is distinct from auth.uid() or p_protocol is null
     or p_session=p_protocol or app_private.account_active() is not true then return; end if;
  -- Hold the same locks in the same order as the Simli reservation path.
  perform pg_advisory_xact_lock(740125,5638);
  perform 1 from app.accounts where id=p_actor and status='active' for update;
  if not found then return; end if;
  select * into hold from app_private.lukas_video_reservations
   where session_id=p_session and actor_id=p_actor and target='coach' and state='uncertain'
    and simli_token_issued_at is not null and paired_voice_protocol_id is null
    and client_stop_requested_at is null
   for update;
  if not found then return; end if;
  if not exists(select 1 from app_private.coaching_free_allowance_leases allowance
    where allowance.account_id=p_actor and allowance.operation_id=p_session and allowance.protocol_id=p_session
      and allowance.verified_seconds is null and allowance.reserved_seconds=hold.video_reserved
      and allowance.expires_at>=hold.latest_possible_end) then return; end if;

  now_ms := floor(extract(epoch from clock_timestamp())*1000);
  end_ms := floor(extract(epoch from (hold.simli_token_issued_at+make_interval(secs=>hold.video_reserved)))*1000);
  if end_ms<=now_ms or end_ms-now_ms>300000 then return; end if;
  if exists(select 1 from app_private.clarity_live_credential_windows relay
    where relay.account_id=p_actor and
      least(relay.possible_expires_at_ms,coalesce(relay.provider_closed_at_ms,relay.possible_expires_at_ms))>now_ms) then return; end if;
  insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms)
    values(p_actor,end_ms)
    on conflict(account_id) do update set possible_expires_at_ms=excluded.possible_expires_at_ms
      where coaching_direct_live_windows.possible_expires_at_ms<=now_ms;
  if not found then return; end if;
  update app_private.lukas_video_reservations set paired_voice_protocol_id=p_protocol where session_id=p_session;
  return query select now_ms,end_ms;
 end
 $$;

revoke all on function app_private.claim_caesar_paired_voice_window(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function app_private.claim_caesar_paired_voice_window(uuid,uuid,uuid) to hh_app_backend;
