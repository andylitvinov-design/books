// Generate the same reviewed metadata projection for the EXISTING private table.
// No DDL, provider activation, session changes, credentials, or user data.
import {COACH_LIVE_VOICE_PROFILES} from '../lib/coaching/coach-live-voice-profiles.mjs'
const q=v=>"'"+String(v).replaceAll("'","''")+"'"
const rows=COACH_LIVE_VOICE_PROFILES.map(p=>'('+[q(p.profileKey),q(p.personaId),q(p.locale),q(p.voiceName),q(p.admission),q(JSON.stringify(p))+'::jsonb'].join(',')+')').join(',\n')
console.log(`with desired(profile_key,persona_id,locale,voice_ref,admission,profile) as (values
${rows}
), updated as (
 update app_private.coaching_voice_profiles v set
  safe_config=v.safe_config || jsonb_build_object('liveDelivery',d.profile) ||
   case when v.provider_voice_ref<>d.voice_ref then jsonb_build_object('previousProviderVoiceRef',v.provider_voice_ref) else '{}'::jsonb end,
  provider_voice_ref=d.voice_ref,updated_at=now()
 from desired d where v.voice_profile_key=d.profile_key and d.admission='approved-live'
  and v.editorial_status='approved' and v.provider_key='gemini' and v.supported_locales=array[d.locale]
  and (v.provider_voice_ref=d.voice_ref or (d.profile_key='merlin-gemini-ru' and v.provider_voice_ref='Sadaltager' and d.voice_ref='Algieba'))
 returning v.voice_profile_key
), staged as (
 insert into app_private.coaching_voice_profiles(voice_profile_key,name_i18n,description_i18n,provider_kind,provider_key,provider_voice_ref,supported_locales,voice_style,safe_config,editorial_status,version)
 select d.profile_key,jsonb_build_object('en',initcap(d.persona_id),'ru',case when d.persona_id='carmen' then 'Кармен' else 'Клеопатра' end),'{}'::jsonb,'approved_external','gemini',d.voice_ref,array[d.locale],'grounded',
  jsonb_build_object('coachId',d.persona_id,'locked',true,'providerActivation',false,'liveDelivery',d.profile),'reviewed',d.profile->>'version'
 from desired d where d.admission='editorial-only'
 on conflict(voice_profile_key) do nothing
 returning voice_profile_key
) select (select count(*) from updated) as updated,(select count(*) from staged) as staged;`)
