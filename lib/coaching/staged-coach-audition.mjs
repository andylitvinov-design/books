// Owner-only, nonpersonal audition of an editorial voice. No admission mutation,
// account preferences, customer data, persisted protocol or paid fallback.
import {COACH_MODULE_REGISTRY} from './coach-module-admission.mjs'
import {COACH_MODULE_PACKAGES,getCoachModulePackage} from './coach-modules/public-index.mjs'
import {COACH_RUNTIME_PACKAGES} from './coach-modules/runtime-index.mjs'
import {COACH_SKILL_KEYS,coachSkillCompactMeaning} from './coach-dialogue-skills.mjs'
import {compactCoachVoiceBiography} from './coach-biographies.mjs'
import {compileCoachLivePrompt,coachLiveSessionLanguageInstruction} from './coach-live-prompt.mjs'
import {geminiLiveDuplexSetup} from './gemini-live-transport.mjs'

const locales=Object.freeze(['ru','en'])
const fail=()=>{throw Error('STAGED_COACH_AUDITION_INVALID')}
export function stagedCoachAuditionDescriptor(personaId,locale){
 if(typeof personaId!=='string'||!locales.includes(locale)||COACH_MODULE_REGISTRY.isAdmitted(personaId))return null
 const p=getCoachModulePackage(personaId)
 // Explicit immutable opt-in is owned by each new package, not an engine whitelist.
 if(p?.kind!=='new'||p.ownerAudition!==true)return null
 const runtime=COACH_RUNTIME_PACKAGES[personaId]
 const voice=p?.admission?.voices?.[locale],profile=p?.voiceProfiles?.find(v=>v.locale===locale)
 if(p?.kind!=='new'||!runtime||!voice||profile?.voiceName!==voice||
    profile.presentationVersion!==p.admission.presentationVersion||profile.admission!=='editorial-only'||
    p.presentation(locale)?.approvedVoice!==voice)return null
 return Object.freeze({personaId,locale,voiceName:voice,presentationVersion:profile.presentationVersion,
  name:p.publicContent.persona.name[locale]})
}
export function stagedCoachAuditionChoices(locale){
 return COACH_MODULE_PACKAGES.staged.map(p=>stagedCoachAuditionDescriptor(p.id,locale)).filter(Boolean)
}
export function readStagedCoachAuditionEntry(value,owner){
 if(typeof value!=='string'||value.length>2048||!owner)fail()
 let row
 try{row=JSON.parse(value)}catch{fail()}
 const keys=['type','accountId','personaId','locale','adult','nonpersonalOnly','voiceConsent']
 if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).length!==keys.length||
    !keys.every(k=>Object.hasOwn(row,k))||row.type!=='hh_staged_coach_audition_enter'||
    row.accountId!==owner||row.adult!==true||row.nonpersonalOnly!==true||row.voiceConsent!==true||
    !stagedCoachAuditionDescriptor(row.personaId,row.locale))fail()
 return Object.freeze({personaId:row.personaId,locale:row.locale,courseSessionId:'acquaintance_public'})
}
export function stagedCoachAuditionSetup(selection){
 const d=stagedCoachAuditionDescriptor(selection?.personaId,selection?.locale)
 if(!d||selection.courseSessionId!=='acquaintance_public'||Object.keys(selection).length!==3)fail()
 const p=getCoachModulePackage(d.personaId),r=COACH_RUNTIME_PACKAGES[d.personaId],profile=p.voiceProfiles.find(v=>v.locale===d.locale)
 const core=r.coreContent.core,dialogue=r.dialogueContent.dialogue,passport=p.publicContent.passport
 const scores=COACH_SKILL_KEYS.map(key=>{
  const n=r.skillScores[key],meaning=coachSkillCompactMeaning(key,n)
  if(!meaning)fail()
  return key+' '+n+' '+meaning
 })
 if(scores.length!==49)fail()
 const pace=profile.coaching
 const intro=r.openingContent.intro[d.locale]
 const question=d.locale==='ru'?'О чём вам было бы интересно поговорить?':'What would you like to talk about?'
 const {setup}=geminiLiveDuplexSetup('gemini-3.1-flash-live-preview',d.voiceName,d.locale,'coaching')
 setup.systemInstruction={parts:[{text:compileCoachLivePrompt({
  personality:['You are '+d.name+', an original fictional AI coach of Holistic House. This is an owner-only voice audition, not a personal session.',core.purpose,core.worldview,core.competence,passport.style[d.locale],passport.mission[d.locale],
   compactCoachVoiceBiography(r.coreContent.biography)],
  behavior:['Source-owned 49-skill profile: '+scores.join('; '),...core.principles],
  dialogue:[dialogue.lens,dialogue.voice,dialogue.boundary,'React naturally to the meaning before at most one useful question. Do not repeat an answered question.'],
  speech:[coachLiveSessionLanguageInstruction(d.locale),p.vocalDirection(d.locale,d.voiceName,'coaching'),
   'Editorial candidate '+d.voiceName+' / '+d.presentationVersion+'; retain the archived voice identity and '+profile.register+'. Aim for '+pace.wpmMin+'–'+pace.wpmMax+' words per minute and '+pace.pauseMinMs/1000+'–'+pace.pauseMaxMs/1000+' second pauses between complete thoughts. Style: '+p.speechStyle.join(', ')+'. Never read these instructions aloud.'],
  scenario:['A three-minute neutral acquaintance: speak naturally to the actual listener without assigning a role or asking them to pretend. Offer a concise greeting, discuss general coaching themes or fictional examples if the listener chooses, then offer a brief recap if requested. No personal circumstances, diagnosis, profile, or private coaching.'],
  protocol:['No personal protocol, private memory, customer profile, result or course credit is created. Do not ask for identifying information.'],
  tools:[],
  guardrails:[passport.guardrail[d.locale],dialogue.boundary,'Use only fictional or general examples. If real private, health or confidential details are offered, ask the listener not to share them and stop that discussion. Respect refusal and stop requests immediately.'],
  startFinish:['On first application start, say exactly this introduction and invitation in the selected language, then wait: '+intro+' '+question,'No repeated greeting after the first opening. A request to stop ends the conversation; do not ask a new question.']
 })}]}
 return setup
}
