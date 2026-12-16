-- PROPOSAL ONLY. Apply only through reviewed migration with PG17/RLS tests.
-- One shared video-credit ledger; paid funds never consume welcome/monthly XP.
begin;
create table app_private.coach_video_credit_purchases (
 id uuid primary key, account_id uuid not null references app.accounts(id) on delete cascade,
 operation_id uuid not null, pack text not null check(pack in ('mini','standard','premium')),
 credits integer not null, cad_minor integer not null, locale text not null check(locale in ('ru','en','es')),
 status text not null default 'pending' check(status in ('pending','checkout_ready','paid','refunded')),
 environment text not null check(environment in ('production','sandbox')),
 square_order_id text unique, square_link_id text unique, square_payment_id text unique, checkout_url text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(account_id,operation_id), unique(account_id,id),
 check ((pack='mini' and credits=300 and cad_minor=699) or (pack='standard' and credits=650 and cad_minor=1399) or (pack='premium' and credits=1400 and cad_minor=2799)),
 check ((status='pending' and square_order_id is null and square_link_id is null and square_payment_id is null and checkout_url is null)
  or (status='checkout_ready' and square_order_id is not null and square_link_id is not null and checkout_url is not null and square_payment_id is null)
  or (status in ('paid','refunded') and square_order_id is not null and square_payment_id is not null))
);
alter table app_private.video_credit_grants add column coach_purchase_id uuid;
alter table app_private.video_credit_grants add constraint coach_credit_purchase_owner_fk foreign key(account_id,coach_purchase_id) references app_private.coach_video_credit_purchases(account_id,id);
alter table app_private.video_credit_grants add constraint coach_credit_purchase_once unique(coach_purchase_id);
alter table app_private.video_credit_grants drop constraint video_credit_grants_kind_check;
alter table app_private.video_credit_grants add constraint video_credit_grants_kind_check check(kind in ('starter','monthly','paid'));
alter table app_private.video_credit_grants drop constraint video_credit_grant_fixed;
alter table app_private.video_credit_grants add constraint video_credit_grant_fixed check(
 (kind='starter' and grant_key='starter' and credits in (1300,1900) and period_start is null and coach_purchase_id is null)
 or (kind='monthly' and period_start is not null and credits=300 and grant_key='monthly:'||to_char(period_start::timestamptz,'YYYY-MM') and coach_purchase_id is null)
 or (kind='paid' and period_start is null and credits in (300,650,1400) and coach_purchase_id is not null and grant_key='coach-pack:'||coach_purchase_id::text));
alter table app_private.video_credit_charges add column paid_used integer not null default 0 check(paid_used>=0);
alter table app_private.video_credit_charges drop constraint hh_xp_v2_charge_amount_check;
alter table app_private.video_credit_charges add constraint hh_xp_v2_charge_amount_check check(credits in (10,15,30,250,500,750,1000));
alter table app_private.video_credit_charges drop constraint hh_xp_v2_sku_price_check;
alter table app_private.video_credit_charges add constraint hh_xp_v2_sku_price_check check(
 (sku is null and credits=10 and price_version='legacy-v1' and paid_used=0) or
 (sku='basic' and credits=250 and price_version='xp-v2-20261121' and paid_used=0) or
 (sku='live_gift' and credits=500 and price_version='xp-v2-20261121' and paid_used=0) or
 (sku='cinematic' and credits=750 and price_version='xp-v2-20261121' and paid_used=0) or
 (sku='cinematic_premium' and credits=1000 and price_version='xp-v2-20261121' and paid_used=0) or
 (sku='coach_reaction' and credits=15 and price_version='coach-video-v1' and paid_used=credits) or
 (sku='coach_support' and credits=30 and price_version='coach-video-v1' and paid_used=credits));
-- CHECK must not accept NULL through SQL three-valued logic.
alter table app_private.video_credit_charges add constraint coach_paid_sku_required check(paid_used=0 or (sku is not null and sku in ('coach_reaction','coach_support')));
alter table app_private.video_credit_charges drop constraint video_credit_spend_breakdown;
alter table app_private.video_credit_charges add constraint video_credit_spend_breakdown check(
 starter_used+monthly_used+paid_used=credits and ((monthly_used=0 and monthly_period is null) or (monthly_used>0 and monthly_period is not null)) and
 ((status='completed' and artifact_bytes>=1024) or (status<>'completed' and artifact_bytes is null)));
create table app_private.coach_video_orders (
 id uuid primary key, account_id uuid not null references app.accounts(id) on delete cascade,
 operation_id uuid not null, coach_id text not null, format text not null check(format in ('reaction','support')),
 topic text not null check(topic in ('rest','courage','celebrate')), locale text not null check(locale in ('ru','en','es')),
 credits integer not null check((format='reaction' and credits=15) or (format='support' and credits=30)),
 status text not null check(status in ('submitting','generating','review','archiving','ready','failed','unknown','deleting','deleted')),
 provider_id text unique, archive_token uuid, asset_sha256 text check(asset_sha256 ~ '^[a-f0-9]{64}$'), bytes integer check(bytes between 1024 and 12000000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(account_id,operation_id), foreign key(account_id,operation_id) references app_private.video_credit_charges(account_id,operation_id),
 check(status<>'ready' or (provider_id is not null and asset_sha256 is not null and bytes is not null)),
 check((asset_sha256 is null)=(bytes is null))
);
create index coach_video_order_owner_idx on app_private.coach_video_orders(account_id,created_at desc);
create index coach_video_order_state_idx on app_private.coach_video_orders(status,created_at);
alter table app_private.coach_video_credit_purchases enable row level security;
alter table app_private.coach_video_credit_purchases force row level security;
alter table app_private.coach_video_orders enable row level security;
alter table app_private.coach_video_orders force row level security;
revoke all on app_private.coach_video_credit_purchases,app_private.coach_video_orders from public,anon,authenticated,service_role,hh_app_inbox;
grant select,insert,update on app_private.coach_video_credit_purchases,app_private.coach_video_orders to hh_app_backend;
create policy coach_pack_owner_read on app_private.coach_video_credit_purchases for select to hh_app_backend using(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coach_pack_worker on app_private.coach_video_credit_purchases for all to hh_app_backend using(current_setting('hh.coach_video_worker',true)='verified') with check(current_setting('hh.coach_video_worker',true)='verified');
create policy coach_order_owner_read on app_private.coach_video_orders for select to hh_app_backend using(account_id=(select auth.uid()) and (select app_private.account_active()));
create policy coach_order_worker on app_private.coach_video_orders for all to hh_app_backend using(current_setting('hh.coach_video_worker',true)='verified') with check(current_setting('hh.coach_video_worker',true)='verified');
create policy coach_paid_grant_worker on app_private.video_credit_grants for insert to hh_app_backend with check(
 current_setting('hh.coach_video_worker',true)='verified' and kind='paid' and account_id=(select auth.uid()) and
 exists(select 1 from app_private.coach_video_credit_purchases p where p.id=coach_purchase_id and p.account_id=video_credit_grants.account_id and p.status='paid' and p.credits=video_credit_grants.credits));
-- Preserve original promo policies; only verified server path may create/settle paid charges.
create policy coach_charge_insert_guard on app_private.video_credit_charges as restrictive for insert to hh_app_backend with check(paid_used=0 or current_setting('hh.coach_video_worker',true)='verified');
create policy coach_charge_update_guard on app_private.video_credit_charges as restrictive for update to hh_app_backend using(paid_used=0 or current_setting('hh.coach_video_worker',true)='verified') with check(paid_used=0 or current_setting('hh.coach_video_worker',true)='verified');
-- Retain only deterministic private object coordinates for delayed deletion after
-- account cascade. No client text/provider URL. Never remove a live order object.
create table app_private.coach_video_cleanup (
 order_id uuid primary key, account_id uuid not null,
 not_before timestamptz not null default now()+interval '15 minutes',
 created_at timestamptz not null default now()
);
alter table app_private.coach_video_cleanup enable row level security;
alter table app_private.coach_video_cleanup force row level security;
revoke all on app_private.coach_video_cleanup from public,anon,authenticated,service_role,hh_app_inbox;
grant select,insert,delete on app_private.coach_video_cleanup to hh_app_backend;
create policy coach_cleanup_enqueue on app_private.coach_video_cleanup for insert to hh_app_backend with check(account_id=(select auth.uid()) or current_setting('hh.coach_video_worker',true)='verified');
create policy coach_cleanup_worker on app_private.coach_video_cleanup for all to hh_app_backend using(current_setting('hh.coach_video_worker',true)='verified') with check(current_setting('hh.coach_video_worker',true)='verified');
create function app_private.coach_video_enqueue_erasure() returns trigger language plpgsql security invoker set search_path='' as $coach_erasure$
begin
 insert into app_private.coach_video_cleanup(order_id,account_id) values(old.id,old.account_id) on conflict(order_id) do nothing;
 return old;
end $coach_erasure$;
create trigger coach_video_enqueue_erasure after delete on app_private.coach_video_orders for each row execute function app_private.coach_video_enqueue_erasure();
revoke execute on function app_private.coach_video_enqueue_erasure() from public,anon,authenticated;
grant execute on function app_private.coach_video_enqueue_erasure() to hh_app_backend;
-- Export metadata remains owner scoped even after feature/spend pause.
-- Existing account-scoped policies still apply to worker transactions, using owner from the saved job.
commit;
