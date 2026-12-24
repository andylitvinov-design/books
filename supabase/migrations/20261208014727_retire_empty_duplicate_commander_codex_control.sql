-- Retire only the empty duplicate control introduced by migration 20261208013325.
-- Canonical commander_codex_pr_control and all existing owner data stay untouched.
do $retire$
begin
 if to_regclass('business_brain.commander_codex_pr_control') is null then
  raise exception 'Canonical control must exist before retirement';
 end if;
 if to_regclass('business_brain.commander_codex_control') is null then return; end if;
 lock table business_brain.commander_codex_control in access exclusive mode;
 if exists (select 1 from business_brain.commander_codex_control) then
  raise exception 'Duplicate control is not empty; refuse destructive retirement';
 end if;
 drop table business_brain.commander_codex_control restrict;
end;
$retire$;
