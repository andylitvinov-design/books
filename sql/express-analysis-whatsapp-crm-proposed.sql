-- Review-only SQL, NOT a tracked or applied migration. First rehearse in isolated PostgreSQL 17.
begin;
alter table app.public_service_enquiries add column whatsapp_thread_id uuid references app.crm_msg_threads(id) on delete set null;
alter table app.public_service_enquiries add constraint hh_public_enquiry_whatsapp_thread_check check (
 whatsapp_thread_id is null or (contact_channel is not distinct from 'whatsapp' and telegram_thread_id is null)
);
grant select(whatsapp_thread_id),insert(whatsapp_thread_id) on app.public_service_enquiries to hh_app_backend;

-- Exact signed Meta link belonging to auth.uid(); no caller-supplied owner,
-- contact, peer or thread. Only an active approved practitioner, official
-- connected account, unblocked consented peer and recent inbound thread qualify.
create or replace function app_private.hh_express_whatsapp_self_thread_v1(p_business_hash text,p_lock boolean)
returns table(ready boolean,thread_id uuid,owner_id uuid,contact_id uuid)
language plpgsql security definer set search_path=''
as $$
declare v_client uuid:=auth.uid(); v_owner uuid; v_account uuid; v_peer text; v_thread uuid; v_contact uuid;
begin
 if v_client is null or not app_private.session_active() or p_business_hash is null or
    p_business_hash !~ '^[a-f0-9]{64}$' or p_lock is null then return;end if;
 select a.id,a.owner_id into v_account,v_owner
 from app.crm_msg_accounts a
 join app.accounts o on o.id=a.owner_id and o.status='active' and o.onboarding_state='active'
 join app.practitioners p on p.trusted_auth_user_id=a.owner_id and p.id='246aa1a3-a371-5a83-9f4b-cd23ff027a76'::uuid
 where a.channel='whatsapp' and a.external_hash=p_business_hash and a.enabled and p.active
   and p.status in ('approved','submitted','changes_requested') and p.public_profile<>'{}'::jsonb;
 if v_account is null then return query select false,null::uuid,null::uuid,null::uuid;return;end if;
 select l.user_hash into v_peer from app_private.crm_google_whatsapp_links l
 where l.account_id=v_client and l.crm_owner_id=v_owner and l.business_hash=p_business_hash
   and l.notice_version='hh-whatsapp-account-link-v1';
 if v_peer is null then return query select true,null::uuid,null::uuid,null::uuid;return;end if;
 if p_lock then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_business_hash||':'||v_peer,0));
  perform 1 from app_private.crm_google_whatsapp_links l where l.account_id=v_client
   and l.crm_owner_id=v_owner and l.business_hash=p_business_hash and l.user_hash=v_peer
   and l.notice_version='hh-whatsapp-account-link-v1' for share;
  if not found then return query select true,null::uuid,null::uuid,null::uuid;return;end if;
 end if;
 select t.id,t.contact_id into v_thread,v_contact
 from app_private.crm_google_whatsapp_links l
 join app.crm_msg_threads t on t.owner_id=l.crm_owner_id and t.account_id=v_account and t.user_hash=l.user_hash
 join app.crm_contacts c on c.id=t.contact_id and c.owner_id=t.owner_id
 join app.accounts client on client.id=l.account_id and client.status='active' and client.onboarding_state='active'
 join app.crm_msg_accounts a on a.id=t.account_id and a.owner_id=t.owner_id and a.channel='whatsapp' and a.external_hash=l.business_hash and a.enabled
 join app.accounts master on master.id=a.owner_id and master.status='active' and master.onboarding_state='active'
 join app.practitioners p on p.trusted_auth_user_id=master.id and p.id='246aa1a3-a371-5a83-9f4b-cd23ff027a76'::uuid and p.active
   and p.status in ('approved','submitted','changes_requested') and p.public_profile<>'{}'::jsonb
 join app_private.crm_wa_diagnostic_sessions s on s.business_hash=l.business_hash and s.user_hash=l.user_hash and s.stage='done' and s.consent_at is not null
 where l.account_id=v_client and l.crm_owner_id=v_owner and l.business_hash=p_business_hash and l.user_hash=v_peer
   and l.notice_version='hh-whatsapp-account-link-v1' and not t.suppressed and not c.suppressed and c.lifecycle<>'archived'
   and t.last_inbound_at between pg_catalog.now()-interval '23 hours' and pg_catalog.now()
   and not exists(select 1 from app_private.crm_wa_diagnostic_sessions s
     where s.business_hash=l.business_hash and s.user_hash=l.user_hash and s.stage='stopped')
 for share of l,t,c,a,master,p,s;
 if v_thread is null then return query select true,null::uuid,null::uuid,null::uuid;return;end if;
 return query select true,v_thread,v_owner,v_contact;
end;
$$;
revoke all on function app_private.hh_express_whatsapp_self_thread_v1(text,boolean) from public,anon,authenticated,service_role,hh_app_inbox,hh_crm_backend;
grant execute on function app_private.hh_express_whatsapp_self_thread_v1(text,boolean) to hh_app_backend;

create or replace function app_private.hh_express_whatsapp_enquiry_thread_allowed_v1(p_thread uuid,p_practitioner uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_hash text; v_result record;
begin
 if auth.uid() is null or not app_private.session_active() or p_thread is null or
 p_practitioner is distinct from '246aa1a3-a371-5a83-9f4b-cd23ff027a76'::uuid then return false;end if;
 select l.business_hash into v_hash from app_private.crm_google_whatsapp_links l where l.account_id=auth.uid();
 if v_hash is null then return false;end if;
 select * into v_result from app_private.hh_express_whatsapp_self_thread_v1(v_hash,false);
 return coalesce(v_result.ready and v_result.thread_id=p_thread,false);
end;
$$;
revoke all on function app_private.hh_express_whatsapp_enquiry_thread_allowed_v1(uuid,uuid) from public,anon,authenticated,service_role,hh_app_inbox,hh_crm_backend;
grant execute on function app_private.hh_express_whatsapp_enquiry_thread_allowed_v1(uuid,uuid) to hh_app_backend;
create policy hh_express_whatsapp_enquiry_thread_guard_v1 on app.public_service_enquiries as restrictive for insert to hh_app_backend
with check(whatsapp_thread_id is null or (
 contact_channel='whatsapp' and telegram_thread_id is null and
 source_path in ('/ru/services/free-situation-review','/en/services/free-situation-review','/es/services/free-situation-review') and
 app_private.hh_express_whatsapp_enquiry_thread_allowed_v1(whatsapp_thread_id,recipient_practitioner_id)
));

-- Only the signed Meta inbox may prove the peer. A consent phrase alone is
-- not proof of identity. The caller already holds the business/peer lock.
create or replace function app_private.hh_express_whatsapp_peer_verified_v1(p_business_hash text,p_peer_hash text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_business_hash is null or p_peer_hash is null or
    p_business_hash !~ '^[a-f0-9]{64}$' or p_peer_hash !~ '^[a-f0-9]{64}$' then return false;end if;
 perform 1
 from app_private.crm_google_whatsapp_links l
 join app.accounts client on client.id=l.account_id and client.status='active' and client.onboarding_state='active'
 join app.crm_msg_accounts a on a.owner_id=l.crm_owner_id and a.channel='whatsapp' and a.external_hash=l.business_hash and a.enabled
 join app.accounts master on master.id=a.owner_id and master.status='active' and master.onboarding_state='active'
 join app.practitioners p on p.trusted_auth_user_id=master.id and p.id='246aa1a3-a371-5a83-9f4b-cd23ff027a76'::uuid and p.active
   and p.status in ('approved','submitted','changes_requested') and p.public_profile<>'{}'::jsonb
 join app.crm_msg_threads t on t.owner_id=a.owner_id and t.account_id=a.id and t.user_hash=l.user_hash
 join app.crm_contacts c on c.id=t.contact_id and c.owner_id=t.owner_id
 where l.business_hash=p_business_hash and l.user_hash=p_peer_hash
   and l.notice_version='hh-whatsapp-account-link-v1' and not t.suppressed and not c.suppressed and c.lifecycle<>'archived'
   and not exists(select 1 from app_private.crm_wa_diagnostic_sessions s
     where s.business_hash=l.business_hash and s.user_hash=l.user_hash and s.stage='stopped')
 for share of l,t,c,a,master,p;
 return found;
end;
$$;
revoke all on function app_private.hh_express_whatsapp_peer_verified_v1(text,text)
 from public,anon,authenticated,service_role,hh_app_backend,hh_crm_backend;
grant execute on function app_private.hh_express_whatsapp_peer_verified_v1(text,text) to hh_app_inbox;


-- One immutable, narrow receipt for the already stored inbound CRM item.
-- Separate typed attachment receipts; private storage remains independent of this proof.
create table app_private.express_analysis_drawing_receipts (
 message_id uuid primary key references app.crm_msg_items(id) on delete cascade,
 enquiry_id uuid not null references app.public_service_enquiries(id) on delete cascade,
 media_kind text not null default 'drawing' check(media_kind in ('drawing','portrait')),
 created_at timestamptz not null default now()
);
create index express_analysis_drawing_receipts_enquiry on app_private.express_analysis_drawing_receipts(enquiry_id);
alter table app_private.express_analysis_drawing_receipts enable row level security;
alter table app_private.express_analysis_drawing_receipts force row level security;
revoke all on app_private.express_analysis_drawing_receipts
 from public,anon,authenticated,service_role,hh_app_backend,hh_app_inbox,hh_crm_backend;

-- This internal resolver never accepts a client-provided account or owner ID.
-- It is used only inside the verified webhook transaction under the peer lock.
create function app_private.hh_express_analysis_drawing_target_v1(
 p_channel text,p_business text,p_peer text,p_reference text,p_sent_at timestamptz
)
returns table(enquiry_id uuid,thread_id uuid,locale text,enquiry_created_at timestamptz)
language plpgsql security definer set search_path='' as $ea$
declare v_client uuid;v_thread uuid;v_owner uuid;
begin
 if p_channel is null or p_channel not in ('telegram','whatsapp') or
    p_business is null or p_business !~ '^[a-f0-9]{64}$' or
    p_peer is null or p_peer !~ '^[a-f0-9]{64}$' or
    p_reference is null or p_reference !~ '^HH-[A-F0-9]{12}$' or
    p_sent_at is null or p_sent_at<pg_catalog.now()-interval '10 minutes' or
    p_sent_at>pg_catalog.now()+interval '1 minute' then return;end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_business||':'||p_peer,0));
 if p_channel='telegram' then
  select l.account_id,t.id,t.owner_id into v_client,v_thread,v_owner
  from app_private.crm_google_telegram_links l
  join app_private.notification_telegram_links n on n.account_id=l.account_id and n.chat_hash=l.chat_hash
  join app.accounts member on member.id=l.account_id and member.status='active' and member.onboarding_state='active'
  join app.accounts master on master.id=l.crm_owner_id and master.status='active' and master.onboarding_state='active'
  join app.crm_msg_accounts a on a.owner_id=l.crm_owner_id and a.channel='telegram' and a.external_hash=l.crm_bot_hash and a.enabled
  join app.crm_msg_threads t on t.account_id=a.id and t.owner_id=a.owner_id and t.user_hash=l.crm_user_hash
  join app.crm_contacts c on c.id=t.contact_id and c.owner_id=t.owner_id
  join app_private.crm_tg_diagnostic_sessions s on s.business_hash=l.crm_bot_hash and s.user_hash=l.crm_user_hash
   and s.consent_at is not null and s.stage<>'stopped'
  join app.practitioners p on p.trusted_auth_user_id=master.id and p.id='246aa1a3-a371-5a83-9f4b-cd23ff027a76'::uuid
   and p.active and p.status in ('approved','submitted','changes_requested') and p.public_profile<>'{}'::jsonb
  where l.crm_bot_hash=p_business and l.crm_user_hash=p_peer and l.notice_version='hh-telegram-google-crm-link-v1'
    and not t.suppressed and not c.suppressed and c.lifecycle<>'archived'
    and not exists(select 1 from app_private.crm_tg_companion_sessions x
     where x.business_hash=p_business and x.user_hash=p_peer and x.stopped_at is not null)
  for share of l,n,a,t,c,s,p;
 else
  if not app_private.hh_express_whatsapp_peer_verified_v1(p_business,p_peer) then return;end if;
  select l.account_id,t.id,t.owner_id into v_client,v_thread,v_owner
  from app_private.crm_google_whatsapp_links l
  join app.crm_msg_accounts a on a.owner_id=l.crm_owner_id and a.channel='whatsapp' and a.external_hash=l.business_hash and a.enabled
  join app.crm_msg_threads t on t.account_id=a.id and t.owner_id=a.owner_id and t.user_hash=l.user_hash and not t.suppressed
  join app_private.crm_wa_diagnostic_sessions s on s.business_hash=l.business_hash and s.user_hash=l.user_hash
   and s.stage='done' and s.consent_at is not null
  where l.business_hash=p_business and l.user_hash=p_peer
  for share of l,a,t,s;
 end if;
 if v_client is null or v_thread is null or v_owner is null then return;end if;
 return query
 select e.id,v_thread,e.locale,e.created_at
 from app.public_service_enquiries e
 join app_private.free_express_account_links el on el.enquiry_id=e.id and el.account_id=v_client
  and el.recipient_practitioner_id=e.recipient_practitioner_id and el.reference_code=e.reference_code and el.locale=e.locale
 join app.practitioners p on p.id=e.recipient_practitioner_id and p.trusted_auth_user_id=v_owner and p.active
 where e.recipient_practitioner_id='246aa1a3-a371-5a83-9f4b-cd23ff027a76'::uuid
   and e.reference_code=p_reference and e.operation_id=e.id
   and e.contact_channel=p_channel
   and ((p_channel='telegram' and e.telegram_thread_id=v_thread and e.whatsapp_thread_id is null) or
        (p_channel='whatsapp' and e.whatsapp_thread_id=v_thread and e.telegram_thread_id is null))
   and e.source_path='/'||e.locale||'/services/free-situation-review'
   and e.service_title=case e.locale when 'ru' then 'Бесплатная личная экспресс-диагностика'
     when 'en' then 'Free personal express review' when 'es' then 'Revisión personal exprés gratuita' end
   and e.status in ('requested','contacted') and e.created_at<=p_sent_at+interval '1 second'
 for share of e,el,p;
end;
$ea$;
revoke all on function app_private.hh_express_analysis_drawing_target_v1(text,text,text,text,timestamptz)
 from public,anon,authenticated,service_role,hh_app_backend,hh_crm_backend;
grant execute on function app_private.hh_express_analysis_drawing_target_v1(text,text,text,text,timestamptz) to hh_app_inbox;

-- Re-read the newly saved CRM item inside the SAME transaction. A replay may
-- acknowledge only an already-bound receipt, never promote a neutral receipt
-- to a drawing. The provider hash and CRM message ID are server-derived.
create function app_private.hh_express_analysis_drawing_bind_v1(
 p_channel text,p_business text,p_peer text,p_reference text,p_sent_at timestamptz,
 p_provider_hash text,p_new_message uuid,p_kind text default 'drawing'
)
returns boolean language plpgsql security definer set search_path='' as $ea$
declare v_target record;v_message uuid;
begin
 if p_provider_hash is null or p_provider_hash !~ '^[a-f0-9]{64}$' or p_kind is null or p_kind not in ('drawing','portrait') then return false;end if;
 select * into v_target from app_private.hh_express_analysis_drawing_target_v1(p_channel,p_business,p_peer,p_reference,p_sent_at);
 if not found then return false;end if;
 select i.id into v_message from app.crm_msg_items i
 where i.thread_id=v_target.thread_id and i.provider_hash=p_provider_hash and i.direction='in' and i.status='received'
   and (p_new_message is null or i.id=p_new_message)
 for share;
 if v_message is null then return false;end if;
 if p_new_message is not null then
  insert into app_private.express_analysis_drawing_receipts(message_id,enquiry_id,media_kind)
   values(v_message,v_target.enquiry_id,p_kind) on conflict(message_id) do nothing;
 end if;
 return exists(select 1 from app_private.express_analysis_drawing_receipts r
   where r.message_id=v_message and r.enquiry_id=v_target.enquiry_id and r.media_kind=p_kind);
end;
$ea$;
revoke all on function app_private.hh_express_analysis_drawing_bind_v1(text,text,text,text,timestamptz,text,uuid,text)
 from public,anon,authenticated,service_role,hh_app_backend,hh_crm_backend;
grant execute on function app_private.hh_express_analysis_drawing_bind_v1(text,text,text,text,timestamptz,text,uuid,text) to hh_app_inbox;

-- Only the linked signed-in client sees a coarse receipt; never media IDs,
-- provider hashes, another client's request, or the practitioner's inbox.
create function app_private.hh_express_analysis_drawing_received_v1(p_enquiry uuid,p_kind text default 'drawing')
returns boolean language sql stable security definer set search_path='' as $ea$
 select coalesce(auth.uid() is not null and app_private.session_active() and exists(
  select 1 from app_private.free_express_account_links l
  join app_private.express_analysis_drawing_receipts r on r.enquiry_id=l.enquiry_id
  where l.account_id=auth.uid() and l.enquiry_id=p_enquiry and r.media_kind=p_kind
 ),false)
$ea$;
revoke all on function app_private.hh_express_analysis_drawing_received_v1(uuid,text)
 from public,anon,authenticated,service_role,hh_app_inbox,hh_crm_backend;
grant execute on function app_private.hh_express_analysis_drawing_received_v1(uuid,text) to hh_app_backend;

commit;
