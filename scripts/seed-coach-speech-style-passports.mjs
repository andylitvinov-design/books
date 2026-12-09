// Generate a reviewed metadata-only SQL projection. This script never connects
// to production or changes provider admission, voice identity or permissions.
import {COACH_LIVE_VOICE_PROFILES} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {coachSpeechStyleRecord} from '../lib/coaching/coach-speech-style.mjs'
const q=value=>"'"+String(value).replaceAll("'","''")+"'"
const rows=COACH_LIVE_VOICE_PROFILES.filter(p=>p.admission==='approved-live').map(p=>'('+[q(p.profileKey),q(p.voiceName),q(p.locale),q(JSON.stringify(p))+'::jsonb',q(JSON.stringify(coachSpeechStyleRecord(p)))+'::jsonb'].join(',')+')').join(',\n')
console.log(`with desired(profile_key,voice_ref,locale,profile,style) as (values
${rows}
), updated as (
 update app_private.coaching_voice_profiles v
 set safe_config=v.safe_config||jsonb_build_object('liveSpeechStyle',d.style),updated_at=now()
 from desired d where v.voice_profile_key=d.profile_key and v.provider_kind='approved_external'
  and v.provider_key='gemini' and v.provider_voice_ref=d.voice_ref
  and v.supported_locales=array[d.locale]::text[] and v.editorial_status='approved'
  and v.safe_config->'liveDelivery'=d.profile
  and v.safe_config->'liveSpeechStyle' is distinct from d.style
 returning v.voice_profile_key
) select count(*) as updated from updated;`)
