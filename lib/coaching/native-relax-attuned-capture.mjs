// Version-specific adapter to the existing native capture/Director interface.
// Held editions only: no registration, storage, provider or admission here.
import {attunedPracticePacer} from './native-relax-attuned-pacing.mjs';
import {attunedRestScenario,ATTUNED_DEPTH_RELEASE,resolveAttunedRestPlan,attunedRestBeatCue,attunedRestClosingStep,attunedRestTensionResult} from './express-relax-attuned-depth.mjs';
import {isAttunedRelaxRatingRelease,attunedRatingCheckpoint} from './express-relax-private-rating.mjs';
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs';
import {dialogueRepairReason} from './coach-dialogue-clarification.mjs';
import {nativeConsentReplyText} from './native-consent-caption.mjs';
import {nativeFinishAffirmative} from './native-completion-consent.mjs';
import {validTensionRating} from './relax-tension-rating.mjs';
const keys=['releaseId','sessionId','attemptId','coachId','locale','revision'];
const same=(a,b)=>!!a&&!!b&&keys.every(k=>a[k]===b[k]);
const validId=v=>typeof v==='string'&&v.trim().length>0&&v.length<=160;
const norm=v=>typeof v==='string'?v.normalize('NFKC').toLowerCase().replace(/ё/gu,'е').replace(/[«»“”"'’.,!?¿？…:;–—-]+/gu,' ').replace(/\s+/gu,' ').trim():'';
const copy={
 ru:{labels:['Самочувствие','Отношение к методу','Согласие на практику','Фокус практики','Исходная оценка','Повторная оценка','Что изменилось','Самочувствие после','Обратная связь','Завершение'],answered:'Ответ получен',aligned:'Подход близок',accepted:'Согласие получено',rated:'Оценка отмечена',skip:['пропустить','пропускаю','пропущу','пропустить оценку','пропускаю оценку','не хочу отвечать','пропущу оценку'],yes:['да','да конечно','конечно','подходит','да подходит','да мне подходит','близок','да близок','да мне близок','мне близко','мне подходит','мне это близко','мне близок такой подход','да мне близко','откликается','согласен','согласна'],permission:['да','давай','да попробуем','хочу попробовать','да хочу','да хочу попробовать','давайте','ну давай','ну давайте','да давайте','да конечно','согласен','согласна','да пожалуйста','да готов','да готова'],no:['нет','мне не подходит','нет сейчас не хочу','нет не хочу','мне не близко','не близок','не хочу','нет спасибо','не надо','не подходит','не близко','не сейчас','не готов','не готова'],prefixes:['давайте','я выбираю','мне ближе','мне удобнее','мне хотелось бы','хочу','лучше']},
 en:{labels:['Current state','Response to method','Practice permission','Practice focus','Baseline check','Follow-up check','What changed','Current feelings','Practice feedback','Finish'],answered:'Answered',aligned:'Approach fits',accepted:'Permission given',rated:'Rating marked',skip:['skip','pass','rather not answer','skip rating'],yes:['yes','yes it does','it does','sounds good','that sounds good','yes it feels right','yes it fits','it fits','it resonates','that sounds right','that fits','i agree','that works for me'],permission:['yes','yes please','i would','yes i would','sure','please do','lets do it','yes lets do it','i agree','yes i am ready'],no:['no','no thanks','no thank you','it does not fit','i would rather not','not now','not for me','not ready','i do not want to','does not fit','not really'],prefixes:['i choose','i prefer','i would like to','i d like','i d prefer','i would prefer','i would like','lets','rather']},
 es:{labels:['Estado actual','Respuesta al método','Consentimiento','Foco','Tensión antes','Tensión después','Qué cambió','Estado posterior','Comentarios','Finalizar'],answered:'Respuesta recibida',aligned:'El enfoque encaja',accepted:'Consentimiento recibido',rated:'Valoración indicada',skip:[],yes:[],permission:[],no:[],prefixes:[]}
};
const aliases={
 ru:{chair:['стул','кресло','на стуле','в кресле'],floor:['пол','стопы','пол под ногами'],other:['другая опора','другую опору'],rest:['просто отдых','просто отдохнуть','просто отдохнем','отдохнем','без фокуса','ничего не делать','отдых'],hurry:['спешка','спешку','торопиться'],action:['действовать','действия','действие'],prove:['доказывать','желание что-то доказать','что-то доказать','доказать'],room:['комната','в комнате','остаться в комнате','останемся в комнате','уютную комнату','реальная комната','уютная комната'],image:['образ','представить место','спокойное место','представить спокойное место','представим спокойное место'],garden:['сад','в саду'],shore:['берег','на берегу','море'],real:['реальное окружение','без воображения','без образа'],planning:['планировать','планы'],decisions:['решения','принимать решения'],tasks:['задачи','груз задач'],space:['пространство'],support:['опора','опору','внешняя опора','внешнюю опору'],body:['тело','все тело','тело целиком']},
 en:{chair:['chair','a chair','seat','the chair'],floor:['floor','feet','the floor'],other:['other support','another support'],rest:['rest','simple rest','just rest','simply rest','no focus'],hurry:['hurry','rushing'],action:['act','action'],prove:['prove','proving something'],room:['room','this room','a cozy room','the room','cozy room'],image:['image','an imagined place','imagined place','imagine a place'],garden:['garden','a garden','the garden'],shore:['shore','the shore','beach'],real:['real surroundings','no imagery','without imagery'],planning:['planning','plans'],decisions:['decisions','making decisions'],tasks:['tasks','weight of tasks'],space:['space','space around you','space around me'],support:['support','external support'],body:['body','your whole body','my whole body','whole body']}
};
function selectFocus(s,c,text){
  const value=norm(text),forms=new Set([value]);
  for(const p of c.prefixes)if(value.startsWith(p+' '))forms.add(value.slice(p.length+1));
  const matches=s.choices.filter(x=>[x.label,...(aliases[s.locale]?.[x.id]||[])].some(v=>forms.has(norm(v))));
  return matches.length===1?matches[0].id:null;
 }
// The draft can reproduce only neutral informational choices, never any
// permissions, classifications of wellbeing or personal numeric answers.
export function attunedDraftChoice(spec,field,text){
 const s=nativeAttunedRelaxScenario(spec),c=copy[spec.locale]
 if(!s||!c||s.status!=='course'||!['ru','en'].includes(spec.locale)||typeof text!=='string')return null
 const v=norm(nativeConsentReplyText(text,s.locale))
 if(!v||/[«»“”„"‘]|^\s*['’]|['’]\s*[.!…]*$/u.test(text))return null
 let value
 if(field.id==='practice_focus')value=s.choices.find(x=>x.id===selectFocus(s,c,text))?.label
 else if(field.id==='method_resonance'&&c.yes.includes(v))value=c.aligned
 else if(['current_state','change_observation','final_state','feedback'].includes(field.id)&&!['да','нет','yes','no'].includes(v)){
   if(c.skip.includes(v))return {status:'skipped',value:''}
   value=c.answered
 }
 return value?{status:'candidate',value}:null
}
export const nativeAttunedRelaxScenario=spec=>isAttunedRelaxRatingRelease(spec?.releaseId)?attunedRestScenario(spec.coachId,spec.locale,spec.releaseId===ATTUNED_DEPTH_RELEASE?'depth':'express'):null;
export function nativeAttunedReadSnapshot(id,spec){
 const s=nativeAttunedRelaxScenario(spec);
 if(!s||s.status!=='course'||!['ru','en'].includes(spec.locale)||spec.program!=='anti-stress'||
  spec.courseSessionId!=='anti_stress_mini'||spec.mode!=='relax-preferences'||!spec.compactExpress)throw Error('NATIVE_ATTUNED_RELAX_SPEC');
 return {id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,mode:spec.mode,
  coachId:spec.coachId,releaseId:spec.releaseId,protocolCourseId:spec.protocolCourseId,protocolSessionId:spec.protocolSessionId,total:spec.fields.length,rows:[]};
}
function fieldDefinitions(s){
 const c=copy[s.locale],make=(id,stage,question,values,i)=>({id,stage,label:c.labels[i],kind:'text',question,requireExplicitChoice:true,options:values.map(value=>({value,answers:[value]}))});
 return [
  make('current_state','contact',s.opening[0].question,[c.answered],0),make('method_resonance','state',s.opening[1].question,[c.aligned],1),
  make('practice_permission','need',s.opening[2].question,[c.accepted],2),make('practice_focus','resource',s.opening[3].question,s.choices.map(x=>x.label),3),
  make('baseline_tension','resource',s.opening[4].question,[c.rated],4),make('post_rating','integration',s.closure.ratingInvitation,[c.rated],5),
  make('change_observation','integration',s.closure.feedbackQuestion,[c.answered],6),make('final_state','integration',s.closure.finalStateQuestion,[c.answered],7),
  make('feedback','integration',s.closure.processFeedbackQuestion,[c.answered],8),make('finish','integration',s.closure.finishQuestion,[c.accepted],9)
 ];
}
export function nativeAttunedRelaxProtocolFields(spec){const s=nativeAttunedRelaxScenario(spec);return s?fieldDefinitions(s):null;}
export function nativeAttunedRelaxCaptureInstruction(spec){
 const s=nativeAttunedRelaxScenario(spec);if(!s)return null;
 return 'ATTUNED EXPRESS RELAX — FIVE VERIFIED OPENING CHECKPOINTS: '+s.opening.map((q,i)=>(i+1)+'. '+(q.lead?q.lead+' ':'')+q.question).join(' | ')+
 '. Be warm and unhurried. Speak only the application-authorized question, after empathically acknowledging the actual preceding reply. Method response and practice consent are distinct. Never infer a focus or start from consent alone. Numeric ratings belong to private UI. No meditation before the separate authorized practice cue, no next fragment before the application. After verified return use separate post-rating, observed change, current state, feedback and explicit finish. Never invent an outcome, personal details or consent. Stop on request.';
}
export function createNativeAttunedRelaxCapture(id,spec,{attunedScope,readHumanSpeech,resumeCursor=null,progress=null}={}){
 const s=nativeAttunedRelaxScenario(spec),scope=attunedScope;
 // Existing seven course candidates, RU/EN only. New-persona and recovery
 // admission remain held until actual journal/cursor/player integration.
 if(!s||spec.program!=='anti-stress'||spec.courseSessionId!=='anti_stress_mini'||spec.protocolCourseId!=='express-relax'||spec.protocolSessionId!=='express_relax_'+spec.coachId||s.status!=='course'||s.requiresBodyAssessment||!['ru','en'].includes(s.locale)||spec.mode!=='relax-preferences'||spec.compactExpress!==true||
  resumeCursor!==null||progress!==null||!scope||scope.readinessVerified!==true||scope.releaseId!==spec.releaseId||scope.sessionId!==id||scope.coachId!==spec.coachId||scope.locale!==spec.locale||
  !validId(id)||!validId(scope.attemptId)||!Number.isSafeInteger(scope.revision)||scope.revision<=0)throw Error('NATIVE_ATTUNED_RELAX_HELD');
 const fields=fieldDefinitions(s);
 if(!Array.isArray(spec.fields)||spec.fields.length!==fields.length||!fields.every((f,i)=>spec.fields[i].id===f.id&&spec.fields[i].question===f.question&&spec.fields[i].label===f.label))throw Error('NATIVE_ATTUNED_RELAX_SPEC');
 const fixedScope=Object.freeze({...scope}),c=copy[s.locale],transcript=createAntiStressObservedTranscript(),opening=[],closing=[],bodyRows=[];
 let declined=false,seq=0,delivery=null,stopped=false,pending=null,candidate=null,heardAudio=false,played=false,drained=false,mic=false,finalInput=false,lastResolved=null,repair=null;
 const repaired=new Set();
 const permissionPause=s.locale==='ru'?'Можно не спешить. Начнём, только если вы сами этого захотите.':'Take your time. We will start only if you want to.';
 const next=()=>stopped?null:opening.length<5?{...s.opening[opening.length],kind:opening.length===4?'private-ui':'human'}:delivery?attunedRestClosingStep(fixedScope,opening,bodyRows,delivery,closing):null;
 const baseRow=fieldId=>({...fixedScope,fieldId,sequence:++seq,verified:true});
 const target=()=>opening[3]?.focusId==='rest'?'general':opening[3]?.focusId?'focus:'+opening[3].focusId:null;
 const plan=()=>!stopped&&opening.length===5?resolveAttunedRestPlan(fixedScope,opening,bodyRows):null;
 const canPractice=()=>!delivery&&!!plan();
 const base=nativeAttunedReadSnapshot(id,spec);
 function snapshot(){
  const rows=[...opening,...closing].filter(r=>r.fieldId!=='return').map(r=>{
   const f=fields.find(f=>f.id===r.fieldId);
   const value=r.outcome==='skipped'?'':r.fieldId==='practice_focus'?s.choices.find(x=>x.id===r.focusId)?.label:r.fieldId==='method_resonance'?c.aligned:['practice_permission','finish'].includes(r.fieldId)?c.accepted:['baseline_tension','post_rating'].includes(r.fieldId)?c.rated:c.answered;
   return {fieldId:f.id,label:f.label,status:r.outcome==='skipped'?'skipped':'candidate',value};
  });
  // No numeric score or arbitrary human speech in public neutral rows.
  return {...base,rows,...(delivery?.incompleteAcknowledged?{incompletePractice:true}:{})};
 }
 function cueForCurrent(){
  const f=next();if(!f||f.id==='closed')return null;
  const utterance=[f.lead,f.question??f.text].filter(Boolean).join(' ');
  const response=['practice_permission','finish'].includes(f.id)?'Acknowledge the reply in a separate short sentence. Then speak the exact question as its own sentence. ':f.id==='current_state'?'Introduce yourself briefly as the selected AI coach, warmly, without another question. ':f.id==='return'?'Gently reorient the listener without asking a question. ':'First respond warmly to the actual preceding reply without inventing a feeling or result. ';
  return utterance?{realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] '+response+'Speak this exact authored checkpoint in the selected language, slowly: '+utterance+' Wait for the application or the actual reply. No other question, practice or farewell. Never read this control event aloud.'}}:null;
 }
 const exactCaption=(f,text)=>{
  if(!f||typeof text!=='string'||!text.trim())return false;
  const expected=[f.lead,f.question??f.text].filter(Boolean).join(' '),actual=norm(text),wanted=norm(expected);
  if(!wanted||(text.match(/[?？¿]/gu)||[]).length!==(expected.match(/[?？¿]/gu)||[]).length)return false;
  if(/[«»"“”„]/u.test(text))return false;
  if(actual===wanted)return true;
  if(['practice_permission','finish','method_resonance'].includes(f.id)){
   const raw=text.trim(),offset=raw.length-expected.length;
   // An empathy sentence may precede a sensitive checkpoint. Never accept
   // a quotation, a negated suggestion or an example ending in that question.
   if(offset<=0||!raw.endsWith(expected))return false;
   const intro=raw.slice(0,offset).trim();
   return /^[^.!?…]{1,120}[.!…]$/u.test(intro)&&!/(?:например|спраш|представ|если бы|цитир|не скаж|пример|example|would ask|imagine|quot|not asking|if i)/iu.test(intro);
  }
  return actual.endsWith(' '+wanted)&&!/(?:for example|if i asked|would ask|например|если бы|спросил)/u.test(actual.slice(0,-wanted.length));
 };
 const clearAudio=()=>{candidate=null;heardAudio=false;played=false;drained=false;};
 function delivered(){
  if(!candidate||!heardAudio||!played||!drained||next()?.id!==candidate.id)return false;
  const f=candidate;clearAudio();
  if(f.id==='return'){closing.push({...baseRow('return'),source:'player',audioDrained:true});lastResolved='return';}
  else pending=f;
  return true;
 }
 function noteAudio(){if(!stopped){heardAudio=true;drained=false;}}
 function playbackStart(){if(heardAudio&&!stopped)played=true;}
 function playbackEnd(){if(!heardAudio||!played||stopped)return false;drained=true;return delivered();}
 function resetBoundary({preserveQuestion=false}={}){
  transcript.reset();clearAudio();mic=false;finalInput=false;repair=null;lastResolved=null;
  if(!preserveQuestion){pending=null;if(opening.length===5&&!delivery)stopped=true;}
 }
 function assessmentCheckpoint(){
  const f=next(),t=target();
  if(!f||pending?.id!==f.id||!t||!['baseline_tension','post_rating'].includes(f.id))return null;
  return {scope:fixedScope,when:f.id==='baseline_tension'?'before':'after',sequence:seq+1,target:t,topic:'general'};
 }
 function submitAssessmentDecision(row){
  const a=assessmentCheckpoint(),checkpoint=a&&attunedRatingCheckpoint(spec,snapshot(),a,a.when);
  if(!checkpoint||!same(row,fixedScope)||!Object.keys(checkpoint).every(k=>row[k]===checkpoint[k])||
   !['rated','skipped'].includes(row.outcome)||row.outcome==='rated'&&(!validTensionRating(row.ratingValue)||row.ratingTarget!==a.target))return false;
  const accepted={...baseRow(checkpoint.fieldId),source:'private-ui',finalInput:true,outcome:row.outcome,...(row.outcome==='rated'?{ratingValue:row.ratingValue,ratingTarget:row.ratingTarget}:{})};
  const values=checkpoint.fieldId==='baseline_tension'?opening:closing;values.push(accepted);
  if(values===opening?!plan():!attunedRestClosingStep(fixedScope,opening,bodyRows,delivery,closing)){values.pop();seq--;return false;}
  pending=null;lastResolved=checkpoint.fieldId;repair=null;return true;
 }
 function acceptHuman(f,text){
  const v=norm(nativeConsentReplyText(text,s.locale)),reason=dialogueRepairReason({text}),human={source:'human',finalHumanTurn:true};
  if(reason==='stop'){stopped=true;pending=null;return false;}
  // An exact single authored choice may contain "or" in its label.
  // Arbitrary multiple choices never become consent or an inferred focus.
  const selected=f.id==='practice_focus'?selectFocus(s,c,text):null;
  if(['recognition','repeat','correction','uncertain','question'].includes(reason)||reason==='multiple'&&!selected)return false;
  if(/[«»“”„"‘]|^\s*['’]|['’]\s*[.!…]*$/u.test(text)&&['practice_permission','finish','method_resonance','practice_focus'].includes(f.id))return false;
  const skipped=c.skip.includes(v);let row=null;
  if(['current_state','change_observation','final_state','feedback'].includes(f.id)){
   if(skipped||!['да','нет','yes','no'].includes(v))row={...human,outcome:skipped?'skipped':'answered'};
  }else if(f.id==='method_resonance'){
   if(c.no.includes(v)){declined=true;stopped=true;pending=null;return false;}
   if(c.yes.includes(v))row={...human,outcome:'aligned'};
  }else if(f.id==='practice_permission'||f.id==='finish'){
   if(c.no.includes(v)){
    if(f.id==='practice_permission'){declined=true;stopped=true;}
    pending=null;return false;
   }
   if(f.id==='finish'?nativeFinishAffirmative(text,s.locale,true):c.permission.includes(v))row={...human,outcome:'accepted',explicitConsent:true};
  }else if(f.id==='practice_focus'){
   if(selected)row={...human,outcome:selected==='rest'?'rest':'selected',explicitFocus:true,focusId:selected};
  }else if(f.id==='baseline_tension'&&skipped)row={...human,outcome:'skipped'};
  if(!row)return false;
  const values=opening.length<5?opening:closing;values.push({...baseRow(f.id),...row});
  if(values===opening&&opening.length===5&&!plan()||values===closing&&!attunedRestClosingStep(fixedScope,opening,bodyRows,delivery,closing)){values.pop();seq--;return false;}
  pending=null;repair=null;lastResolved=f.id;return true;
 }
 function observe(content,atMs,evidence={}){
  if(stopped||!content||!Number.isSafeInteger(atMs))return null;
  if(content.interrupted===true){resetBoundary({preserveQuestion:!!pending});return null;}
  if(evidence.humanSpeech===true||readHumanSpeech?.()===true)mic=true;
  const caption=content.inputTranscription;
  // The shared microphone gate also accepts a settled segment without a
  // finished flag for conversation. Sensitive choices need explicit finality.
  if(caption?.finished===true||caption?.finished===undefined&&caption?.text?.trim()&&
    ['current_state','change_observation','final_state','feedback'].includes(pending?.id))finalInput=true;
  if(content.inputRejected===true||content.inputTranscription?.finished===false||content.interimInputTranscription?.text)finalInput=false;
  const turns=transcript.observe(content,atMs);let changed=false,coachTurn=false;
  for(const turn of turns){
   if(turn.role==='client'){
    const f=next();
    if(mic&&finalInput&&!turn.rejected&&dialogueRepairReason({text:turn.text})==='stop'){stopped=true;pending=null;clearAudio();}
    else if(f&&pending?.id===f.id&&mic&&finalInput&&!turn.rejected){
     if(acceptHuman(f,turn.text))changed=true;
     else if(!stopped&&!repaired.has(f.id))repair=f.id;
    }else if(f&&pending?.id===f.id&&mic&&!repaired.has(f.id))repair=f.id;
    mic=false;finalInput=false;
   }else if(turn.role==='coach'){
    coachTurn=true;const f=next();
    // Supersede even a previously audible permission question on an
    // intervening question. A late yes cannot answer an old invitation.
    const pause=pending?.id==='practice_permission'&&repaired.has(pending.id)&&norm(turn.text)===norm(permissionPause);
    if(pending&&(/[?？¿]/u.test(turn.text)||!pause&&['practice_permission','method_resonance','finish'].includes(pending.id)))pending=null;
    if(f&&!pending&&heardAudio&&exactCaption(f,turn.text)){candidate=f;lastResolved=null;delivered();}
    else clearAudio();
   }
  }
  if(content.turnComplete===true){mic=false;finalInput=false;if(!coachTurn&&!candidate)clearAudio();}
  return changed?snapshot():null;
 }
 function nextCorrection(){
  if(declined){
   declined=false;
   return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Warmly accept the refusal in one sentence. No persuasion, exercise, follow-up question or completion claim. Leave space for the person.'}};
  }
  if(!repair||stopped)return null;
  const id=repair;repair=null;repaired.add(id);const f=next();
  if(!f||f.id!==id)return null;
  if(id==='finish'&&!pending)return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] The person is not ready to finish. Acknowledge this gently, avoid pressure, and listen. No farewell.'}};
  if(id==='practice_permission')return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Explicit decision unresolved. No practice, new invitation or question. Say only this, then wait: '+permissionPause}};
  if(id==='finish')return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Explicit decision unresolved. Acknowledge without another invitation, exercise, farewell or claim of consent. Wait for a clear voluntary choice.'}};
  if(['baseline_tension','post_rating'].includes(id))return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Keep the optional private rating or skip available. Do not ask for a score aloud or start exercise.'}};
  pending=null;return cueForCurrent();
 }
 function planHumanReply(){
  const f=next();
  return f&&pending?.id===f.id?{instruction:'Wait silently while the application verifies the completed human reply. No question, practice or invented answer.',holdAudio:true,awaitVerification:f.id}:
   {instruction:'Respond warmly to the actual request without moving to another checkpoint or starting practice. Stop on refusal or discomfort.',scene:'calm'};
 }
 function verifiedContinuation(fieldId){if(lastResolved!==fieldId)return nextCorrection();lastResolved=null;return cueForCurrent();}
 function takeContinuation(){return lastResolved===null?null:verifiedContinuation(lastResolved);}
 function practiceCue(beat,pacer){return canPractice()?attunedRestBeatCue(fixedScope,opening,bodyRows,beat,pacer):null;}
 function recordPracticeDelivery(value){
  if(!canPractice()||!same(value,fixedScope)||!attunedRestClosingStep(fixedScope,opening,bodyRows,value,[]))return false;
  delivery={...value,completedBeatIds:Array.isArray(value.completedBeatIds)?value.completedBeatIds.slice():value.completedBeatIds};pending=null;lastResolved='practice_delivery';return true;
 }
 const privateResult=()=>delivery?attunedRestTensionResult(fixedScope,opening,bodyRows,delivery,closing):null;
 const stage=()=>next()?.id==='current_state'?'contact':next()?.id==='method_resonance'?'state':next()?.id==='practice_permission'?'need':next()?.id==='practice_focus'||next()?.id==='baseline_tension'?'resource':opening.length<5||canPractice()?'ground':'integration';
 const capture={snapshot,observe,resetBoundary,noteAudio,playbackStart,playbackEnd,assessmentCheckpoint,submitAssessmentDecision,practiceCue,recordPracticeDelivery,privateResult,
  startCue:()=>opening.length===0&&!pending?cueForCurrent():null,takeContinuation,canPractice,nextCorrection,planHumanReply,verifiedContinuation,
  stageId:stage,dialogueStageId:stage,checkpointCursor:()=>next()?.id==='closed'&&next().completePractice?'complete':null,noteApplicationCue:()=>{},currentCheckpoint:()=>next()?.id??null};
 capture.practicePacer=attunedPracticePacer({capture,scope:fixedScope,opening,bodyRows,plan,readHumanSpeech});
 return capture;
}
