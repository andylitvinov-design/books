// Independently versioned wording cluster on existing private editorial rows.
import {COACH_LIVE_VOICE_PROFILES} from '../lib/coaching/coach-live-voice-profiles.mjs'
import {defaultCoachSpeechStyle} from '../lib/coaching/coach-speech-style.mjs'
const q=v=>"'"+String(v).replaceAll("'","''")+"'"
const rows=COACH_LIVE_VOICE_PROFILES.map(p=>'('+[q(p.profileKey),q(p.voiceName),q(p.locale),q(p.admission),q(JSON.stringify(p))+'::jsonb',q(JSON.stringify(defaultCoachSpeechStyle(p.personaId,p.locale)))+'::jsonb'].join(',')+')').join(',\n')
console.log(`with desired(profile_key,voice_ref,locale,admission,profile,style) as (values
${rows}
), updated as (
 update app_private.coaching_voice_profiles v set safe_config=v.safe_config||jsonb_build_object('liveSpeechStyle',d.style),updated_at=now()
 from desired d where v.voice_profile_key=d.profile_key and v.provider_kind='approved_external' and v.provider_key='gemini' and v.provider_voice_ref=d.voice_ref
 and v.supported_locales=array[d.locale] and v.safe_config->'liveDelivery'=d.profile
 and v.editorial_status=case when d.admission='approved-live' then 'approved' else 'reviewed' end
 and not (v.safe_config ? 'liveSpeechStyle')
 returning v.voice_profile_key
) select count(*) as seeded from updated;`)
