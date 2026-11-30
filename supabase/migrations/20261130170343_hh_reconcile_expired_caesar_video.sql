-- Older reservations without an explicit role remain operator-only.
alter table app_private.lukas_video_reservations
  add column target text check(target in ('coach','chatbot'));

-- Reconcile one expired Caesar hold and its own delayed-start allowance in
-- one transaction. The receipt comes only from the authenticated server's
-- Simli history adapter. Browser roles cannot execute this function.
create function app_private.reconcile_expired_caesar_video(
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

  if hold.actor_id is not null and not over_budget then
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

revoke all on function app_private.reconcile_expired_caesar_video(uuid,integer,integer,timestamptz)
  from public, anon, authenticated;
grant execute on function app_private.reconcile_expired_caesar_video(uuid,integer,integer,timestamptz) to hh_app_backend;
