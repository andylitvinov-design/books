// Repeatable, metadata-only projection onto existing voice passports. No provider activation.
import {COACH_LIVE_VOICE_PROFILES,coachMeditationVoiceRecord} from '../lib/coaching/coach-live-voice-profiles.mjs'
const q=value=>"'"+String(value).replaceAll("'","''")+"'"
const rows=COACH_LIVE_VOICE_PROFILES.map(p=>'('+[q(p.profileKey),q(p.voiceName),q(JSON.stringify(p))+'::jsonb',q(JSON.stringify(coachMeditationVoiceRecord(p)))+'::jsonb'].join(',')+')').join(',\n')
console.log(`with desired(profile_key,voice_ref,profile,meditation) as (values
${rows}
), updated as (
 update app_private.coaching_voice_profiles v set safe_config=v.safe_config||jsonb_build_object('liveMeditation',d.meditation),updated_at=now()
 from desired d where v.voice_profile_key=d.profile_key and v.provider_key='gemini' and v.provider_voice_ref=d.voice_ref
  and v.safe_config->'liveDelivery'=d.profile
  and v.editorial_status=case when d.profile->>'admission'='approved-live' then 'approved' else 'reviewed' end
 returning v.voice_profile_key
) select count(*) as updated from updated;`)
