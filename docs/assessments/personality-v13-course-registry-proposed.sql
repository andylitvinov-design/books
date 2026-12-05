-- REVIEW-ONLY proposed additive SQL, not an automatically applied migration.
-- Generated from lib/app/personality-assessment-v13.mjs. No client rows or question text copied.
-- Run on an isolated database, verify existing policies/deletion flow, then create an actual migration through the repo's reviewed release path.
begin;
create table app_private.assessment_course_releases (
 release_id text primary key,
 state text not null check(state in ('preview','active','retired')),
 created_at timestamptz not null default now(),
 check(length(trim(release_id))>0)
);
create table app_private.assessment_course_slots (
 release_id text not null references app_private.assessment_course_releases(release_id),
 slot_id text not null,
 definition_key text not null,
 module_number smallint not null check(module_number between 1 and 4),
 lesson_number smallint not null check(lesson_number between 1 and 16),
 position smallint not null check(position > 0),
 expected_question_count integer not null check(expected_question_count > 0),
 registry_state text not null check(registry_state in ('registered-reference','source-review','external-review','candidate-existing','candidate-external')),
 provisional boolean not null,
 source_url text,
 primary key(release_id,slot_id),
 unique(release_id,slot_id,definition_key),
 unique(release_id,lesson_number,position),
 check(module_number = ((lesson_number-1)/4)+1)
);
create table app_private.assessment_course_slot_versions (
 release_id text not null,
 slot_id text not null,
 definition_key text not null,
 definition_id uuid not null references app.assessment_versions(id),
 instrument_locale text not null check(instrument_locale in ('en','ru','es')),
 definition_version text not null,
 translation_version text not null,
 scoring_version text not null,
 content_hash text not null check(content_hash ~ '^sha256:[a-f0-9]{64}$'),
 question_count integer not null check(question_count > 0),
 admitted boolean not null default false,
 review_ref text,
 primary key(release_id,slot_id,definition_id),
 unique(release_id,slot_id,instrument_locale),
 foreign key(release_id,slot_id,definition_key) references app_private.assessment_course_slots(release_id,slot_id,definition_key),
 check(not admitted or (review_ref is not null and length(trim(review_ref))>0))
);
-- Account-scoped course enrollment. No direct browser or guest writes.
-- Consent event must be verified by the authenticated server; the trigger below checks owner and acceptance as defense in depth.
create table app_private.assessment_course_attempts (
 id uuid primary key default gen_random_uuid(),
 release_id text not null references app_private.assessment_course_releases(release_id),
 account_id uuid not null references app.accounts(id) on delete cascade,
 consent_event_id uuid not null references app.consent_events(id) on delete cascade,
 operation_id uuid not null,
 state text not null default 'in_progress' check(state in ('in_progress','completed','discarded')),
 started_at timestamptz not null default now(),
 completed_at timestamptz,
 unique(id,release_id,account_id),
 unique(account_id,release_id,operation_id),
 check((state='completed')=(completed_at is not null))
);
create function app_private.check_assessment_course_consent() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 if tg_op='UPDATE' then
   if (old.id,old.release_id,old.account_id,old.operation_id) is distinct from
      (new.id,new.release_id,new.account_id,new.operation_id) then
     raise exception 'COURSE_ATTEMPT_IDENTITY_IMMUTABLE';
   end if;
 elsif not exists(select 1 from app_private.assessment_course_releases r where r.release_id=new.release_id and r.state='active') then
   raise exception 'COURSE_RELEASE_NOT_ACTIVE';
 end if;
 if not exists (select 1 from app.consent_events c where c.id=new.consent_event_id
   and c.account_id=new.account_id and c.accepted and c.purpose='necessary_app_processing') then
   raise exception 'COURSE_CONSENT_INVALID';
 end if;
 return new;
end $$;
revoke all on function app_private.check_assessment_course_consent() from public, anon, authenticated;
create trigger assessment_course_consent_check before insert or update of id,release_id,account_id,operation_id,consent_event_id
 on app_private.assessment_course_attempts for each row execute function app_private.check_assessment_course_consent();
-- Retests are distinct canonical assessment_runs; no duplicate answers/scores or overwriting old runs.
create table app_private.assessment_course_run_links (
 attempt_id uuid not null,
 release_id text not null,
 account_id uuid not null,
 slot_id text not null,
 definition_id uuid not null,
 run_id uuid not null,
 measurement_role text not null check(measurement_role in ('baseline','lesson','retest')),
 linked_at timestamptz not null default now(),
 primary key(attempt_id,slot_id,run_id),
 foreign key(attempt_id,release_id,account_id) references app_private.assessment_course_attempts(id,release_id,account_id) on delete cascade,
 foreign key(release_id,slot_id,definition_id) references app_private.assessment_course_slot_versions(release_id,slot_id,definition_id),
 foreign key(run_id,definition_id,account_id) references app.assessment_runs(id,assessment_version_id,account_id) on delete cascade
);
-- Withdrawal/retirement blocks new links without invalidating or deleting historical measurements.
create function app_private.check_assessment_course_run_admission() returns trigger
language plpgsql security invoker set search_path = '' as $
begin
 if tg_op='UPDATE' then
   raise exception 'COURSE_RUN_LINK_IMMUTABLE';
 end if;
 if not exists (
   select 1 from app_private.assessment_course_releases r
   join app_private.assessment_course_slot_versions v on v.release_id=r.release_id
   join app_private.assessment_course_attempts a on a.release_id=r.release_id
   join app.assessment_versions d on d.id=v.definition_id
   where r.release_id=new.release_id and r.state='active'
     and v.slot_id=new.slot_id and v.definition_id=new.definition_id and v.admitted
     and d.status='published' and d.content_hash=v.content_hash
     and a.id=new.attempt_id and a.account_id=new.account_id and a.state='in_progress'
 ) then raise exception 'COURSE_RUN_NOT_ADMITTED'; end if;
 return new;
end $;
revoke all on function app_private.check_assessment_course_run_admission() from public,anon,authenticated;
create trigger assessment_course_run_admission before insert or update on app_private.assessment_course_run_links
 for each row execute function app_private.check_assessment_course_run_admission();
create unique index assessment_course_one_baseline on app_private.assessment_course_run_links(attempt_id,slot_id) where measurement_role='baseline';
create index assessment_course_attempt_owner on app_private.assessment_course_attempts(account_id,release_id,started_at desc);
create index assessment_course_run_owner on app_private.assessment_course_run_links(account_id,run_id);
alter table app_private.assessment_course_releases enable row level security;
alter table app_private.assessment_course_slots enable row level security;
alter table app_private.assessment_course_slot_versions enable row level security;
alter table app_private.assessment_course_attempts enable row level security;
alter table app_private.assessment_course_run_links enable row level security;
revoke all on app_private.assessment_course_releases,app_private.assessment_course_slots,app_private.assessment_course_slot_versions,app_private.assessment_course_attempts,app_private.assessment_course_run_links from public,anon,authenticated;
grant select on app_private.assessment_course_releases,app_private.assessment_course_slots,app_private.assessment_course_slot_versions to service_role;
grant select,insert,update,delete on app_private.assessment_course_attempts,app_private.assessment_course_run_links to service_role;
insert into app_private.assessment_course_releases(release_id,state) values ('personality-assessment-v13.1','preview');
insert into app_private.assessment_course_slots(release_id,slot_id,definition_key,module_number,lesson_number,position,expected_question_count,registry_state,provisional,source_url)
values
('personality-assessment-v13.1','v13.1-l01:phq-9','phq-9',1,1,1,9,'registered-reference',false,'https://cde.nlm.nih.gov/formView?tinyId=mJsGoMU1m'),
('personality-assessment-v13.1','v13.1-l01:gad-7','gad-7',1,1,2,7,'registered-reference',false,'https://www.nih.gov/node/19876'),
('personality-assessment-v13.1','v13.1-l01:who-5','who-5',1,1,3,5,'external-review',false,'https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01'),
('personality-assessment-v13.1','v13.1-l02:k6','k6',1,2,1,6,'registered-reference',false,'https://rckessler.scholars.harvard.edu/k10-and-k6-scales'),
('personality-assessment-v13.1','v13.1-l02:cbi-personal','cbi-personal',1,2,2,6,'registered-reference',false,'https://nfa.dk/vaerktoejer/spoergeskemaer/spoergeskema-til-maaling-af-udbraendthed-cbi/copenhagen-burnout-inventory-cbi'),
('personality-assessment-v13.1','v13.1-l02:brs','brs',1,2,3,6,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l03:erq','erq',1,3,1,10,'registered-reference',false,'https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/other-psychological-measures/emotion-regulation.html'),
('personality-assessment-v13.1','v13.1-l03:ipip-attending-to-emotions-10','ipip-attending-to-emotions-10',1,3,2,10,'registered-reference',false,'https://ipip.ori.org/newEmotionalIntelligenceKey.htm'),
('personality-assessment-v13.1','v13.1-l03:ders-16','ders-16',1,3,3,16,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l04:brief-maia-2','brief-maia-2',1,4,1,24,'source-review',false,'https://www.nature.com/articles/s41598-023-48536-0'),
('personality-assessment-v13.1','v13.1-l04:cdc-hrqol-4','cdc-hrqol-4',1,4,2,4,'registered-reference',false,'https://archive.cdc.gov/www_cdc_gov/hrqol/hrqol14_measure.htm'),
('personality-assessment-v13.1','v13.1-l05:mspss','mspss',2,5,1,12,'registered-reference',false,'https://gzimet.wixsite.com/mspss'),
('personality-assessment-v13.1','v13.1-l05:three-item-loneliness','three-item-loneliness',2,5,2,3,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l06:ecr-rs','ecr-rs',2,6,1,9,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l06:csi-4','csi-4',2,6,2,4,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l07:ipip-empathic-concern-10','ipip-empathic-concern-10',2,7,1,10,'registered-reference',false,'https://ipip.ori.org/newEmotionalIntelligenceKey.htm'),
('personality-assessment-v13.1','v13.1-l07:ipip-responsive-distress-10','ipip-responsive-distress-10',2,7,2,10,'registered-reference',false,'https://ipip.ori.org/newEmotionalIntelligenceKey.htm'),
('personality-assessment-v13.1','v13.1-l08:ipip-ipc-32','ipip-ipc-32',2,8,1,32,'source-review',false,'https://ipip.ori.org/newIPIP-IPCSurvey.htm'),
('personality-assessment-v13.1','v13.1-l09:rses-10','rses-10',3,9,1,10,'registered-reference',false,'https://socy.umd.edu/about-us/using-rosenberg-self-esteem-scale'),
('personality-assessment-v13.1','v13.1-l09:scs-sf','scs-sf',3,9,2,12,'registered-reference',false,'https://self-compassion.org/wp-content/uploads/2021/03/SCS-SF-information.pdf'),
('personality-assessment-v13.1','v13.1-l10:mini-ipip-20','mini-ipip-20',3,10,1,20,'registered-reference',false,'https://www.ipip.ori.org/MiniIPIPKey.htm'),
('personality-assessment-v13.1','v13.1-l11:saps','saps',3,11,1,8,'source-review',false,'https://sites.gsu.edu/cpyricelab/almost-perfect-scale-revised-aps-r-and-short-almost-perfect-scale-saps/'),
('personality-assessment-v13.1','v13.1-l11:ipip-locus-of-control-internality-10','ipip-locus-of-control-internality-10',3,11,2,10,'registered-reference',false,'https://ipip.ori.org/newSingleConstructsKey.htm'),
('personality-assessment-v13.1','v13.1-l12:pvq-21','pvq-21',3,12,1,21,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l12:mlq','mlq',3,12,2,10,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l13:ipip-aspect-industriousness-10','ipip-aspect-industriousness-10',4,13,1,10,'registered-reference',false,'https://ipip.ori.org/BFASKeys.htm'),
('personality-assessment-v13.1','v13.1-l13:gse','gse',4,13,2,10,'source-review',false,NULL),
('personality-assessment-v13.1','v13.1-l14:ipip-optimism-10','ipip-optimism-10',4,14,1,10,'registered-reference',false,'https://ipip.ori.org/newSingleConstructsKey.htm'),
('personality-assessment-v13.1','v13.1-l14:flourishing-scale','flourishing-scale',4,14,2,8,'external-review',false,'https://eddiener.com/flourishing-scale-fs/'),
('personality-assessment-v13.1','v13.1-l15:cfpb-financial-wellbeing-5','cfpb-financial-wellbeing-5',4,15,1,7,'candidate-existing',true,'https://www.consumerfinance.gov/data-research/research-reports/financial-well-being-scale/'),
('personality-assessment-v13.1','v13.1-l16:swls','swls',4,16,1,5,'candidate-external',true,'https://eddiener.com/satisfaction-with-life-scale-swls/');
-- Exact immutable identity and content checks: any absent/mismatched version aborts the entire transaction.
insert into app_private.assessment_course_slot_versions(release_id,slot_id,definition_key,definition_id,instrument_locale,definition_version,translation_version,scoring_version,content_hash,question_count)
select p.release_id,p.slot_id,p.definition_key,v.id,p.locale,p.version,p.translation,p.scoring,p.content_hash,p.question_count
from (values
('personality-assessment-v13.1','v13.1-l01:phq-9','phq-9','a251ab33-c65a-4eaf-a74c-43e4cb219c4c','en','v1','official-en-v1','v1','sha256:04e213b6b64ccc7534d493d3c567d3adc7ca7a5e606c8ef2990449c4ee812b58',9),
('personality-assessment-v13.1','v13.1-l01:gad-7','gad-7','b60ae0a9-7cf6-44d8-9e18-3e8d9cbcdd29','en','v1','official-en-v1','v1','sha256:e94b48a147790054e4b114402e855e56e732238a67a18b2f74945d80244f6db1',7),
('personality-assessment-v13.1','v13.1-l01:gad-7','gad-7','0ebde4b1-0309-5470-be00-3c79a9fb85e1','ru','v1','hh-original-ru-v1-unvalidated','v1','sha256:428caeaa35b9fd1f3a6c4495ee1e8596fe1fce6ce30cb7b65bc33a03f5680233',7),
('personality-assessment-v13.1','v13.1-l02:k6','k6','531f52bf-39df-4149-a0e1-03b89f90aa85','en','v1','official-en-v1','v1','sha256:1cdfc9c4f7b67fa0218062a1393b51aa89154f1ef50e3bd02b44336379445f46',6),
('personality-assessment-v13.1','v13.1-l02:cbi-personal','cbi-personal','1dc07474-20bf-55ac-a3f4-5259a798e915','en','v1','official-en-v1','v1','sha256:5df7220051a06a926e17cd9544522e91fb7f10ba945afaad18d68bc8e6abd427',6),
('personality-assessment-v13.1','v13.1-l03:erq','erq','b3cb9fb1-0626-52c6-a678-fc71b1ae34b3','en','v1','official-en-v1','v1','sha256:86b3c6a2fc11462c66620b6835de10fc8beac4f568d756c7783b0fcdb6609181',10),
('personality-assessment-v13.1','v13.1-l03:ipip-attending-to-emotions-10','ipip-attending-to-emotions-10','16f2f3e7-2462-5e62-b94b-ff452b51819a','en','v1','original-en-v1','v1','sha256:5a5a80f4a3f0ad4ec20e52a4ca9e8745f5e646dd08e181d44aff9caef260334a',10),
('personality-assessment-v13.1','v13.1-l04:cdc-hrqol-4','cdc-hrqol-4','806b0b4d-3bf2-56bd-ad80-d3f6e4fb7341','en','v1','official-en-v1','v1','sha256:b628fbdf99ec2869b353c7098bd600f90ad31c3cd8d23a079936bb23d804b875',4),
('personality-assessment-v13.1','v13.1-l05:mspss','mspss','dad93d2a-d4b3-570c-baa1-f509e854a542','en','v1','official-en-v1','v1','sha256:8be799e2ccc49824968be3f56cd9200cd881a2c19276754b4bc7c85c025a8fbc',12),
('personality-assessment-v13.1','v13.1-l07:ipip-empathic-concern-10','ipip-empathic-concern-10','608dce45-8984-51bc-9f1d-5dc8aa9eac8e','en','v1','original-en-v1','v1','sha256:e8661dad68762e77e466943ab40231675c2447a6872176063c3a74165067558f',10),
('personality-assessment-v13.1','v13.1-l07:ipip-responsive-distress-10','ipip-responsive-distress-10','eea5bd21-9620-5fd6-bc2a-9809e590fbd2','en','v1','original-en-v1','v1','sha256:3f6e099c8027c79bc1fe1d8d46910d0f56c63ed08989714e984d04addde8b282',10),
('personality-assessment-v13.1','v13.1-l09:rses-10','rses-10','cd9f2026-0005-5bc1-8e42-7a912a620005','en','v1','official-en-v1','v1','sha256:12b7cf0a24a21f2b89eec5456fa46fc277ba800ffb3e14a0d51aa9d82212be7a',10),
('personality-assessment-v13.1','v13.1-l09:scs-sf','scs-sf','c2506513-5f3c-599f-a790-506411bc2c05','en','v1','original-en-v1','v1','sha256:3275b6aaaa19c8f52a2f892ac94384626984d50f561f404fda9cbee3d912503f',12),
('personality-assessment-v13.1','v13.1-l10:mini-ipip-20','mini-ipip-20','921c3ba9-2c20-5763-867f-29553cd491cd','en','v1','original-en-v1','v1','sha256:90b6a606ad9ff09a80379e983caf58be69d8a70072fde24c7172bb43aa0240eb',20),
('personality-assessment-v13.1','v13.1-l11:ipip-locus-of-control-internality-10','ipip-locus-of-control-internality-10','3cd0d016-d40e-5837-a90c-36fb9c794ace','en','v1','original-en-v1','v1','sha256:4bab4e91124abd7a1034e4221dadbd2794f4ecf39a1192924c6a72e1e9b2f65c',10),
('personality-assessment-v13.1','v13.1-l13:ipip-aspect-industriousness-10','ipip-aspect-industriousness-10','674407f4-04f2-5cfc-a9a1-2ba8702fe8a4','en','v1','original-en-v1','v1','sha256:04e6c71c699c983908c11b88dcb752c7482c30774b8a9978936b12a4b398071d',10),
('personality-assessment-v13.1','v13.1-l14:ipip-optimism-10','ipip-optimism-10','3bcd58c5-07d2-522a-ade3-ee97081c7915','en','v1','original-en-v1','v1','sha256:9aad38d04d3e172962eb97080d8257bc94f23d1648e7e6d7eb1963e4fa3aaa32',10),
('personality-assessment-v13.1','v13.1-l15:cfpb-financial-wellbeing-5','cfpb-financial-wellbeing-5','2b0e07c9-a9ba-5a39-a111-16927b32299b','en','v1','official-en-v1','v1','sha256:10b19f9ba9ab5910365d4e41122ee809875b6a9ff55fd664b399c3a99f7a0ed7',7)
) as p(release_id,slot_id,definition_key,definition_id,locale,version,translation,scoring,content_hash,question_count)
join app.assessment_versions v on v.id=p.definition_id::uuid and v.definition_key=p.definition_key
 and v.instrument_locale=p.locale and v.definition_version=p.version and v.translation_version=p.translation
 and v.scoring_version=p.scoring and v.content_hash=p.content_hash and v.status='published'
 and jsonb_array_length(v.questions)=p.question_count and v.definition->'questions'=v.questions;
do $$
begin
 if (select count(*) from app_private.assessment_course_slots where release_id='personality-assessment-v13.1')<>31
 or (select count(*) from app_private.assessment_course_slot_versions where release_id='personality-assessment-v13.1')<>18
 or (select coalesce(sum(question_count),0) from app_private.assessment_course_slot_versions where release_id='personality-assessment-v13.1')<>170
 or exists (select 1 from app_private.assessment_course_slot_versions where admitted)
 then raise exception 'COURSE_REGISTRY_SEED_MISMATCH'; end if;
end $$;
commit;
