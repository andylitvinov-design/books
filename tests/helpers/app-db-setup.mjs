import {seedBachV2TestVersions} from './seed-bach-v2-versions.mjs'
import {seedAdditionalProfessionalTestVersions} from './seed-additional-professional-versions.mjs'
import {seedHhSplitTestVersions} from './seed-hh-split-versions.mjs'
import {seedTraumaTestVersions} from './seed-trauma-versions.mjs'
import pg from 'pg'
import {readFile} from 'node:fs/promises'
import {seedApp} from '../../scripts/app-seed.mjs'
import {seedEightIpipTestVersions} from './ipip-eight-db-seed.mjs'
const{Client}=pg
export const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002',SA='20000000-0000-4000-8000-000000000001',SB='20000000-0000-4000-8000-000000000002'
export function assertIsolated(){const url=new URL(process.env.HH_TEST_ADMIN_DATABASE_URL||'http://invalid');if(process.env.CI!=='true'||process.env.HH_APP_TEST_RUNTIME!=='isolated'||process.env.VERCEL||!['127.0.0.1','localhost'].includes(url.hostname)||url.pathname!=='/hh_app_test')throw new Error('Isolated loopback test database required');return url.toString()}
export async function adminClient(){const db=new Client({connectionString:assertIsolated()});await db.connect();return db}
export async function setup(){const db=await adminClient();try{
 const occupied=(await db.query("select to_regclass('app.accounts') as present")).rows[0].present;if(occupied)throw new Error('Refusing to initialize nonempty test DB')
 await db.query(`create role anon nologin;create role authenticated nologin;create schema auth;create table auth.users(id uuid primary key,email text);create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id) on delete cascade);create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.jwt(),auth.uid() to authenticated;`)
 await db.query(await readFile(new URL('../../supabase/migrations/20261002164037_hh_app_r1_foundation.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261029194817_hh_account_es_ui_locale_20261029.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261003011500_hh_app_guest_report_flows.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261003031000_hh_app_guest_report_hardening.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261003210425_cabinet_v2_current_state_context.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261003213000_hh_saved_report_read_state.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261005190500_hh_client_account_document_save.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261005181337_psi_monitoring_mood_weekly.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261005191500_psychic_health_tests_complete.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261006171000_expand_assessment_battery.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261006182500_expand_assessment_battery_v2_professional.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261006182600_expand_assessment_battery_v2_engaging_a.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261006182700_expand_assessment_battery_v2_engaging_b.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261008220200_hh_expanded_reflection_battery_v3.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261008225000_hh_expanded_reflection_battery_v4.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261008231100_hh_professional_phq8_cbi.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261008234000_hh_cdc_healthy_days.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261011110000_hh_professional_rosenberg_cesd.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261011170000_hh_ipip_big_five_50.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261012033000_hh_18_official_professional_tests.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261006165000_hh_test_explorer_plans.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261008235900_hh_plan_selection_preferences.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261011184000_hh_my_course_r1.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261011203000_hh_growth_daily_r2.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261012180000_hh_my_course_r3_account_scales.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261014205500_hh_opora_v15_practice_signals.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261013170000_hh_opt_in_push_notifications.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261013174000_hh_push_dispatch.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261013183000_hh_native_live_activities.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261011155000_bach_flower_profile_v1.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261012033100_hh_compassion_research_measures.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261011211746_hh_love_intimacy_assessments.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261011230000_hh_personality_types_original.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261012041529_hh_mhc_sf_adult_dec2011.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261012202000_hh_asrs6_nyu_classic.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261014130000_hh_ipip_via_r_completion_2026.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261015221000_hh_ipip_via_r_strengths_96.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261015222000_hh_cfpb_financial_wellbeing_short.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261015235000_hh_snapshot_dimension_identity.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261017145500_hh_tantric_assessment_suite.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261017013000_hh_assessment_interpretation_registry.sql',import.meta.url),'utf8'));await seedApp(db);await seedEightIpipTestVersions(db);await seedTraumaTestVersions(db);await seedHhSplitTestVersions(db);await seedBachV2TestVersions(db);await seedAdditionalProfessionalTestVersions(db);await db.query(await readFile(new URL('../../supabase/migrations/20261206212815_hh_ipip_neo120_facets_2026.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261207042013_hh_v14_gse_bfas_original_2026.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/seeds/personality-v13-source-additions-20261205.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/seeds/v14-localized-ru-20261208.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/seeds/v16-localized-ru-20261209.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/seeds/catalog-ru-20261210.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../docs/assessments/v16-course-revision-schema-candidate.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../docs/assessments/discovery-course-revisions-schema-candidate.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/seeds/v14-localized-es-20261208.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261005164140_hh_master_network_r2.sql',import.meta.url),'utf8'));await db.query(await readFile(new URL('../../supabase/migrations/20261005165044_hh_master_network_r2_policy_hardening.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../docs/assessments/cesd-catalog-registration-20261212.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261014140000_hh_session_clarity_v1.sql',import.meta.url),'utf8'))
 // Restore exact released request/message and push opt-in migrations in the
 // *isolated* PostgreSQL fixture. The production schema is never modified here.
 // Master network must exist first; message notification preferences follow
 // the previously applied opt-in push migration. No invented/stub tables.
 // Execute the existing approved private-delivery SQL once, not a
 // duplicate client-table shim; isolated Storage metadata is test-only.
 await db.query(await readFile(new URL('./app-client-session-schema-parity.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../sql/client-delivery-sessions-20261015.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261020192118_hh_report_engagement_opt_in_20261020.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261019152000_hh_public_service_enquiries_secure.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261019121144_hh_practitioner_request_messages_20261019.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261020123209_hh_practitioner_request_followup_tasks_20261020.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261019174312_hh_practitioner_request_read_state_20261019.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261019180000_hh_client_message_push_optin.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261025181000_hh_practitioner_public_aliases.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261016231500_hh_practitioner_articles_and_discovery.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261019172000_hh_practitioner_article_folders.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261024193000_hh_master_news_feed_social.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261017122000_hh_practitioner_service_funnel_daily.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261017170000_hh_service_reviews.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261017182500_hh_service_offerings_public_photos.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261017183000_hh_test_catalog_social_proof.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261028143352_hh_catalog_star_ratings_20261028.sql',import.meta.url),'utf8'))
 // Apply the versioned additive migration once; do not duplicate the photos column.

 // Include the existing encrypted-goals schema in this isolated fixture so export is complete.
 await db.query(await readFile(new URL('../../supabase/migrations/20261017165000_hh_reports_development_goals.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261127140625_hh_self_discovery_vector_history.sql',import.meta.url),'utf8'))
 // The real production-approved private Academy and Express schemas must exist
 // in the EMPTY isolated browser DB: otherwise real browser QA gets SQL 42P01
 // instead of verifying owner RLS and user-facing responses. Never invent tables
 // or bypass the role policies; execute the original migrations in dependency
 // order, after public enquiries and practitioner/request fixtures are present.
 await db.query(await readFile(new URL('../../supabase/migrations/20261017181000_hh_academy_energywork_progress.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261018142000_hh_academy_reiki_unified_five_lessons.sql',import.meta.url),'utf8'))
 // Restore the published course-builder schema and owner-scoped RLS in the
 // loopback-only fixture; don't create a table shim or modify production.
 await db.query(await readFile(new URL('../../supabase/migrations/20261021162000_hh_practitioner_course_builder.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261025173000_hh_practitioner_express_reports.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261026133321_hh_free_express_guest_continuation_rls_20261025.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261026164817_hh_free_express_owner_account_reply_20261026.sql',import.meta.url),'utf8'))

 // Apply actual released private Materials table and public Library feed SQL
 // in the empty loopback CI fixture. Preserve backend-only grants and RLS;
 // never construct a mock table or modify production schema.
 await db.query(await readFile(new URL('../../sql/practitioner-material-library-20261015.sql',import.meta.url),'utf8'))
 await db.query(await readFile(new URL('../../supabase/migrations/20261018014000_hh_public_materials_library_feed.sql',import.meta.url),'utf8'))

 // Reproduce the already-applied Holistic House coaching foundation before
 // applying any later report-storage migration in this isolated database.
 for(const filename of [
  '20261023183000_hh_coaching_model_catalog_schema.sql',
  '20261023183100_hh_coaching_model_catalog_seed.sql',
  // Keep the real coaching catalog schema in parity with production for the IA signed-in Clarity journey.
  '20261023203500_hh_coaching_model_fit_comments.sql',
  '20261023203600_hh_coaching_request_signals.sql',
  '20261023203700_hh_coaching_topic_fit_weights.sql',
  '20261109182406_coaching_session_data_model_r1_20261109.sql',
  '20261109182608_coaching_fix_nullable_provenance_fks_and_indexes_20261109.sql',
  '20261109182815_coaching_voice_profile_catalog_20261109.sql',
  '20261109182832_coaching_voice_reference_and_history_guard_20261109.sql',
  '20261109183003_coaching_catalog_fk_indexes_20261109.sql',
  '20261109183336_coaching_consent_enforcement_triggers_20261109.sql',
  '20261109183424_coaching_transcript_consent_event_binding_20261109.sql',
  '20261110153118_hh_coaching_report_storage_v1.sql',
  '20261110153139_hh_coaching_plan_account_delete_cascade.sql',
  '20261110153142_hh_coaching_action_erasure.sql',
  '20261122182733_hh_daybook_private_journal_20261122.sql',
  '20261122215422_hh_personal_goal_statuses_20261122.sql',
  '20261122215436_hh_personal_goal_erasure_20261122.sql',
  '20261122215437_hh_daybook_daily_intentions_20261122.sql',
  '20261122215438_hh_personal_action_erasure_20261122.sql',
 ])await db.query(await readFile(new URL('../../supabase/migrations/'+filename,import.meta.url),'utf8'))
 await db.query("create role hh_app_ci_login login noinherit nosuperuser nobypassrls password 'synthetic-ci-only';grant hh_app_backend,hh_app_inbox to hh_app_ci_login;grant usage on schema auth to hh_app_backend,hh_app_inbox;grant execute on function auth.uid(),auth.jwt() to hh_app_backend,hh_app_inbox;")
 for(const[id,session,email]of[[A,SA,'a@example.invalid'],[B,SB,'b@example.invalid']]){await db.query('insert into auth.users(id,email) values($1,$2)',[id,email]);await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[session,id])}
 }finally{await db.end()}}
export function actor(id=A,session=SA){return{id,claims:{sub:id,session_id:session,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'},displayName:'Synthetic Test',email:id===A?'a@example.invalid':'b@example.invalid',signedInAt:new Date().toISOString()}}
export async function rawAs(actorValue,role,fn){if(!['authenticated','hh_app_backend','hh_app_inbox'].includes(role))throw new Error('Invalid test role');const db=await adminClient();try{await db.query('begin');await db.query('set local role '+role);await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(actorValue.claims)]);const result=await fn(db);await db.query('commit');return result}catch(e){await db.query('rollback');throw e}finally{await db.end()}}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){await setup();console.log('Isolated DB initialized; auth schema is a test double, not Supabase Auth.')}
