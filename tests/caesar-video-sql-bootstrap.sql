-- Synthetic dependencies only, reused from the existing allowance acceptance.
-- This bootstrap is valid only in the fresh disposable Caesar SQL database.
\set ON_ERROR_STOP on
do $$ begin
 if current_database() <> 'hh_6022_simli_route_test' or to_regnamespace('app') is not null then
  raise exception 'Expected a fresh isolated Caesar SQL database';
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
create function app_private.account_active() returns boolean language sql stable as
 $$ select exists(select 1 from app.accounts where id=auth.uid() and status='active') $$;
grant usage on schema auth,app,app_private to hh_app_backend;
grant select,update on app.accounts to hh_app_backend;
create table app_private.my_coach_protocol_records(
 account_id uuid not null, protocol_id uuid not null, primary key(account_id,protocol_id)
);
