// Completed-turn visual projection of the existing Director. No second model,
// client emotion facts, voice IDs, question authority, persistence or transport.
import {coachReactionIntent} from './coach-reaction-director.mjs'
import {selectCoachVisualScene} from './coach-visual-cues.mjs'
import {INTENT_EMOTIONS} from './coach-emotion-video-planner.mjs'
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {coachingBrainSafety,coachingBrainBoundary} from '../personal-coaching/coaching-brain.mjs'

export function serverEmotionMode({entryKind,courseSessionId}={}){
 if(entryKind==='acquaintance')return 'friend'
 return ANTI_STRESS_SESSION_IDS.includes(courseSessionId)?'therapist':'coach'
}
export function coachDirectorEmotion({personaId,sessionId,sequence,mode='coach',input={},result={},availableEmotionIds=[]}={}){
 if(typeof personaId!=='string'||typeof sessionId!=='string'||!Number.isSafeInteger(sequence)||sequence<0||
   !['friend','coach','therapist'].includes(mode))return null
 const stage=result.stage||result.sessionProgress?.stage||''
 // Each caller already accepted its transport input. Reuse the same reviewed
 // safety/boundary predicates because native Live checkpoints carry a method
 // stage rather than result.mode. This only vetoes optional visual motion.
 const guard={locale:['en','ru','es'].includes(input.locale)?input.locale:'en',
  message:typeof input.message==='string'?input.message.slice(0,1200):'',
  turns:Array.isArray(input.turns)?input.turns.slice(-10).filter(t=>t&&['user','assistant'].includes(t.role)&&typeof t.content==='string')
   .map(t=>({role:t.role,content:t.content.slice(0,900)})):[]}
 const safety=result.mode==='safety'||stage==='safety'||Boolean(coachingBrainSafety(guard))
 const boundary=['boundary','repair'].includes(result.mode)||Boolean(coachingBrainBoundary(guard))
 const reply=typeof result.message==='string'?result.message:typeof result.reply==='string'?result.reply:''
 const intent=coachReactionIntent({phase:'speaking',stage:safety?'safety':stage,
  clientText:typeof input.message==='string'?input.message:'',coachText:reply,
  coachScene:selectCoachVisualScene({phase:'speaking',stage,text:reply}),
  opening:stage==='opening'||stage==='greeting',closing:stage==='closing'||stage==='farewell',turnKey:sequence})
 const priority=safety?'safety':boundary?'boundary':intent.kind==='empathy'?'distress':'normal'
 const explicitPositive=intent.kind==='encouragement'&&priority==='normal'
 const authoredJoy=explicitPositive&&availableEmotionIds.includes('E07')&&
  /\bi(?:'m| am) (?:so |really )?(?:happy|delighted|thrilled)\b|мне (?:очень )?радостно|я (?:так |очень )?рад(?:а|уюсь)?(?:[ !.,]|$)|estoy (?:muy )?feliz/u.test(String(input.message||'').toLowerCase())
 const emotionId=safety||boundary?'E00':authoredJoy?'E07':INTENT_EMOTIONS[intent.kind]||'E00'
 return {schema:'hh.coach.emotion-decision.v1',source:'server_director',personaId,sessionId,sequence,mode,
  emotionId,intensity:priority!=='normal'||mode==='therapist'?1:mode==='friend'&&explicitPositive?3:2,
  priority,explicitPositive}
}
