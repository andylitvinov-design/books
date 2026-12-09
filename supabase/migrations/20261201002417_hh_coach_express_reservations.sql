-- Existing lifetime claims have no lease and remain permanently consumed.
alter table app_private.coach_express_claims
  add column reservation_id uuid,
  add column reserved_until timestamptz,
  add constraint coach_express_claims_reservation_pair
    check ((reservation_id is null) = (reserved_until is null));

grant update(reservation_id,reserved_until) on app_private.coach_express_claims to hh_app_backend;
create policy coach_express_pending_owner_update on app_private.coach_express_claims
  for update to hh_app_backend
  using (account_id=(select auth.uid()) and (select app_private.account_active()) and reservation_id is not null)
  with check (account_id=(select auth.uid()) and (select app_private.account_active()));
