-- Apply only after checkout schema review. No sale or grant is created here.
alter table app_private.course_purchase_orders
 drop constraint course_purchase_orders_currency_check,
 add constraint course_purchase_orders_currency_check check (
   (currency = 'EUR' and not (items @> '[{"id":"personal-boundaries-v1"}]'::jsonb))
   or (currency = 'USD' and total_minor = 2000
       and items = '[{"id":"personal-boundaries-v1","amountMinor":2000}]'::jsonb)
 );
