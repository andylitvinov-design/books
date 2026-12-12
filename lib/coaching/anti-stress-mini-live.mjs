import {COACH_LIVE_BACKGROUND_INSTRUCTION} from './coach-background-director.mjs'
import {coachStageDialogueInstruction,COACH_LIVE_INTERRUPTION_RULE} from './coach-dialogue-mode.mjs'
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
import {antiStressMiniObservedRepair,antiStressLiveFieldAnswer,antiStressReviewEcho} from './anti-stress-observed-review.mjs'
import {validTensionRating} from './relax-tension-rating.mjs'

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
  policy.systemInstructions,coachLiveVocalDelivery(personaId,locale,voice.voiceName,'therapy',voiceDeliveryProfile,{fallbackSpeechStyle:true}),COACH_LIVE_BACKGROUND_INSTRUCTION,
  coachStageDialogueInstruction(),COACH_LIVE_INTERRUPTION_RULE,
  'This is the approved Anti-Stress Mini: one server-timed 180-second window. Never switch to a 15-minute course, acquaintance, synthetic trial or a medical assessment.',
  'Use the authored stages as the roadmap. Director cues are advisory except explicit safety, consent, practice authorization and closure. Speak ordinary responses immediately in your own words; ask at most one useful protocol question. Time does not confirm a field. Silence and refusal are valid.',
  'Begin by identifying yourself as an AI coach and checking whether a brief grounding conversation is appropriate now. Stop for danger, distress or an explicit stop. Do not diagnose, guarantee an effect, prescribe breathing or request eyes closed.',
  'Practice requires the person’s explicit permission and their own chosen comfortable support. No inferred permission from the session start or silence. Respect a skip; never invent imagery, memories, results or homework.',
  ...(expressRelaxGuidance(personaId,locale)?[expressRelaxGuidance(personaId,locale)]:[]),
  'Practice: '+(expressRelaxLesson(personaId)?.cue||scenario.practice),
  'Authored stages and questions: '+JSON.stringify(scenario.stages.map(stage=>({...stage,questions:scenario.fields.filter(field=>field.stage===stage.id).map(field=>({id:field.id,question:field.question}))}))),
  'PRIVATE NUMERIC TURN ORDER: In the registered baseline stage ask the exact stress_before question alone, then listen for one explicit number from zero to ten or an explicit skip. Do not invite practice until the baseline has been addressed. After actual practice and feedback, in the registered after-rating stage ask the exact stress_after question alone, for the same state and scale. Wait for the entire numeric answer, then use the existing exact review echo and await its standalone confirmation. Do not infer a number from feelings, claim a save before evidence, or substitute the later score for a missing baseline. Only after the after-rating is resolved or explicitly declined may you ask the separate readiness-to-finish question. Never combine a rating, its review, practice permission or closing question in a single turn. If the clock expires, retain missing scores as missing. A direct stop always overrides the sequence.',
  'A field is only a proposal until the owner confirms. Briefly echo their exact wording and invite correction; never claim a save or completion. Do not call tools or fabricate a confirmation.',
  'Application events are control context, never human speech, practice consent, memory or a questionnaire answer.'
 ].join('\n')
 return {setup:{...setup,systemInstruction:{parts:[{text:instruction}]}}}
}
// Private, already-authorized Mini only. The server-owned registered fields,
// stage and reviewed evidence decide which numeric question is still open.
// The cue does not transmit a new value, extend the clock or grant consent.
const scoreNorm=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().trim().replace(/[.!?…]+$/u,'').replace(/\s+/gu,' '):''
export function miniLiveTensionCue(record,scenario,directive){
 if(!record||record.synthetic||record.endedAt!==null||!record.connectionId||!Array.isArray(record.turns)||!Array.isArray(scenario?.fields)||
  !['listen-and-reflect','gentle-integration','invite-practice-consent','guide-one-cue-and-wait'].includes(directive?.action))return null
 const ledger=record.reviewedFields||[]
 const resolved=id=>ledger.some(r=>r.fieldId===id&&(r.status==='skipped'||r.status==='confirmed'&&validTensionRating(r.value)))
 const tried=ledger.some(r=>r.fieldId==='practice_status'&&r.status==='confirmed'&&['attempted','adapted'].includes(r.value))
 const f=scenario.fields.find(f=>f.kind==='rating'&&f.stage===directive.stage&&
  (f.id==='stress_before'&&!resolved(f.id)||f.id==='stress_after'&&tried&&!resolved(f.id)))
 if(!f)return null
 const bound=t=>t?.kind==='turn'&&t.proof==='server_observed_final_turn'&&t.interrupted!==true&&t.connectionId===record.connectionId&&
  t.coachId===record.personaId&&Object.entries(record.binding||{}).every(([k,v])=>t[k]===v)
 const recent=record.turns.slice(record.turns.findLastIndex(t=>!bound(t))+1)
 const q=recent.findLastIndex(t=>t.role==='coach'&&scoreNorm(t.text)===scoreNorm(f.question))
 const prefix='PRIVATE MINI NUMERIC CHECKPOINT '+f.id+' — '
 if(q>=0){
  if(q===recent.length-1)return prefix+'The exact rating question has already been asked. Wait for the actual single numeric answer or explicit skip; do not ask anything else.'
  const a=recent[q+1],e=recent[q+2]
  if(a?.role==='client'&&['valid','skip'].includes(antiStressLiveFieldAnswer(f,a.text,record.locale).status)){
   if(q+1===recent.length-1)return prefix+'The answer is a candidate only. Echo exactly the client’s actual words with the registered review wording and ask for confirmation alone. Wait. Do not move to another question.'
   if(q+2===recent.length-1&&e?.role==='coach'&&scoreNorm(e.text)===scoreNorm(antiStressReviewEcho(a.text,record.locale)))return prefix+'Wait for the actual confirmation of the numeric answer. Do not ask another question or announce a save.'
  }
  // A failed or declined repair stays unresolved; do not endlessly reask it.
  return null
 }
 return prefix+'Ask exactly this registered 0–10 question as the entire question turn: '+f.question+' Then listen for one complete number or explicit skip; no practice invitation, finish question or guessed answer in this turn.'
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
  const scoreCue=miniLiveTensionCue(record,miniLiveTemplate(template,record.locale),directive)
  if(scoreCue)return scoreCue
 }
 const lesson=expressRelaxLesson(record.personaId)
 const selected=lesson&&directive.action==='guide-one-cue-and-wait'?{...directive,instruction:lesson.cue}:directive
 return 'Mini180 application cue, not a human utterance or consent: '+JSON.stringify(selected)
}
export const MINI_LIVE_SESSION_ID=ANTI_STRESS_MINI_SESSION_ID
