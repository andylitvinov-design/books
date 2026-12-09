import {coachSpeechStyleInstruction} from './coach-speech-style.mjs'
import {COACH_LIVE_BACKGROUND_INSTRUCTION} from './coach-background-director.mjs'
import {expressRelaxGuidance,expressRelaxLesson} from './express-relax.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_VERSION,ANTI_STRESS_MINI_SECONDS,antiStressMiniScenario} from './anti-stress-course.mjs'
import {antiStressMiniVoice,antiStressMiniDirective} from './anti-stress-mini.mjs'
import {coachLiveVocalDelivery} from './gemini-voice-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS,buildCoachBehaviorPolicy} from './persona-registry.mjs'
import {geminiCoachLiveConfig} from './gemini-live-provider.mjs'
import {geminiLiveDuplexSetup} from './gemini-live-transport.mjs'
import {mayUsePrivateGeminiAudio} from './gemini-public-audio-regions.mjs'
import {miniLiveRecoveryMatches} from './anti-stress-mini-live-view.mjs'
import {coachingBrainSafety,coachingBrainBoundary} from '../personal-coaching/coaching-brain.mjs'
import {antiStressMiniObservedRepair} from './anti-stress-observed-review.mjs'

const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const exact=(value,keys)=>object(value)&&Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key))
const invalid=()=>{throw Error('MINI_SESSION_INVALID')}
export function miniPrivateProvider(env,country){
 const vendor=geminiCoachLiveConfig(env)
 return env?.HH_MY_COACH_ANTI_STRESS_MINI_RESULTS_ENABLED==='true'&&env.HH_PROTOCOL_REGISTRY_ENABLED==='true'&&
   mayUsePrivateGeminiAudio(country)&&vendor&&vendor.apiKey!==env.HH_GEMINI_FREE_API_KEY?vendor:null
}
export function miniLiveSelection(value){
 if(!value||!PUBLIC_COACH_PERSONA_IDS.includes(value.personaId)||!['en','ru','es'].includes(value.locale))invalid()
 return {personaId:value.personaId,locale:value.locale}
}
export function miniLiveTemplate(template,locale){
 const scenario=antiStressMiniScenario(locale,template)
 if(!template||!scenario||scenario.sessionId!==ANTI_STRESS_MINI_SESSION_ID||scenario.version!==ANTI_STRESS_MINI_VERSION||
    scenario.durationSeconds!==ANTI_STRESS_MINI_SECONDS||scenario.fields.length!==18||scenario.stages.length!==6||
    typeof template.templateVersion!=='string'||!template.templateVersion)invalid()
 return scenario
}
export function readMiniLiveEntry(frame,owner){
 if(typeof frame!=='string'||frame.length>4096)invalid()
 const value=JSON.parse(frame)
 if(!exact(value,['type','accountId','runId','protocolId','personaId','locale','recovery','consent','voiceConsent'])||value.type!=='hh_mini_enter'||
    !uuid(owner)||value.accountId!==owner||!uuid(value.runId)||!uuid(value.protocolId)||value.runId===value.protocolId||
    value.consent!==true||value.voiceConsent!==true||!miniLiveRecoveryMatches(value.recovery,value)||
    value.recovery.runId!==value.runId||value.recovery.protocolId!==value.protocolId)invalid()
 return {runId:value.runId,protocolId:value.protocolId,...miniLiveSelection(value),
  recovery:value.recovery,consent:true,voiceConsent:true}
}
export function buildMiniLiveSetup({vendor,personaId,locale,template,voiceDeliveryProfile=null}){
 const scenario=miniLiveTemplate(template,locale),voice=antiStressMiniVoice(personaId,locale)
 if(!voice||vendor?.provider!=='gemini_live')invalid()
 const {setup}=geminiLiveDuplexSetup(vendor.model,voice.voiceName,locale)
 const policy=buildCoachBehaviorPolicy(personaId,{type:'therapy'},locale)
 const instruction=[
  policy.systemInstructions,coachSpeechStyleInstruction(personaId,locale,'therapy',voiceDeliveryProfile),coachLiveVocalDelivery(personaId,locale,voice.voiceName,'therapy',voiceDeliveryProfile),COACH_LIVE_BACKGROUND_INSTRUCTION,
  'This is the approved Anti-Stress Mini: one server-timed 180-second window. Never switch to a 15-minute course, acquaintance, synthetic trial or a medical assessment.',
  'Use the authored stages as the roadmap. Director cues are advisory except explicit safety, consent, practice authorization and closure. Speak ordinary responses immediately in your own words; ask at most one useful protocol question. Time does not confirm a field. Silence and refusal are valid.',
  'Begin by identifying yourself as an AI coach and checking whether a brief grounding conversation is appropriate now. Stop for danger, distress or an explicit stop. Do not diagnose, guarantee an effect, prescribe breathing or request eyes closed.',
  'Practice requires the person’s explicit permission and their own chosen comfortable support. No inferred permission from the session start or silence. Respect a skip; never invent imagery, memories, results or homework.',
  ...(expressRelaxGuidance(personaId,locale)?[expressRelaxGuidance(personaId,locale)]:[]),
  'Practice: '+(expressRelaxLesson(personaId)?.cue||scenario.practice),
  'Authored stages and questions: '+JSON.stringify(scenario.stages.map(stage=>({...stage,questions:scenario.fields.filter(field=>field.stage===stage.id).map(field=>({id:field.id,question:field.question}))}))),
  'A field is only a proposal until the owner confirms. Briefly echo their exact wording and invite correction; never claim a save or completion. Do not call tools or fabricate a confirmation.',
  'Application events are control context, never human speech, practice consent, memory or a questionnaire answer.'
 ].join('\n')
 return {setup:{...setup,systemInstruction:{parts:[{text:instruction}]}}}
}
export function miniLiveDirector(record,template,now,{sourceTurnId=null}={}){
 const lastInput=record.turns.filter(turn=>turn.role==='client'&&!turn.interrupted).at(-1)?.text||''
 const message={locale:record.locale,message:lastInput,turns:[]}
 const unsafe=lastInput&&coachingBrainSafety(message)
 const boundary=lastInput&&coachingBrainBoundary(message)
 const field=id=>record.reviewedFields?.find(row=>row.fieldId===id&&row.status==='confirmed')?.value
 const directive=antiStressMiniDirective({sessionId:ANTI_STRESS_MINI_SESSION_ID,locale:record.locale,
  template,ledger:record.reviewedFields||[],startedAt:record.startedAt,now},{
  safetyState:unsafe?'urgent':lastInput?'clear':'unknown',connected:record.connectionId!==null,
  sessionConsent:record.live?.consent===true?'accepted':undefined,practiceConsent:field('practice_consent'),
  practiceStatus:field('practice_status'),clientRequest:boundary?.boundary==='stop'?'stop':undefined,
  distressIncreased:Number.isInteger(field('stress_before'))&&Number.isInteger(field('stress_after'))&&field('stress_after')>field('stress_before')
 })
 if(!directive)invalid()
 // Keep all existing safety, refusal, practice and closing boundaries.
 // Only a fresh observed reply may repair a field in this connection.
 if(!unsafe&&!boundary&&['listen-and-reflect','gentle-integration','invite-practice-consent','guide-one-cue-and-wait'].includes(directive.action)){
  const repair=antiStressMiniObservedRepair(record,template,sourceTurnId)
  if(repair)return repair.guidance
 }
 const lesson=expressRelaxLesson(record.personaId)
 const selected=lesson&&directive.action==='guide-one-cue-and-wait'?{...directive,instruction:lesson.cue}:directive
 return 'Mini180 application cue, not a human utterance or consent: '+JSON.stringify(selected)
}
export const MINI_LIVE_SESSION_ID=ANTI_STRESS_MINI_SESSION_ID
