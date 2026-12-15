import {isAttunedRelaxRatingRelease} from './express-relax-private-rating.mjs'
import {createNativeAttunedRelaxCapture} from './native-relax-attuned-capture.mjs'
import {VARIED_REST_RELEASE,variedRestCoursePractice,singlePracticeAffirmatives} from './express-relax-varied-practices.mjs'
import {isDeepRestSpec,DEEP_REST_FIELD,deepRestQuestion,deepRestStandaloneFinishTurn,deepRestScript,deepRestPracticeOffer} from './express-deep-rest.mjs'
// Native runtime projection of the two immutable Express editions.
import {EXPRESS_TURN_REACTION_RULE as activeReaction} from './express-dialogue-timing.mjs'
import {EXPRESS_TURN_REACTION_RULE as previousReaction} from './express-dialogue-timing-v20261206.mjs'
import {caesarMiniReaction} from './caesar-mini-relax.mjs'
import * as activeExpress from './express-relax.mjs'
import * as previousExpress from './express-relax-v20261206.mjs'
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {validExpressRelaxCursor,expressRelaxResumeField,expressRelaxResumeReadiness} from './express-relax-resume.mjs'
import {dialogueRepairReason,dialogueRepairPrefix,protocolFieldRepairReason} from './coach-dialogue-clarification.mjs'
import {selectLivingCoachReactionCue} from './living-coach-reaction-library.mjs'
import {expressAttunementText,EXPRESS_ATTUNEMENT_RULE} from './express-relax-attunement.mjs'
import {nativeMiniProtocolIdentity} from './express-relax-protocol-identity.mjs'
import {relaxTransitionInstruction as activeTransition} from './relax-chat-preferences.mjs'
import {relaxTransitionInstruction as previousTransition} from './relax-chat-preferences-v20261206.mjs'
const version='hh-relax-chat-preferences-v1'
const norm=s=>typeof s==='string'?s.normalize('NFKC').toLowerCase().replace(/[.,!?…:;«»"]/gu,' ').replace(/\s+/gu,' ').trim():''
const continuityRule='Make each question a natural consequence of the previous understood answer. Follow the ten phases in order: introduction and permission, authorial perspective and response, character reaction, current state, reflection, desired state, optional private self-rating, explained practice and explicit consent, guided rest, integration. Ask about the current state, not a type of rest or pause; reflect the verified current answer before asking what the person would like to feel. Explain every new technique or choice in plain everyday words BEFORE asking about it. Never say ready to continue instead of listening or answering a clarification. One question per turn, then wait. No diagnosis, medical or private details, performance tasks or pressure.'
const harryPassiveQuestion={ru:'Можно просто дать рукам и плечам отдохнуть, ничего не напрягая. Вам подошёл бы такой покой?',en:'We can simply let the hands and shoulders rest without tensing anything. Would that feel comfortable?'}
const harryHistoricalAnchors={ru:['Каникулы','Свободный день','Дружеская компания'],en:['Holiday','Free day','Friendly company']}
const skips={ru:['пропустить','пропускаю','не знаю','не хочу отвечать'],en:['skip','pass','i do not know','rather not answer']}
const variantDeclines={ru:new Set(['нет','нет не близко','не близко','не подходит','нет не подходит','не совсем','нет не совсем','не особо','да не особо','не хочется','не хочу этот вариант']),en:new Set(['no','not really','not for me','no that does not fit','that does not fit','not that option'])}
function neutralAnswerForms(field,text,locale){
 if(!['opening_preference','coach_reflection','practice_feedback','neutral_anchor'].includes(field.id)||text.length>160)return []
 const value=norm(text.replace(/\bI[’']m\b/giu,'I am'))
 const prefixes=locale==='ru'?['ну','если честно','в общем','в целом','я сейчас','я','сейчас','мне кажется','мне хотелось бы','я бы хотел','я бы хотела','лучше','давайте']:['well','honestly','overall','right now','i am','i feel','i think','i would prefer','i would like','let us','i would choose']
 const suffixes=locale==='ru'?['если честно','в общем','в целом']:['honestly','overall','right now']
 const seen=new Set([value]),queue=[{value,depth:0}]
 while(queue.length){
  const item=queue.shift()
  if(item.depth>=3)continue
  for(const next of [...prefixes.filter(p=>item.value.startsWith(p+' ')).map(p=>item.value.slice(p.length+1)),...suffixes.filter(p=>item.value.endsWith(' '+p)).map(p=>item.value.slice(0,-p.length-1))]){
   if(next&&!seen.has(next)){seen.add(next);queue.push({value:next,depth:item.depth+1})}
  }
 }
 return [...seen]
}
function choice(field,text,locale,lastQuestion=null){
 const v=norm(text)
 // Questions and quoted examples are not a choice or permission.
 if(field.requireExplicitChoice&&(/[?？¿]/u.test(text)||/^[\s«“"„']/u.test(text)))return null
 if(skips[locale].includes(v)&&(!['не знаю','i do not know'].includes(v)||!field.requireExplicitChoice))return {status:'skipped',value:''}
 const confirmable=field.hypothesisQuestions?.some(q=>norm(lastQuestion).endsWith(norm(q)))
 const neutralForms=neutralAnswerForms(field,text,locale)
 const hypothesisYes=field.hypothesisAffirmatives?.some(answer=>answer===v||neutralForms.includes(answer))
 if(field.alternativeHypothesis&&hypothesisYes&&norm(lastQuestion).endsWith(norm(field.alternativeHypothesis.question)))return {status:'candidate',value:field.options[field.alternativeHypothesis.optionIndex].value}
 if(field.hypothesisQuestions&&!confirmable&&hypothesisYes)return null
 const exact=field.options.filter(o=>o.answers.some(a=>norm(a)===v))
 if(exact.length!==0)return exact.length===1?{status:'candidate',value:exact[0].value}:null
 // Exact, unambiguous descriptions of a neutral current state. Reuse the
 // canonical option in every runtime edition; never extend permission or
 // guess a practice from an unspecified reply. Raw words remain in the draft.
 if(field.id==='opening_preference'){
  const aliases=locale==='ru'?['сжато и тяжело','тяжело и сжато','напряженно','напряжённо','весь напряжен','вся напряжена','стресс','в стрессе','чувствую стресс','немного стресса','сильный стресс']:locale==='en'?['tight and heavy','tense and heavy','feeling tight and tense','stress','stressed','a little stressed','under stress','some stress','feeling stressed','feeling stress']:[]
  if(neutralForms.some(form=>aliases.includes(form))){
   const option=field.options.find(o=>o.value===(locale==='ru'?'Напряжение':'Tension'))
   if(option)return {status:'candidate',value:option.value}
  }
 }
 // A negative response to a delivered practice invitation is not a request
 // for clarification or an affirmative permission. Never infer a negative
 // from an unbound caption, a question, or an arbitrary part of a sentence.
 if(field.id==='practice_permission'&&typeof lastQuestion==='string'&&lastQuestion.trim()&&
  (locale==='en'?['not really','not for me','i would rather not','no thank you']:locale==='ru'?['не совсем','не особо','не хочется','мне не подходит']:[]).includes(v)){
  const option=field.options.find(o=>o.value===(locale==='ru'?'Нет':'No'))
  if(option)return {status:'candidate',value:option.value}
 }
 if(!field.requireExplicitChoice)return null
 const forms=neutralForms
 const matches=field.options.filter(o=>o.answers.some(a=>forms.includes(norm(a))))
 return matches.length===1?{status:'candidate',value:matches[0].value}:null
}
// Pure reuse by the first-party draft reviewer. It has no cursor, permission,
// playback or runtime side effects; the reviewer excludes all gate fields.
export {choice as nativeRelaxDraftChoice}
export function createNativeRelaxRuntimeCapture(id,spec,matchQuestion,options={}){
 if(isAttunedRelaxRatingRelease(spec?.releaseId))return createNativeAttunedRelaxCapture(id,spec,{...options,matchQuestion})
 const {resumeCursor=null,navigationConfirmed=false,previousEdition=false}=options
 const {expressRelaxLesson,expressRelaxContactBridge,expressRelaxBaselineInvitation}=previousEdition?previousExpress:activeExpress
 const EXPRESS_TURN_REACTION_RULE=previousEdition?previousReaction:activeReaction
 const relaxTransitionInstruction=previousEdition?previousTransition:activeTransition
 const scopedVersion=(coachId,compactExpress=false)=>compactExpress?(nativeMiniProtocolIdentity(coachId)?.version??version):expressRelaxLesson(coachId)?'hh-express-relax-preferences-v3-'+coachId:version
 if(typeof id!=='string'||spec?.mode!=='relax-preferences'||spec.version!==scopedVersion(spec.coachId,spec.compactExpress===true)||typeof matchQuestion!=='function')throw Error('RELAX_PREFERENCE_SPEC')
 const transcript=createAntiStressObservedTranscript(),answers=new Map(),corrected=new Set()
 if(resumeCursor!==null&&(!spec.coachId||!validExpressRelaxCursor(resumeCursor)))throw Error('RELAX_RESUME_INVALID')
 const compact=spec.compactExpress===true&&Boolean(spec.coachId)
 const deepRest=compact&&isDeepRestSpec(spec)&&spec.fields.some(f=>f.id===DEEP_REST_FIELD)
 const varied=spec.releaseId===VARIED_REST_RELEASE?variedRestCoursePractice(spec.coachId,spec.locale):null
 const directState=compact&&(previousEdition?spec.coachId==='genie':spec.coachId!=='caesar')
 const resumeField=resumeCursor===null?null:expressRelaxResumeField(resumeCursor,{compactExpress:compact,deepRest})
 const resumeIndex=resumeField===null?0:spec.fields.findIndex(f=>f.id===resumeField)
 if(resumeIndex<0)throw Error('RELAX_RESUME_INVALID')
 const openingSpec=resumeField?{...spec,fields:spec.fields.map(f=>f.id==='start_permission'?{...f,question:expressRelaxResumeReadiness(spec.locale)}:f)}:spec
 // Verified entry is navigation only, never a fabricated caption or answer.
 const confirmedNavigation=navigationConfirmed===true&&resumeField!==null
 let index=confirmedNavigation?resumeIndex:0,pending=null,stage=confirmedNavigation?spec.fields[resumeIndex].stage:'contact',correction=null,lastQuestion=null,cursor=confirmedNavigation?resumeField:null
 // Navigation is separate from reviewed protocol evidence.
 let dialogueStage=resumeField?spec.fields[resumeIndex]?.stage||'contact':'contact'
 const permissionIndex=spec.fields.findIndex(f=>f.id==='practice_permission'),followupIndex=spec.fields.findIndex(f=>f.id==='practice_followup')
 let combinedOffered=false,singleOfferIssued=false
 const singleQuestion=varied?.singleInvitation
 const isSingleQuestion=text=>Boolean(singleQuestion)&&norm(text).endsWith(norm(singleQuestion))
 const affirmative=id=>{const field=spec.fields.find(f=>f.id===id);return !!field&&answers.get(id)?.status==='candidate'&&answers.get(id)?.value===field.options[0].value}
 const snapshot=()=>({id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,...(spec.coachId?{coachId:spec.coachId}:{}),...(compact?{protocolCourseId:spec.protocolCourseId,protocolSessionId:spec.protocolSessionId}:{}),total:spec.fields.length,rows:spec.fields.filter(f=>answers.has(f.id)).map(f=>({fieldId:f.id,label:f.label,...answers.get(f.id)}))})
 function resetBoundary({preserveQuestion=false}={}){if(!preserveQuestion){pending=null;correction=null;lastQuestion=null;combinedOffered=false}transcript.reset()}
 function observe(content,atMs){
  if(content?.interrupted===true){pending=null;correction=null;lastQuestion=null;combinedOffered=false}
  const turns=transcript.observe(content,atMs)
  if(content?.turnComplete===true&&!turns.length){pending=null;correction=null}
  let changed=false
  for(const turn of turns){
   let field=spec.fields[index]
   if(!field)break
   if(turn.role==='coach'){
    const matched=matchQuestion(index===0?openingSpec:spec,turn.text)
    // The actual permission field, not the informational anchor matcher,
    // must recognize the complete self-contained named invitation.
    combinedOffered=Boolean(varied&&matched?.id==='practice_permission'&&isSingleQuestion(turn.text)&&(field.id==='neutral_anchor'||field.id==='practice_permission'))
    if(combinedOffered)singleOfferIssued=true
    if(combinedOffered&&field.id==='neutral_anchor'){index=permissionIndex;field=spec.fields[index]}
    pending=matched?.id===field.id&&(!deepRest||field.id!==DEEP_REST_FIELD||deepRestStandaloneFinishTurn(turn.text,spec.locale))?field:null
    if(pending){if(correction&&correction!=='out_of_order')corrected.add(field.id);stage=field.stage;if(!resumeField||index!==0)dialogueStage=field.stage;correction=null;lastQuestion=turn.text;cursor=index===0&&resumeCursor?resumeCursor:field.id}
    else if((index<=permissionIndex||resumeField||deepRest&&field.id===DEEP_REST_FIELD&&matched?.id===field.id)&&!corrected.has(field.id))correction=correction||'out_of_order'
   }else if(turn.role==='client'){
    const reason=dialogueRepairReason({text:turn.text,rejected:turn.rejected===true})
    if(spec.coachId&&reason==='stop'&&!(deepRest&&field.id===DEEP_REST_FIELD&&pending&&turn.rejected!==true&&choice(field,turn.text,spec.locale,lastQuestion)?.value===field.options[0].value)){
     // A literal stop is not a missing answer. Never send another question or
     // unlock a practice after it; no invented journal value.
     pending=null;correction=null;lastQuestion=null;index=spec.fields.length;break
    }
    if(!pending)continue
    correction=null
    const combined=combinedOffered&&field.id==='practice_permission'
    const result=turn.rejected===true?null:combined&&!/[?？¿«»“”"„']/u.test(turn.text)&&singlePracticeAffirmatives[spec.locale]?.includes(norm(turn.text))?{status:'candidate',value:field.options[0].value}:choice(pending,turn.text,spec.locale,lastQuestion)
    pending=null
    if(compact&&field.id==='neutral_anchor'&&!result&&variantDeclines[spec.locale]?.has(norm(turn.text))){if(!corrected.has(field.id))correction='variant_declined';continue}
    if(!result){
     // A bounded, reason-specific repair of the same field. After practice,
     // feedback/follow-up may also be clarified if time remains.
     if((spec.coachId||index<=permissionIndex)&&!corrected.has(field.id))correction=protocolFieldRepairReason({text:turn.text,rejected:turn.rejected===true,formatMismatch:true,neutralChoice:true})
     continue
    }
    lastQuestion=null
    answers.set(field.id,result);changed=true
    // The single delivered invitation explicitly named this anchor. Only a
    // verified affirmative response may establish that choice; no default
    // evidence from navigation, silence, refusal or partial ASR.
    if(combined&&affirmative('practice_permission'))answers.set('neutral_anchor',{status:'candidate',value:varied.anchors[varied.defaultAnchorIndex]})
    combinedOffered=false
    if(field.id==='start_permission'&&!affirmative('start_permission')){
     index=spec.fields.length;cursor=resumeCursor||'complete';continue
    }else if(field.id==='start_permission'&&resumeField)index=resumeIndex
    else if(directState&&field.id==='start_permission')index=spec.fields.findIndex(f=>f.id==='opening_preference')
    else if(compact&&field.id==='opening_preference')index=spec.fields.findIndex(f=>f.id==='neutral_anchor')
    else if(field.id==='neutral_anchor'&&result.status==='skipped')index=compact?spec.fields.length:followupIndex
    else if(field.id==='practice_permission'&&!affirmative('practice_permission'))index=compact?spec.fields.length:followupIndex
    else if(deepRest&&field.id===DEEP_REST_FIELD){if(affirmative(DEEP_REST_FIELD))index=spec.fields.length;else index=followupIndex}
    else if(compact&&!deepRest&&['practice_feedback','practice_followup'].includes(field.id))index=spec.fields.length
    else index++
    cursor=spec.fields[index]?.id||'complete'
    // Repeating the contact question is unnecessary. Move the local rail to
    // the next real checkpoint, not to a synthetic answered field.
    if(resumeField&&field.id==='start_permission')stage=spec.fields[index]?.stage||stage
    // Practice permission advances to the actual exercise, not integration.
    dialogueStage=field.id==='practice_permission'&&affirmative('practice_permission')?field.stage:spec.fields[index]?.stage||field.stage
   }
  }
  return changed?snapshot():null
 }
 function canPractice(){
  return index===permissionIndex+1&&stage!=='integration'&&(!spec.coachId||confirmedNavigation||affirmative('start_permission'))&&
   (!resumeField||resumeIndex<permissionIndex)&&
   (compact?(directState?['opening_preference']:['coach_reflection','opening_preference']):['opening_preference','support_focus',...(spec.coachId?['coach_reflection']:[])]).every(k=>answers.has(k)||(resumeField&&spec.fields.findIndex(f=>f.id===k)<resumeIndex))&&
   answers.get('neutral_anchor')?.status==='candidate'&&affirmative('practice_permission')
 }
 function nextCorrection(){
  const field=spec.fields[index]
  if(!correction||!field||(!spec.coachId&&index>permissionIndex)||corrected.has(field.id))return null
  const reason=correction;correction=null;corrected.add(field.id)
  if(singleOfferIssued&&field.id==='practice_permission')return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] The single practice invitation remains unresolved. Acknowledge gently without another question. Do not repeat or rephrase the invitation, infer permission or begin practice. Leave space or close kindly. Never read this event aloud.'}}
  if(varied&&field.id==='neutral_anchor'&&reason==='out_of_order')return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Offer only this exact self-contained practice invitation: '+singleQuestion+' Wait for an actual answer. Do not ask a separate variant or readiness question. Never begin practice or read this event aloud.'}}
  if(compact&&field.id==='neutral_anchor'&&reason==='variant_declined')return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Field: neutral_anchor. Repair reason: variant_declined. Acknowledge that the tentative idea did not suit them, without repeating or defending it. Invite a different explicit neutral choice once with this exact open question: '+field.questionVariants.at(-1)+' Listen. An unspecified yes to this open question is not a choice. They may skip or stop. Never begin practice or read this event aloud.'}}
  const wording=index===0&&resumeField?expressRelaxResumeReadiness(spec.locale):field.questionVariants?.find(q=>!lastQuestion||!norm(lastQuestion).endsWith(norm(q)))||field.question
  const permission=['start_permission','practice_permission',...(deepRest?[DEEP_REST_FIELD]:[])].includes(field.id)
  const prefix=dialogueRepairPrefix(reason,spec.locale)
  const context=index>permissionIndex?'Do not restart practice.':'Do not start practice.'
  const concreteRepair=!varied&&spec.coachId==='harry'&&field.id==='coach_reflection'&&reason==='repeat'?(spec.locale==='ru'?'Explain in plain Russian: «Например, можно слегка согнуть пальцы и сразу отпустить их. Так проще заметить, когда мышцы отдыхают. Можно ничего не напрягать». ':'Explain concretely: “For example, you can gently close your fingers, then let them rest. You can also skip the movement.” '):''
  const guidance=permission?'Use a warm neutral tone; keep the full authored permission question exact and separate, without a spoken prefix. Do not pressure or repeat the invitation again if consent remains unclear.':'Say this brief localized acknowledgment naturally: '+prefix+' Respond to a direct general question within scope if asked; never recite answer categories or require exact keywords. Clarify naturally with at most one neutral example if needed. '+(compact?'Explain the chosen exercise in plain language. ':relaxTransitionInstruction(spec.coachId,field.id,spec.locale,{repair:true}))+' '+concreteRepair+' Then '
  const finish=permission?' Ask ONLY this unanswered question now, exactly, then listen: ':'ask ONLY this unanswered question now, exactly, then listen: '
  return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] '+context+' Field: '+field.id+'. Repair reason: '+reason+'. '+guidance+finish+wording+' Never quote an unverified answer. If still unclear, leave the field unresolved; offer a skip only where permitted, or finish without practice when consent is unresolved. Do not read this control event aloud.'}}
 }

 // Pre-output preview only. It cannot accept a protocol row or grant
 // permission: the original observed complete-turn reducer does that later.
 function planHumanReply(text,{rejected=false}={}){
  const field=spec.fields[index],reason=dialogueRepairReason({text,rejected})
  const base=EXPRESS_TURN_REACTION_RULE+' Respond in the selected language and your individual coaching style. This is conversation, not a questionnaire. Use one short warm, concrete acknowledgment of the meaning of the understood neutral answer, not a slogan or generic praise. Never read a list of answer choices or demand exact keywords. If needed offer at most one relevant neutral example and allow a skip where authorized. Answer a direct general question briefly within scope before the next question. No personal emotional or health classification, no invented facts, no saved result. '+(spec.coachId?(compact?EXPRESS_ATTUNEMENT_RULE+' ':continuityRule+' '):'')
  if(reason==='stop')return {scene:'calm',instruction:base+'Respect the explicit stop. Do not ask another question or start practice.'}
  if(!field)return {scene:'calm',instruction:base+'The conversation has no remaining authorized question. Close briefly; do not reopen it.'}
  const permission=['start_permission','practice_permission',...(deepRest?[DEEP_REST_FIELD]:[])].includes(field.id)
  if(!pending){
   if(canPractice())return {scene:'calm',instruction:base+'The participant has spoken during the exercise. Stop the current instruction, respond to their actual neutral request and ask no new question except this exact feedback question if suitable: '+field.question}
   if(singleOfferIssued&&field.id==='practice_permission')return {scene:'calm',instruction:base+'The single practice invitation remains unresolved. Do not repeat or rephrase it or begin practice. Wait or close gently.'}
   return {scene:'curiosity',instruction:base+'No delivered question is currently bound to the input. Do not record or infer an answer. Ask only the current question exactly: '+(index===0&&resumeField?expressRelaxResumeReadiness(spec.locale):varied&&field.id==='neutral_anchor'?singleQuestion:field.question)}
  }
  if(permission){
   // Even a clear preview is not permission. Acknowledge now; actual
   // completed-turn capture decides whether the app may issue continuation.
   return {scene:'calm',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for the application verified continuation. Do not speak, announce agreement, ask another question or give any exercise instruction. The application will verify the actual completed reply. No further function call.'}
  }
  // Personal reflection and its reception, plus feedback about the exercise,
  // must use the completed reply rather than a provisional ASR prefix.
  if(compact&&field.id==='neutral_anchor')return {scene:'calm',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for verification of the completed neutral choice. Do not speak, infer a choice or ask permission yet.'}
  if(spec.coachId&&['opening_preference','support_focus'].includes(field.id))return {scene:'empathy',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for the application verified continuation. Do not speak, infer a preference, ask another question or begin practice. The application will verify the completed preference before moving to the next question. No further function call.'}
  if(spec.coachId&&['coach_reflection','practice_feedback'].includes(field.id))return {scene:'calm',awaitVerification:field.id,holdAudio:true,instruction:'Wait silently for the application verified continuation. Do not speak, infer the reaction or report a result, ask another question or begin practice. The application will verify the completed reply. No further function call.'}
  const result=rejected?null:choice(field,text,spec.locale,lastQuestion)
  if(!result){
   if(corrected.has(field.id))return {scene:'calm',instruction:base+'The clarification remains unresolved. Do not repeat it or infer consent. Respect an explicit skip only where allowed; otherwise leave the field open and do not begin practice.'}
   corrected.add(field.id)
   const wording=field.questionVariants?.find(q=>!lastQuestion||!norm(lastQuestion).endsWith(norm(q)))||field.question
   return {scene:'curiosity',instruction:base+(permission?'Keep the permission question exact, separate and nonpressuring after a brief grounded acknowledgment: ':'Use this brief acknowledgment: '+dialogueRepairPrefix(protocolFieldRepairReason({text,rejected,formatMismatch:true,neutralChoice:true}),spec.locale)+' '+relaxTransitionInstruction(spec.coachId,field.id,spec.locale,{repair:true})+' Then ask only: ')+wording+' Wait for the actual answer.'}
  }
  const next=result.status==='skipped'&&field.id==='neutral_anchor'?spec.fields[followupIndex]:spec.fields[index+1]
  if(!next)return {scene:'closure',instruction:base+'Briefly acknowledge the final neutral answer and close. Do not restart practice.'}
  const nextPermission=['start_permission','practice_permission'].includes(next.id)
  // Only exact allowlisted values leave this controller, never client text.
  const value=result.status==='candidate'?result.value:null
  const reflection=field.id==='coach_reflection'?(value===null?'Respect the explicit skip without asking again. ':value===field.options[1].value?'Thank them for the correction; do not defend the perspective or infer why it did not fit. Adapt gently to the chosen neutral exercise preference. ':'Acknowledge that the perspective fit, without treating it as permission or a claim of improvement. '):value===null?'Respect the explicit skip. ':nextPermission?'Acknowledge the actual reply and give one brief grounded character observation before the exact separate permission question. ':'Reflect the meaning of the neutral choice '+JSON.stringify(value)+' in your unique voice before the next question; do not interpret it as a personal emotion or symptom. '
  return {scene:field.id==='practice_feedback'&&field.options[2]?.value===value?'empathy':'calm',instruction:base+reflection+(nextPermission?'':relaxTransitionInstruction(spec.coachId,next.id,spec.locale))+'Ask exactly one question and wait: '+next.question+' Never begin the practice on this turn.'}
 }
 function verifiedContinuation(fieldId){
  if(deepRest&&fieldId===DEEP_REST_FIELD){
   if(affirmative(fieldId)&&index===spec.fields.length)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness to finish is verified. Thank the person warmly and say a short farewell. Never claim a result or restart practice.'}}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness to finish is not established. Acknowledge warmly, leave space and wait; no farewell or repeated question. Respect explicit stop.'}}
  }
  if(deepRest&&fieldId==='practice_feedback'&&spec.fields[index]?.id===DEEP_REST_FIELD)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Acknowledge actual feedback gently, without inventing an outcome. Personal ratings are handled separately by the first-party UI. Ask exactly this one standalone finish question: '+deepRestQuestion(spec.locale)+' Wait for its own reply; no rating request, other question or farewell before explicit confirmation.'}}
  if(compact&&fieldId==='opening_preference'){
   const next=spec.fields[index],answer=answers.get(fieldId)
   if(varied&&next?.id==='neutral_anchor'&&answer)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] First give a specific warm declarative response to the actual completed state or honor the explicit skip. Then ask exactly this ONE named practice invitation: '+singleQuestion+' Wait for the actual reply. Do not ask whether the same variant fits, offer a second confirmation, begin practice or read this event aloud.'}}
   if(next?.id==='neutral_anchor'&&answer){const verified=answer.status==='candidate'?JSON.stringify(answer.value):'explicitly skipped';const offer=!varied&&spec.coachId==='harry'&&['Усталость','Tired','Уже спокойнее','Already calmer'].includes(answer.value)?harryPassiveQuestion[spec.locale]:next.question;return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] EMOTIONAL REFLECTION'+(previousEdition?'':' (a separate conversational step before the next question)')+': give one warm, concrete sentence reflecting the actual completed broad reply, not an inferred feeling: '+verified+'. If skipped, honor the choice without inventing a state. Then share one brief relevant first-person observation grounded in this coach’s editorial method, not a human memory. Only after this offer the authored tentative hypothesis in its entirety, as a possibility rather than a diagnosis: '+offer+' Wait for the answer. The participant may explicitly correct the proposed variant. Never ask a second question, begin practice, or read this event aloud.'}}}
   if(!next)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop; close warmly without practice or another question.'}}
   if(next.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Accept the unresolved reply; invite a skip only if welcome or close kindly without pressure. Never invent a state.'}}
  }
  if(compact&&fieldId==='neutral_anchor'){
   const next=spec.fields[index],answer=answers.get(fieldId)
   if(next?.id==='practice_permission'&&answer?.status==='candidate')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The selected neutral preference is verified. Acknowledge the chosen form of rest warmly and naturally; do not assert an emotion. Share one short relevant character observation before the separate practice question. Adapt the assigned method only to this choice: '+JSON.stringify(answer.value)+'. '+(deepRest?deepRestPracticeOffer(spec.coachId,spec.locale,spec.releaseId)+' The optional private baseline is handled separately by first-party UI; do not add a rating request to the permission turn. ':'')+'Ask exactly the separate authored invitation and listen: '+next.question+' Never begin practice or read this event aloud.'}}
   if(!next)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop or skip; close kindly without practice or another question.'}}
   if(next.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Leave the choice unresolved and close kindly without practice or pressure.'}}
  }
  if(compact&&fieldId==='practice_feedback'&&index===spec.fields.length){
   const answer=answers.get(fieldId),field=spec.fields.find(f=>f.id===fieldId)
   const context=answer?.status==='skipped'?'skip':['comfortable','neutral','uncomfortable'][field?.options.findIndex(o=>o.value===answer?.value)]
   const cue=context?(spec.coachId==='caesar'?caesarMiniReaction(spec.locale,context):selectLivingCoachReactionCue(spec.coachId,spec.locale,context)):null
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Close warmly in one short sentence. '+(cue?'Optional reaction to the verified reply: '+cue.text:'No verified feedback; do not infer a result.')+' No further question, homework or claim of completion. Never read this event aloud.'}}
  }
  if(spec.coachId&&fieldId==='opening_preference'){
   const field=spec.fields[index],answer=answers.get(fieldId)
   if(field?.id==='support_focus'&&answer){
    const meaning=answer.status==='candidate'?JSON.stringify(answer.value):'explicitly skipped'
    return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Reflect the meaning of the completed neutral current-state reply in your own voice, without assuming any emotion. Verified neutral preference: '+meaning+'. '+relaxTransitionInstruction(spec.coachId,field.id,spec.locale)+' Ask exactly this one question and listen: '+field.question+' Never begin practice or read this event aloud.'}}
   }
   if(!field&&!answer)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop. Close kindly without another question, exercise or result claim. Never read this event aloud.'}}
   if(field?.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The preference remains unclear. Leave it unresolved, offer an explicit skip if welcome or close kindly without practice. Never invent a preference or read this event aloud.'}}
  }
  if(spec.coachId&&fieldId==='support_focus'){
   const field=spec.fields[index]
   if(field?.id==='neutral_anchor'&&answers.has('support_focus')){
    const answer=answers.get('support_focus'),definition=spec.fields.find(f=>f.id==='support_focus')
    const optionIndex=answer?.status==='candidate'?definition.options.findIndex(o=>o.value===answer.value):-1
    const verified=optionIndex>=0?JSON.stringify(answer.value):'none; skipped'
    return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Acknowledge the completed neutral focus in the coach’s own voice, without repeating opening wisdom or inventing feelings. Verified neutral focus: '+verified+'. '+(optionIndex>=0?'Adapt the method to this preference. ':'Respect the skip. ')+'Invite the optional private baseline using this exact localized statement: '+expressRelaxBaselineInvitation(spec.locale)+' Give the participant space to use the private field, never request the score aloud or claim it was recorded. '+relaxTransitionInstruction(spec.coachId,field.id,spec.locale)+' Then ask exactly this one question and listen: '+field.question+' Never begin practice or read the control event aloud.'}}
   }
   if(field?.id!=='support_focus')return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The preference remains unclear. Leave it unresolved, offer an explicit skip if welcome or close kindly without practice. Never invent a preference or read this event aloud.'}}
  }
  if(spec.coachId&&['coach_reflection','practice_feedback'].includes(fieldId)){
   const field=spec.fields[index],answer=answers.get(fieldId),definition=spec.fields.find(f=>f.id===fieldId)
   const nextId=fieldId==='coach_reflection'?'opening_preference':'practice_followup'
   if(field?.id===nextId&&answer&&definition){
    const optionIndex=answer.status==='candidate'?definition.options.findIndex(o=>o.value===answer.value):-1
    const context=answer.status==='skipped'?'skip':(fieldId==='coach_reflection'?['fits','disagreement']:['comfortable','neutral','uncomfortable'])[optionIndex]
    const cue=spec.coachId==='caesar'?caesarMiniReaction(spec.locale,context):selectLivingCoachReactionCue(spec.coachId,spec.locale,context)
    if(!cue)return null
    const boundary=fieldId==='coach_reflection'?'React in your unique character voice to the actual agreement or disagreement with genuine warmth, not generic praise. Never treat this response as practice permission; do not defend a disagreement.':'Never claim improvement, infer a feeling, or restart the exercise.'
    return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Give one short natural acknowledgment in the selected language, based only on the completed neutral answer. Then offer one brief relevant first-person character observation, not a fabricated memory; adapt this optional example without an extra question: '+cue.text+' '+boundary+' Do not list answer choices. '+(fieldId==='coach_reflection'?(compact?' Use the gentle state invitation as a brief natural follow-up, not an interview. Address disagreement before asking anything new. ':relaxTransitionInstruction(spec.coachId,field.id,spec.locale)):'')+' Then ask exactly this one authored question and listen: '+field.question+' Never begin practice or read the control event aloud.'}}
   }
   if(!field&&!answer)return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the stop. Close kindly without another question, exercise or result claim. Never read this control event aloud.'}}
   if(field?.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The response remains unclear. Leave it unresolved and close kindly without another question, exercise or result claim. Never read this control event aloud.'}}
  }
  if(!['start_permission','practice_permission'].includes(fieldId))return null
  const field=spec.fields[index],accepted=affirmative(fieldId)
  if(!accepted){
   // Refusal/skip is a real decision; an unresolved answer is not.
   if(answers.has(fieldId))return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Respect the participant’s decision. Thank them warmly and close briefly without practice, pressure or another question. Never read the control event aloud.'}}
   if(field?.id!==fieldId)return null
   if(!corrected.has(fieldId)){correction=correction||'recognition';return nextCorrection()}
   return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The permission remains unresolved after clarification. Close briefly and kindly without practice, another invitation, pressure or any claim of completion. Never read the control event aloud.'}}
  }
  if(previousEdition&&directState&&fieldId==='start_permission'&&field?.id==='opening_preference')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness is verified. Acknowledge the reply warmly, offer one short relevant authorial observation from Samir’s approach, then ask this single question without asking for agreement with the philosophy: '+field.question+' Wait. Never begin practice or read this control aloud.'}}
  if(directState&&fieldId==='start_permission'&&field?.id==='opening_preference')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness is verified. First give a standalone warm acknowledgment; only if useful, add one short relevant authorial observation without repeating the introductory method, adapted from this coach’s perspective: '+(varied?.perspective||expressAttunementText(spec.coachId,spec.locale,'perspective'))+' Give permission to take their time and not explain personal details. Only now ask this single current-state question without asking for agreement with the philosophy: '+field.question+' Wait. Never begin practice or read this control aloud.'}}
  if(compact&&fieldId==='start_permission'&&field?.id==='coach_reflection')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Readiness is verified. Offer this character-specific authorial perspective in one short concrete sentence; adapt it to the conversation and do not repeat a phrase already spoken: '+(varied?.perspective||expressAttunementText(spec.coachId,spec.locale,'perspective'))+' Ask exactly this one invitation: '+field.question+' Wait for the reply. Do not ask a second question, infer agreement or begin practice. Never read this event aloud.'}}
  if(varied&&fieldId==='start_permission'&&resumeField&&field?.id==='neutral_anchor')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Resume at this single named practice invitation: '+singleQuestion+' Wait for actual explicit permission. No other variant or readiness confirmation. Do not begin practice or read this event aloud.'}}
  if(compact&&fieldId==='start_permission'&&resumeField&&field?.id==='neutral_anchor')return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] Welcome back. Without assuming any prior state or consent, offer the authored neutral possibility: '+field.question+' Wait for an explicit choice. Do not begin practice. Never read this event aloud.'}}
  if(fieldId==='start_permission'&&field&&(field.id===(spec.coachId?'coach_reflection':'opening_preference')||(resumeField&&field.id===resumeField)))return {realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] The application has validated the readiness reply. Acknowledge warmly. '+(spec.coachId&&field.id==='coach_reflection'?'Present the authorial perspective before asking about the client, in your own character voice using this idea: '+expressRelaxContactBridge(spec.coachId,spec.locale)+' ':'')+'Ask only this exact next question: '+field.question+' Then listen. Never read the control event aloud.'}}
  if(fieldId==='practice_permission'&&canPractice())return {realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — NOT HUMAN SPEECH OR CONSENT] The application has validated the complete neutral readiness and practice replies. Acknowledge the actual affirmative reply warmly, share one brief relevant character perspective without delaying or repeating the invitation, then begin only the assigned optional general exercise now with ONE short spoken cue and quiet space. The verified variant is '+JSON.stringify(answers.get('neutral_anchor')?.value)+'. '+(deepRest?'Speak the first authored block slowly, with optional imagery and the verified literal anchor: '+deepRestScript(spec.coachId,spec.locale,spec.releaseId)[0]+' Then allow quiet space; wait for application pacing before any next block. ':'')+'Use only that variant; do not substitute another movement or exercise. No new question, no personal details, stop if interrupted. Never read this control event aloud.'}}
  return null
 }

 function noteApplicationCue(cue){
  const text=cue?.realtimeInput?.text
  if(typeof text!=='string'||!canPractice())return
  if(text.startsWith('[APPLICATION VERIFIED PRACTICE START —'))dialogueStage='ground'
  if(text.startsWith('[APPLICATION PRACTICE PACING —')&&text.includes('Gently speak a brief return-to-the-room cue'))dialogueStage='integration'
 }
 return {snapshot,observe,resetBoundary,stageId:()=>stage,dialogueStageId:()=>dialogueStage,noteApplicationCue,checkpointCursor:()=>spec.coachId?cursor:null,canPractice,nextCorrection,planHumanReply,verifiedContinuation}
}
