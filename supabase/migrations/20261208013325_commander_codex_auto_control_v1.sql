-- Existing Commander private schema: fail-closed owner control, no queue or provider.
create table business_brain.commander_codex_control (
 owner_id uuid primary key references business_brain.owner_access(user_id) on delete cascade,
 enabled boolean not null default false,
 revision bigint not null default 1 check (revision between 1 and 9007199254740990),
 updated_at timestamptz not null default now()
);
alter table business_brain.commander_codex_control enable row level security;
revoke all on table business_brain.commander_codex_control from public, anon, authenticated;
comment on table business_brain.commander_codex_control is 'Owner-only Codex PR auto-processing switch. Absent row means OFF. Writes require authenticated owner and revision CAS.';
