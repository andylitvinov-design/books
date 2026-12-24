-- Owner-only durable opt-in; existing execution and PR completion ledgers remain authoritative.
create table if not exists business_brain.commander_codex_pr_control (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 revision bigint not null default 0 check (revision >= 0),
 updated_at timestamptz not null default now()
);
alter table business_brain.commander_codex_pr_control enable row level security;
revoke all on business_brain.commander_codex_pr_control from public, anon, authenticated;

create or replace function public.commander_codex_pr_control_v1(
 p_enabled boolean default null, p_revision bigint default null, p_history boolean default false
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
 uid uuid := auth.uid();
 writable boolean;
 state_row business_brain.commander_codex_pr_control%rowtype;
 conflict boolean := false;
 history jsonb := '[]'::jsonb;
begin
 select a.can_write into writable from business_brain.owner_access a
 where a.user_id=uid and a.can_read is true;
 if not found or uid is null then raise exception 'OWNER_SESSION_REQUIRED' using errcode='42501'; end if;
 if p_enabled is not null then
  if writable is not true then raise exception 'OWNER_WRITE_REQUIRED' using errcode='42501'; end if;
  if p_revision is null or p_revision < 0 then raise exception 'REVISION_REQUIRED' using errcode='22023'; end if;
  if p_revision=0 then
   insert into business_brain.commander_codex_pr_control(owner_id,enabled,revision)
   values(uid,p_enabled,1) on conflict(owner_id) do nothing returning * into state_row;
  else
   update business_brain.commander_codex_pr_control c
   set enabled=p_enabled, revision=c.revision+1, updated_at=clock_timestamp()
   where c.owner_id=uid and c.revision=p_revision returning * into state_row;
  end if;
  conflict := not found;
 end if;
 select * into state_row from business_brain.commander_codex_pr_control c where c.owner_id=uid;
 if p_history then
  select coalesce(jsonb_agg(to_jsonb(h) order by h."startedAt" desc,h."runId"),'[]'::jsonb) into history
  from (
   select r.run_id as "runId", (r.receipt->>'prNumber')::integer as "prNumber",
    r.executor_session_id as "taskId",r.started_at as "startedAt",r.updated_at as "updatedAt",
    case when m.merged_at is not null then 'MERGED'
      when r.status in ('FAILED','CANCELLED','BLOCKED') then r.status
      when r.receipt->>'stage' in ('RUNNING','PATCH_PUBLISHED','CI','MERGE_READY','CANCEL_PENDING') then r.receipt->>'stage'
      else 'STARTED' end as stage,
    m.merged_at as "mergedAt",m.observed_merge_sha as "mergeSha"
   from business_brain.commander_execution_runs r
   left join lateral (
    select c.merged_at,c.observed_merge_sha
    from business_brain.commander_pr_completions c
    where c.owner_id=uid
     and c.pr_number=case when r.receipt->>'prNumber' ~ '^[1-9][0-9]{0,7}$' then (r.receipt->>'prNumber')::integer end
     and c.state='MERGED' and c.merged_at>=r.started_at
     and c.observed_merge_sha ~ '^[0-9a-f]{40}$'
     and r.receipt->>'publishedHeadSha' ~ '^[0-9a-f]{40}$'
     and c.observed_head_sha=r.receipt->>'publishedHeadSha'
    order by c.merged_at desc limit 1
   ) m on true
   where r.owner_id=uid and r.executor='codex'
    and r.receipt->>'schema'='HH_CODEX_CLOUD_PR_RUN_V1'
    and r.receipt->>'repository'='andylitvinov-design/books'
    and r.receipt->>'provider'='CODEX_CLOUD'
    and r.receipt->'startedVerified'='true'::jsonb
    and r.receipt->>'prNumber' ~ '^[1-9][0-9]{0,7}$'
    and r.executor_session_id is not null and length(r.executor_session_id) between 1 and 256
    and r.started_at is not null and r.started_at<=clock_timestamp()
   order by r.started_at desc,r.run_id limit 100
  ) h;
 end if;
 return jsonb_build_object('schema','HH_CODEX_PR_CONTROL_V1',
  'enabled',coalesce(state_row.enabled,false),'revision',coalesce(state_row.revision,0),
  'updatedAt',state_row.updated_at,'canWrite',coalesce(writable,false),'conflict',conflict,
  'requestedModel','GPT-6.2 Sol','requestedEffort','Light',
  'observedAt',clock_timestamp(),'history',history,'historyLimit',100);
end;
$$;
revoke all on function public.commander_codex_pr_control_v1(boolean,bigint,boolean) from public, anon, authenticated;
grant execute on function public.commander_codex_pr_control_v1(boolean,bigint,boolean) to authenticated;
