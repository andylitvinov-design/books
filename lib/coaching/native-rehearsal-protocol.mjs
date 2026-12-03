// Public fictional practice only. Browser captions are untrusted candidates,
// never verified personal facts, clinical results, course credit or consent.
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,MY_GROUND_TEMPLATE_VERSION,antiStressScenario,antiStressMiniScenario} from './anti-stress-course.mjs'
import {resolveClarityDialogueRelease} from './clarity-scenario-releases.mjs'
import {clarityReleaseScenario} from './clarity-scenario-releases-content.mjs'
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {antiStressGuidedVoicePlan,antiStressGuidedVoiceStage} from './anti-stress-guided-voice.mjs'
import {protocolAnswerClass} from './coach-protocol-validation-gate.mjs'
import {expressRelaxMethodForVersion} from './express-relax-methods.mjs'
import {relaxChatPreferenceSpec,relaxChatFlowInstruction,createRelaxChatPreferenceCapture,relaxChatPreferenceJournal} from './relax-chat-preferences.mjs'

const match=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[«»“”"']/gu,'').replace(/[.,:;!?…]+/gu,' ').replace(/\s+/gu,' ').trim():''
const invalid=()=>{throw Error('NATIVE_REHEARSAL_PROTOCOL_INVALID')}
const excluded=new Set(['name','goal_status','balance_review','reviewed_summary'])
// Natural, explicitly nonpersonal sample questions for the short Relax Chat.
 // Ordinary live check-in questions deliberately do not match these sample fields.
const miniSampleQuestions={
 stress_before:['What tension rating from 0 to 10 could we use for a sample?','Какую оценку напряжения от 0 до 10 можно взять для примера?'],
 early_signal:['What is a common early sign of tension?','По каким общим признакам можно заметить начало напряжения?'],
 support_need:['What kind of support could be helpful in that situation?','Какая поддержка могла бы помочь в такой ситуации?'],
 ground_anchor:['Which neutral anchor could someone try: a chair, the floor, or the surroundings?','Какую нейтральную опору можно попробовать: стул, пол или что-то вокруг?'],
 resource_images:['What neutral image or nonvisual anchor could be useful?','Какой нейтральный образ или невизуальная опора могли бы помочь?'],
 resource_kind:['Is that an image or a nonvisual anchor?','Это образ или невизуальная опора?'],
 resource_selected:['Which of these resources could be chosen?','Какой из этих ресурсов можно выбрать?'],
 resource_details:['Which neutral detail could make that resource easier to notice?','Какая нейтральная деталь помогла бы заметить эту опору?'],
 resource_quality:['What supportive quality might that resource represent?','Какое поддерживающее качество может символизировать эта опора?'],
 resource_phrase:['What short supportive phrase could go with it?','Какая короткая поддерживающая фраза могла бы подойти?'],
 practice_status:['Would the sample practice be tried, adapted, stopped or skipped?','Как в этом примере можно поступить с практикой: попробовать, изменить, остановить или пропустить?'],
 resource_response:['What response could occur: comfortable, neutral, uncomfortable, or not tried?','Какой отклик возможен: комфортный, нейтральный, некомфортный или практика не опробована?'],
 ground_observation:['What might someone notice during a gentle grounding exercise?','Что можно заметить во время мягкого упражнения на опору?'],
 stress_after:['What tension rating from 0 to 10 could complete the sample?','Какой оценкой напряжения от 0 до 10 можно завершить пример?'],
 ground_when:['When could a simple grounding exercise be useful in general?','Когда вообще может пригодиться простое упражнение на опору?'],
 skill_confidence:['What confidence rating from 0 to 10 could we use for this sample skill?','Какую оценку уверенности в этом навыке от 0 до 10 можно взять для примера?']
}
export function nativeRehearsalProtocolSpec(program,courseSessionId,locale,{relaxPreferences=false,personaId=null}={}){
 if(!['en','ru'].includes(locale))invalid()
 let scenario,release
 if(program==='anti-stress'){
  scenario=courseSessionId===ANTI_STRESS_MINI_SESSION_ID?antiStressMiniScenario(locale):
   ANTI_STRESS_SESSION_IDS.includes(courseSessionId)?antiStressScenario(courseSessionId,locale,{version:courseSessionId===ANTI_STRESS_SESSION_IDS[0]?MY_GROUND_TEMPLATE_VERSION:undefined}):null
 }else if(program==='clarity'){
  release=resolveClarityDialogueRelease(courseSessionId)
  scenario=release?clarityReleaseScenario(courseSessionId,release.id,locale):null
 }else if(program==='acquaintance'&&courseSessionId==='acquaintance_public'){
  // The public introduction is intentionally NOT the personal Session 0.
  scenario={version:'hh-native-acquaintance-example-v1',stages:[{id:'intro',label:locale==='ru'?'Знакомство':'Introduction'},{id:'example',label:locale==='ru'?'Пример':'Example'},{id:'closing',label:locale==='ru'?'Итог':'Recap'}],fields:[{id:'approach_example',stage:'example',kind:'text',
   label:locale==='ru'?'Пример подхода коуча':'Example of the coaching approach',
   question:locale==='ru'?'Какой подход мог бы помочь вымышленному участнику?':'What approach could help an imaginary participant?'}]}
 }
 if(!scenario||!Array.isArray(scenario.fields))invalid()
 const fields=scenario.fields.filter(f=>f.stage!=='contact'&&!excluded.has(f.id)&&!f.id.includes('consent')&&!f.separate&&!['consent','review'].includes(f.kind))
  .map(f=>({id:f.id,stage:f.stage,label:f.label||f.question,kind:f.kind==='rating'?'rating':'text',
   question:program==='anti-stress'&&courseSessionId===ANTI_STRESS_MINI_SESSION_ID?miniSampleQuestions[f.id]?.[locale==='ru'?1:0]:(locale==='ru'?'Только для вымышленного примера: ':'For the fictional example only: ')+f.question}))
 if(!fields.length||fields.length>64||new Set(fields.map(f=>match(f.question))).size!==fields.length||fields.some(f=>!f.id||!f.label||!f.question))invalid()
 const stages=scenario.stages.map(s=>({id:s.id,label:s.label}))
 const spec={program,courseSessionId,locale,version:scenario.version,...(release?{releaseId:release.id}:{}),...(program==='anti-stress'?{voicePlan:antiStressGuidedVoicePlan(scenario)}:{}),stages,fields}
 return relaxPreferences&&program==='anti-stress'&&courseSessionId===ANTI_STRESS_MINI_SESSION_ID?relaxChatPreferenceSpec(spec,personaId):spec
}
// Reuse the original rail's evidence semantics. Local fictional answers
// can mark a stage yellow, never verified green or earned course credit.
export function nativeRehearsalStageRail(spec,snapshot,matchedStageId=null,elapsedSeconds=null){
 const same=snapshot?.program===spec.program&&snapshot?.courseSessionId===spec.courseSessionId&&snapshot?.version===spec.version&&snapshot?.locale===spec.locale&&snapshot?.releaseId===spec.releaseId
 const answers=new Map((same?snapshot.rows:[]).map(row=>[row.fieldId,row.status]))
 const planned=spec.mode==='relax-preferences'?null:antiStressGuidedVoiceStage(spec.voicePlan,elapsedSeconds)
 const index=Math.max(0,spec.stages.findIndex(stage=>stage.id===(planned||matchedStageId)))
 const rows=spec.stages.map((stage,i)=>{
  const fields=spec.fields.filter(field=>field.stage===stage.id)
  const total=fields.length,recorded=fields.filter(field=>answers.get(field.id)==='candidate').length
  const skipped=fields.filter(field=>answers.get(field.id)==='skipped').length
  return {...stage,total,recorded,skipped,confirmed:0,active:i===index,tone:recorded?'yellow':'gray',
   status:recorded?'needs_confirmation':total>0&&skipped===total?'skipped':'pending'}
 })
 return {rows,position:index+1,description:rows[index]?.label||'',recorded:rows.reduce((n,row)=>n+row.recorded,0)}
}
export function nativeRehearsalCaptureInstruction(spec){
 if(spec.mode==='relax-preferences')return relaxChatFlowInstruction(spec.locale,expressRelaxMethodForVersion(spec.version)?.coachId)
 if(spec.program==='anti-stress'&&spec.courseSessionId===ANTI_STRESS_MINI_SESSION_ID)return 'OPTIONAL SAMPLE PROTOCOL — fictional examples only, never live personal check-in. Do not start a sample unless explicitly requested. Establish that it is a neutral sample once, then ask at most ONE of these exact questions when useful, without a repeated preface. Never ask real personal or health details; never capture ordinary check-in or practice feedback as fictional evidence. Respect skips; never claim a field was confirmed or saved. Questions: '+spec.fields.map(f=>f.question).join(' | ')
 return 'When useful, ask ONE of these exact fictional-example questions, verbatim, in the current stage. They are optional examples, not a checklist to complete. The person answers ONLY for an invented character, never about themselves. Do not seek private or health details. Respect skips and safety; never claim a field was confirmed or saved. Questions: '+spec.fields.map(f=>f.question).join(' | ')
}
function practiceAnswer(field,text){
 const value=typeof text==='string'?text.trim():''
 const kind=protocolAnswerClass(value)
 if(kind==='skip')return {status:'skipped',value:''}
 if(kind!=='candidate'||value.length>300||/[\r\n]/u.test(value))return null
 // A narrow guard, not automatic de-identification. The user still reviews
 // the fictional examples before any first-party save.
 if(/(?:https?:\/\/|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\+?\d[\s().-]*){8,}|\b(?:AIza|github_pat_|sk-)[\w-]{12,})/iu.test(value))return null
 if(field.kind==='rating'&&!/^(?:10|[0-9])$/u.test(value))return null
 return {status:'candidate',value}
}
// Explicit local review must revalidate the field and its exact captured value.
// This is not verification of personal facts or provider provenance.
export function nativeRehearsalReviewedRow(spec,row){
 const field=spec?.fields?.find(x=>x.id===row?.fieldId)
 if(!field||row.label!==field.label)return null
 if(row.status==='skipped'&&row.value==='')return {fieldId:field.id,label:field.label,status:'skipped',value:''}
 if(row.status!=='candidate')return null
 // Relax preferences may only persist a canonical exercise choice, never free text.
 if(spec.mode==='relax-preferences')return field.options?.some(option=>option.value===row.value)?{fieldId:field.id,label:field.label,status:'candidate',value:row.value}:null
 const validated=practiceAnswer(field,row.value)
 if(validated?.status!=='candidate'||validated.value!==row.value)return null
 return {fieldId:field.id,label:field.label,...validated}
}
// A natural coaching turn can contain a short reflection before the exact
// authored question. Accept only a unique, complete question at the end of
// the turn; a paraphrase, quoted example or multiple questions is ambiguous.
export function matchNativeRehearsalQuestion(spec,text){
 if(typeof text!=='string'||!text.trim()||!Array.isArray(spec?.fields))return null
 const clean=text.trim()
 const exact=spec.fields.filter(field=>match(field.question)===match(clean))
 if(exact.length===1)return exact[0]
 if(exact.length>1||!clean.endsWith('?'))return null
 const possible=[]
 for(const boundary of clean.matchAll(/[.!…]\s+/gu)){
  const start=boundary.index+boundary[0].length
  const prefix=clean.slice(0,start)
  if(/[?？¿«»“”"]/u.test(prefix))continue
  const tail=clean.slice(start)
  for(const field of spec.fields)if(match(field.question)===match(tail))possible.push(field)
 }
 return possible.length===1?possible[0]:null
}

export function createNativeRehearsalCapture(id,spec){
 if(spec?.mode==='relax-preferences')return createRelaxChatPreferenceCapture(id,spec,matchNativeRehearsalQuestion)
 if(typeof id!=='string'||!spec?.fields?.length)invalid()
 const transcript=createAntiStressObservedTranscript(),answers=new Map()
 let pending=null,lastMatchedStage=null
 const snapshot=()=>({id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,
  ...(spec.releaseId?{releaseId:spec.releaseId}:{}),total:spec.fields.length,
  rows:spec.fields.filter(f=>answers.has(f.id)).map(f=>({fieldId:f.id,label:f.label,...answers.get(f.id)}))})
 function resetBoundary(){pending=null;transcript.reset()}
 function observe(content,atMs){
  if(content?.interrupted===true){pending=null}
  const turns=transcript.observe(content,atMs)
  // An empty completed provider turn can mean missing, oversized or rejected
  // captions. Never carry the old question across that unobserved boundary.
  if(content?.turnComplete===true&&!turns.length)pending=null
  let changed=false
  for(const turn of turns){
   if(turn.role==='coach'){
    pending=matchNativeRehearsalQuestion(spec,turn.text)
    if(pending)lastMatchedStage=pending.stage
   }else if(turn.role==='client'){
    if(pending){
     const answer=practiceAnswer(pending,turn.text)
     if(answer){answers.set(pending.id,answer);changed=true}
     pending=null
    }
   }
  }
  return changed?snapshot():null
 }
 return {snapshot,observe,resetBoundary,stageId:()=>lastMatchedStage}
}
// Reuse the owner's encrypted Daybook journal and its existing idempotent
// save/readback. This is an explicitly reviewed SAMPLE note, not an actual
// coaching protocol, client profile fact, homework or completion record.
export function nativeRehearsalJournalDraft(snapshot,{timezone,localDay,exclude=[]}={}){
 if(snapshot?.mode==='relax-preferences')return relaxChatPreferenceJournal(snapshot,{timezone,localDay,exclude})
 if(!snapshot?.id||!['en','ru'].includes(snapshot.locale)||!Array.isArray(snapshot.rows)||!Array.isArray(exclude))invalid()
 const rows=snapshot.rows.filter(row=>!exclude.includes(row.fieldId))
 if(!rows.length||rows.some(row=>!['candidate','skipped'].includes(row.status)||typeof row.label!=='string'||typeof row.value!=='string'))invalid()
 const ru=snapshot.locale==='ru'
 const text=[
  ru?'Учебный протокол — вымышленный пример (Gemini Live Free)':'Practice protocol — fictional example (Gemini Live Free)',
  snapshot.courseSessionId+' · '+snapshot.version+(snapshot.releaseId?' · '+snapshot.releaseId:''),
  ru?'Не личный профиль, не подтверждение прохождения курса. Только просмотренные учебные поля.':'Not a personal profile or evidence of course completion. Reviewed example fields only.',
  ...rows.map(row=>row.label+': '+(row.status==='skipped'?(ru?'Пропущено':'Skipped'):row.value))
 ].join('\n\n')
 return {id:snapshot.id,revision:0,text,tags:['native-practice','fictional',snapshot.courseSessionId],kind:'note',locale:snapshot.locale,timezone,localDay,goalId:null}
}
