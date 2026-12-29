// Version-specific adapter to the existing native capture/Director interface.
// No registration, storage, provider or admission here.
import {attunedPracticePacer} from './native-relax-attuned-pacing.mjs';
import {attunedRestScenario,ATTUNED_DEPTH_RELEASE,resolveAttunedRestPlan,attunedRestBeatCue,attunedRestClosingStep,attunedRestTensionResult} from './express-relax-attuned-depth.mjs';
import {isAttunedRelaxRatingRelease,attunedRatingCheckpoint} from './express-relax-private-rating.mjs';
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs';
import {dialogueRepairReason} from './coach-dialogue-clarification.mjs';
import {suspectSpokenLanguage} from './coach-speech-evidence.mjs';
import {advanceCoachConversationNeeds} from './coach-conversation-needs.mjs';
import {nativeConsentReplyText,nativePracticePermissionAliases} from './native-consent-caption.mjs';
import {deepRestStandaloneFinishTurn} from './express-deep-rest.mjs';
import {nativeFinishAffirmative} from './native-completion-consent.mjs';
import {validTensionRating} from './relax-tension-rating.mjs';
const keys=['releaseId','sessionId','attemptId','coachId','locale','revision'];
const same=(a,b)=>!!a&&!!b&&keys.every(k=>a[k]===b[k]);
const validId=v=>typeof v==='string'&&v.trim().length>0&&v.length<=160;
const requestsBoundary=n=>n.noAdvice||n.noQuestions||n.listeningRequested||n.repairRequested;
const boundaryWords={
 ru:{listen:'Я слушаю. К вопросам вернёмся, когда вы скажете, что можно.',questions:'Хорошо, без вопросов. Я слушаю.',advice:'Хорошо, без советов. Я слушаю.',repair:'Извините за недопонимание. Я слушаю.'},
 en:{listen:'I’m listening. We can return to questions when you say it’s okay.',questions:'All right, no questions. I’m listening.',advice:'Of course, no advice. I’m listening.',repair:'I may have misunderstood. I’m listening.'}
};
// An arbitrary presentation snapshot can never move a saved practice past
// delivery. Only this admission's live capture owns its checkpoint evidence.
const snapshotCursors=new WeakMap();
// Text rechecks intentionally cannot reproduce a microphone decision or
// private UI action. Retain only rows from this exact live snapshot for
// display, never from a restored draft or a copied presentation.
const liveOnlyFields=new Set(['practice_permission','baseline_tension','post_rating','finish']);
export const attunedLiveDisplayRow=(snapshot,row)=>liveOnlyFields.has(row?.fieldId)&&
 snapshotCursors.get(snapshot)?.liveRows.includes(row)===true;
export const attunedSnapshotCursor=(snapshot,revision,previousCursor)=>{
 const mark=snapshotCursors.get(snapshot);
 if(!mark||mark.revision!==revision||mark.closingOnly&&previousCursor!=='practice_feedback')return null;
 return mark.cursor;
};
const norm=v=>typeof v==='string'?v.normalize('NFKC').toLowerCase().replace(/ё/gu,'е').replace(/[«»“”"'’.,!?¿？…:;–—-]+/gu,' ').replace(/\s+/gu,' ').trim():'';
const copy={
 ru:{labels:['Самочувствие','Отношение к методу','Согласие на практику','Фокус практики','Исходная оценка','Повторная оценка','Что изменилось','Самочувствие после','Обратная связь','Завершение'],answered:'Ответ получен',aligned:'Подход близок',accepted:'Согласие получено',rated:'Оценка отмечена',skip:['пропустить','пропускаю','пропущу','пропустить оценку','пропускаю оценку','не хочу отвечать','пропущу оценку'],yes:['окей','ок','да','да конечно','конечно','подходит','да подходит','да мне подходит','близок','да близок','да мне близок','мне близко','мне подходит','мне это близко','мне близок такой подход','да мне близко','откликается','согласен','согласна'],permission:['да','давай','да попробуем','хочу попробовать','да хочу','да хочу попробовать','давайте','ну давай','ну давайте','да давайте','да конечно','согласен','согласна','да пожалуйста','да готов','да готова'],no:['нет','мне не подходит','нет сейчас не хочу','нет не хочу','мне не близко','не близок','не хочу','нет спасибо','не надо','не подходит','не близко','не сейчас','не готов','не готова'],prefixes:['давайте','я выбираю','мне ближе','мне удобнее','мне хотелось бы','хочу','лучше']},
 en:{labels:['Current state','Response to method','Practice permission','Practice focus','Baseline check','Follow-up check','What changed','Current feelings','Practice feedback','Finish'],answered:'Answered',aligned:'Approach fits',accepted:'Permission given',rated:'Rating marked',skip:['skip','pass','rather not answer','skip rating'],yes:['okay','ok','yes','yes it does','it does','sounds good','that sounds good','yes it feels right','yes it fits','it fits','it resonates','that sounds right','that fits','i agree','that works for me'],permission:['yes','yes please','i would','yes i would','sure','please do','lets do it','yes lets do it','i agree','yes i am ready'],no:['no','no thanks','no thank you','it does not fit','i would rather not','not now','not for me','not ready','i do not want to','does not fit','not really'],prefixes:['i choose','i prefer','i would like to','i d like','i d prefer','i would prefer','i would like','lets','rather']},
 es:{labels:['Estado actual','Respuesta al método','Consentimiento','Foco','Tensión antes','Tensión después','Qué cambió','Estado posterior','Comentarios','Finalizar'],answered:'Respuesta recibida',aligned:'El enfoque encaja',accepted:'Consentimiento recibido',rated:'Valoración indicada',skip:[],yes:[],permission:[],no:[],prefixes:[]}
};
const aliases={
 ru:{monitor:['наблюдение','наблюдать','контроль','наблюдение за всем'],decide:['решения','решение','принятие решений'],chair:['стул','кресло','на стуле','в кресле'],floor:['пол','стопы','пол под ногами'],other:['другая опора','другую опору'],rest:['просто отдых','просто отдохнуть','просто отдохнем','отдохнем','без фокуса','ничего не делать','отдых'],hurry:['спешка','спешку','торопиться'],action:['действовать','действия','действие'],prove:['доказывать','желание что-то доказать','что-то доказать','доказать'],room:['комната','в комнате','остаться в комнате','останемся в комнате','уютную комнату','реальная комната','уютная комната'],image:['образ','представить место','спокойное место','представить спокойное место','представим спокойное место'],garden:['сад','в саду'],shore:['берег','на берегу','море'],real:['реальное окружение','без воображения','без образа'],planning:['планировать','планы'],decisions:['решения','принимать решения'],tasks:['задачи','груз задач'],space:['пространство'],support:['опора','опору','внешняя опора','внешнюю опору'],body:['тело','все тело','тело целиком']},
 en:{monitor:['monitoring','monitor','keeping watch'],decide:['decisions','decision making','deciding'],chair:['chair','a chair','seat','the chair'],floor:['floor','feet','the floor'],other:['other support','another support'],rest:['rest','simple rest','just rest','simply rest','no focus'],hurry:['hurry','rushing'],action:['act','action'],prove:['prove','proving something'],room:['room','this room','a cozy room','the room','cozy room'],image:['image','an imagined place','imagined place','imagine a place'],garden:['garden','a garden','the garden'],shore:['shore','the shore','beach'],real:['real surroundings','no imagery','without imagery'],planning:['planning','plans'],decisions:['decisions','making decisions'],tasks:['tasks','weight of tasks'],space:['space','space around you','space around me'],support:['support','external support'],body:['body','your whole body','my whole body','whole body']}
};
function selectFocus(s,c,text){
  const value=norm(nativeConsentReplyText(text,s.locale)),forms=new Set([value]);
  for(const p of c.prefixes)if(value.startsWith(p+' '))forms.add(value.slice(p.length+1));
  const matches=s.choices.filter(x=>[x.label,...(aliases[s.locale]?.[x.id]||[])].some(v=>forms.has(norm(v))));
  return matches.length===1?matches[0].id:null;
 }
// Only explicit, ordinary nonpersonal descriptors. Preserve the user's
// literal words in the existing raw journal; do not guess a diagnosis,
// derive a score, or convert a negative/ambiguous answer into tension.
const stateChoices={
 ru:[['Напряжение',['стресс','в стрессе','чувствую стресс','напряжение','напряжен','напряжена','немного напряжен','немного напряжена','чувствую напряжение','сильный стресс']],['Усталость',['устал','устала','немного устал','немного устала','усталость']],['Спокойствие',['спокойно','спокоен','спокойна','спокойствие','мне спокойно']],['Хорошее самочувствие',['хорошо','хорошо себя чувствую','чувствую себя хорошо']]],
 en:[['Tension',['stress','stressed','a little stressed','under stress','some stress','feeling stressed','feeling stress','tension','tense','a little tense','feeling tense']],['Tired',['tired','a little tired','feeling tired']],['Calm',['calm','feeling calm','at ease']],['Feeling good',['good','feeling good','fine']]]
};
function stateChoice(locale,text){
 const v=norm(nativeConsentReplyText(text,locale)),forms=[v];
 const prefixes=locale==='ru'?['я сейчас','я','сейчас','ну']:['i am','i feel','right now','well'];
 for(const p of prefixes)if(v.startsWith(p+' '))forms.push(v.slice(p.length+1));
 return stateChoices[locale]?.find(([label,aliases])=>[label,...aliases].some(a=>forms.includes(norm(a))))?.[0]??null;
}
// The draft can reproduce only neutral informational choices, never any
// permissions, diagnoses or personal numeric answers.
export function attunedDraftChoice(spec,field,text){
 const s=nativeAttunedRelaxScenario(spec),c=copy[spec.locale]
 if(!s||!c||s.status!=='course'||!['ru','en'].includes(spec.locale)||typeof text!=='string')return null
 if(suspectSpokenLanguage(text,spec.locale)||requestsBoundary(advanceCoachConversationNeeds(null,text)))return null
 const v=norm(nativeConsentReplyText(text,s.locale))
 if(!v||/[«»“”„"‘]|^\s*['’]|['’]\s*[.!…]*$/u.test(text))return null
 let value
 if(field.id==='practice_focus')value=s.choices.find(x=>x.id===selectFocus(s,c,text))?.label
 else if(field.id==='method_resonance'&&c.yes.includes(v))value=c.aligned
 else if(['current_state','change_observation','final_state','feedback'].includes(field.id)&&!['да','нет','yes','no'].includes(v)){
   if(c.skip.includes(v))return {status:'skipped',value:''}
   value=['current_state','final_state'].includes(field.id)?stateChoice(spec.locale,text)||c.answered:c.answered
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
 const stateValues=[c.answered,...(stateChoices[s.locale]||[]).map(([label])=>label)];
 return [
  make('current_state','contact',s.opening[0].question,stateValues,0),make('method_resonance','state',s.opening[1].question,[c.aligned],1),
  make('practice_permission','need',s.opening[2].question,[c.accepted],2),make('practice_focus','resource',s.opening[3].question,s.choices.map(x=>x.label),3),
  make('baseline_tension','baseline',s.opening[4].question,[c.rated],4),make('post_rating','integration',s.closure.ratingInvitation,[c.rated],5),
  // The simple-rest branch asks a neutral question instead of naming a focus.
  {...make('change_observation','integration',s.closure.feedbackQuestion,[c.answered],6),
   ...(s.closure.restFeedbackQuestion?{questionVariants:[s.closure.restFeedbackQuestion]}:{})},
  make('final_state','integration',s.closure.finalStateQuestion,stateValues,7),
  make('feedback','integration',s.closure.processFeedbackQuestion,[c.answered],8),make('finish','integration',s.closure.finishQuestion,[c.accepted],9)
 ];
}
export function nativeAttunedRelaxProtocolFields(spec){const s=nativeAttunedRelaxScenario(spec);return s?fieldDefinitions(s):null;}
export function nativeAttunedRelaxCaptureInstruction(spec){
 const s=nativeAttunedRelaxScenario(spec);if(!s)return null;
 return 'ATTUNED EXPRESS RELAX — FIVE VERIFIED OPENING CHECKPOINTS: '+s.opening.map((q,i)=>(i+1)+'. '+(q.privateNumeric?'Wait for the explicit application rating checkpoint; no announcement before it.':(q.lead?q.lead+' ':'')+q.question)).join(' | ')+
 '. Be warm and unhurried. Respond immediately to human speech. After a clear answer use the next exact checkpoint including its lead, preceded by one brief empathy sentence. Never repeat an answered question. After focus selection wait for the private rating cue. Method response and practice consent are distinct. Never infer a focus or start from consent alone. Numeric ratings belong to the private UI. Never mention a numeric scale or ask for an evaluation unless the application sends the exact current rating checkpoint. No meditation before the separate authorized practice cue, no next fragment before the application. The practice has two halves; only the application can deliver the midpoint question. Never squeeze a breathing or imagery exercise into an introductory response, even if asked to demonstrate; never describe a rehearsal as the practice. Do not ask for a post-practice reaction until both halves have played and the application has given the return cue. After verified return use separate post-rating, observed change, current state, feedback and explicit finish. Never invent an outcome, personal details or consent. Stop on request.';
}
export function createNativeAttunedRelaxCapture(id,spec,{attunedScope,readHumanSpeech,resumeCursor=null,progress=null,attunedResume=null,navigationConfirmed=false,matchQuestion=null}={}){
 const s=nativeAttunedRelaxScenario(spec),scope=attunedScope;
 // Recovery supplies navigation only. All five opening answers must belong
 // to the current microphone/assessment scope before starting a practice.
 const returning=resumeCursor!==null||attunedResume!==null;
 const closingIds=['return','change_observation','final_state','feedback','finish'];
 if(returning&&(!s||s.format!=='express'||navigationConfirmed!==true||!attunedResume||
  !Object.isFrozen(attunedResume)||attunedResume.sessionId!==id||attunedResume.coachId!==spec.coachId||
  attunedResume.locale!==spec.locale||attunedResume.releaseId!==spec.releaseId||attunedResume.cursor!==resumeCursor||
  !['start_permission','practice_feedback','complete'].includes(resumeCursor)||
  !Number.isSafeInteger(attunedResume.revision)||attunedResume.revision<1||scope?.revision!==attunedResume.revision+1||
  !Array.isArray(attunedResume.closing)||!Object.isFrozen(attunedResume.closing)||
  (attunedResume.closing.length?attunedResume.closing.at(-1)!=='finish':resumeCursor!=='start_permission')||
  attunedResume.closing.some((id,i,list)=>!closingIds.includes(id)||i&&closingIds.indexOf(id)<=closingIds.indexOf(list[i-1]))))throw Error('NATIVE_ATTUNED_RELAX_HELD');
 if(!s||spec.program!=='anti-stress'||spec.courseSessionId!=='anti_stress_mini'||spec.protocolCourseId!=='express-relax'||spec.protocolSessionId!=='express_relax_'+spec.coachId||s.status!=='course'||s.requiresBodyAssessment||!['ru','en'].includes(s.locale)||spec.mode!=='relax-preferences'||spec.compactExpress!==true||
  progress!==null||!scope||scope.readinessVerified!==true||scope.releaseId!==spec.releaseId||scope.sessionId!==id||scope.coachId!==spec.coachId||scope.locale!==spec.locale||
  !validId(id)||!validId(scope.attemptId)||!Number.isSafeInteger(scope.revision)||scope.revision<=0)throw Error('NATIVE_ATTUNED_RELAX_HELD');
 const fields=fieldDefinitions(s);
 if(!Array.isArray(spec.fields)||spec.fields.length!==fields.length||!fields.every((f,i)=>spec.fields[i].id===f.id&&spec.fields[i].question===f.question&&spec.fields[i].label===f.label))throw Error('NATIVE_ATTUNED_RELAX_SPEC');
 const fixedScope=Object.freeze({...scope}),c=copy[s.locale],transcript=createAntiStressObservedTranscript(),opening=[],closing=[],bodyRows=[];
 let declined=false,seq=0,delivery=null,stopped=false,pending=null,candidate=null,heardAudio=false,played=false,drained=false,mic=false,lastResolved=null,repair=null;
 const repaired=new Set(),closingOnly=Boolean(attunedResume?.closing.length);
 const retriedDeliveries=new Set();
 let requestedCheckpoint=null,retryCheckpoint=null,interruptedCheckpoint=null,answeredAloud=false;
 let resumePending=false,finishDeclined=false,deliveredPractice=false,midpoint=null,openingCueIssued=false;
 let needs=advanceCoachConversationNeeds(null,''),boundaryCue=null;
 const questionsBlocked=()=>needs.noQuestions||needs.listeningRequested;
 function takeBoundaryCue(){const cue=boundaryCue;boundaryCue=null;return stopped?null:cue;}
 function handleBoundary(text){
  const blocked=questionsBlocked(),request=advanceCoachConversationNeeds(null,text);
  needs=advanceCoachConversationNeeds(needs,text);
  if(requestsBoundary(request)){
   repair=null;lastResolved=null;requestedCheckpoint=null;retryCheckpoint=null;interruptedCheckpoint=null;clearAudio();
   // A request to listen never answers a pending question. A subsequent
   // "yes" also cannot grant permission to an earlier, suspended invitation.
   if(questionsBlocked()||['practice_permission','finish','method_resonance','practice_focus'].includes(pending?.id))pending=null;
   const kind=request.listeningRequested?'listen':request.noQuestions?'questions':request.repairRequested?'repair':'advice';
   boundaryCue={realtimeInput:{text:'[APPLICATION LISTENING RESPONSE — NOT HUMAN SPEECH OR CONSENT] Say only the following words in the selected voice, then listen quietly. No question, suggestion, exercise or automatic follow-up. '+boundaryWords[s.locale][kind]}};
   return true;
  }
  // Ordinary speech is welcome while listening. Only an explicit invitation
  // to ask again reopens the same checkpoint. The invitation is not an answer.
  if(questionsBlocked())return true;
  if(blocked||!advanceCoachConversationNeeds({noQuestions:true},text).noQuestions){
   boundaryCue=null;pending=null;repair=null;clearAudio();lastResolved='questions_reopened';
   return true;
  }
  boundaryCue=null;
  return false;
 }
 function closingQuestion(){
  const id=attunedResume.closing[closing.length];
  if(!id)return {id:'closed',completePractice:false};
  if(id==='return')return {id,kind:'narration',text:s.closure.returnText};
  return {id,kind:'human',question:fields.find(field=>field.id===id).question};
 }
 const checkpointCursor=()=>{
  const step=next();
  if(step?.id==='closed'&&step.completePractice)return 'complete';
  if(s.format==='express'&&deliveredPractice)return 'practice_feedback';
  // A previous note can navigate to feedback. It cannot certify playback.
  if(closingOnly&&resumeCursor==='practice_feedback'&&step?.id==='closed')return 'complete';
  return null;
 };
 const permissionPause=s.locale==='ru'?'Можно не спешить. Начнём, только если вы сами этого захотите.':'Take your time. We will start only if you want to.';
 const next=()=>stopped?null:closingOnly?closingQuestion():opening.length<5?{...s.opening[opening.length],kind:opening.length===4?'private-ui':'human'}:delivery?attunedRestClosingStep(fixedScope,opening,bodyRows,delivery,closing):midpoint==='waiting'?{id:'practice_midpoint',kind:'human',question:s.checkIn.question}:null;
 const baseRow=fieldId=>({...fixedScope,fieldId,sequence:++seq,verified:true});
 const target=()=>opening[3]?.focusId==='rest'?'general':opening[3]?.focusId?'focus:'+opening[3].focusId:null;
 const plan=()=>!stopped&&opening.length===5?resolveAttunedRestPlan(fixedScope,opening,bodyRows):null;
 const canPractice=()=>!delivery&&!!plan();
 const base=nativeAttunedReadSnapshot(id,spec);
 function snapshot(){
  const rows=[...opening,...closing].filter(r=>r.fieldId!=='return').map(r=>{
   const f=fields.find(f=>f.id===r.fieldId);
   const value=r.outcome==='skipped'?'':r.fieldId==='practice_focus'?s.choices.find(x=>x.id===r.focusId)?.label:r.fieldId==='method_resonance'?c.aligned:['practice_permission','finish'].includes(r.fieldId)?c.accepted:['baseline_tension','post_rating'].includes(r.fieldId)?c.rated:r.reviewValue||c.answered;
   return {fieldId:f.id,label:f.label,status:r.outcome==='skipped'?'skipped':'candidate',value};
  });
  // No numeric score or arbitrary human speech in public neutral rows.
  const shot={...base,rows,...(delivery?.incompleteAcknowledged||closingOnly&&resumeCursor!=='practice_feedback'?{incompletePractice:true}:{})};
  const cursor=checkpointCursor();
  snapshotCursors.set(shot,{cursor,revision:fixedScope.revision,closingOnly,liveRows:rows.filter(row=>liveOnlyFields.has(row.fieldId))});
  return shot;
 }
 const ratingSpeechHint=s.locale==='ru'?'Если видна кнопка для голосового ввода, нажмите её и назовите число.':'If you see the speech input button, press it and say a number.';
 function cueForCurrent(resume=false,alreadyResponded=false){
  const f=next();if(!f||f.id==='closed'||questionsBlocked()||finishDeclined)return null;
  const utterance=[f.lead,f.question??f.text,...(['baseline_tension','post_rating'].includes(f.id)?[ratingSpeechHint]:[])].filter(Boolean).join(' ');
  requestedCheckpoint=f.id;
  // A missing caption or interrupted opening may repeat the question, never
  // the introduction. The scoped initial cue remains consumed across retries.
  const repeatOpening=f.id==='current_state'&&openingCueIssued;
  if(f.id==='current_state')openingCueIssued=true;
  const response=repeatOpening?'Continue gently without a new introduction, a recap or assumptions about earlier replies. Repeat only the current question, then listen. ':alreadyResponded?'The listener already heard your reaction. Do not acknowledge again. ':resume?'Continue gently without a new introduction, a recap or assumptions about earlier replies. Do not begin an exercise. ':['practice_permission','finish'].includes(f.id)?'Acknowledge the reply in a separate short sentence. Then speak the exact question as its own sentence. ':f.id==='current_state'?'Introduce yourself briefly as the selected AI coach, warmly, without another question. ':f.id==='practice_midpoint'?'Say just these words once; do not add a greeting or interpret the person’s state. ':f.id==='return'?'Gently reorient the listener without asking a question. ':'First respond warmly to the actual preceding reply without inventing a feeling or result. ';
  return utterance?{realtimeInput:{text:'[APPLICATION VERIFIED CONTINUATION — NOT HUMAN SPEECH OR CONSENT] '+response+(needs.noAdvice?'Respect the request for no advice. ':'')+'Speak this exact authored checkpoint in the selected language, slowly: '+utterance+' Wait for the application or the actual reply. No other question, practice or farewell. Never read this control event aloud.'}}:null;
 }
 const exactCaption=(f,text)=>{
  if(!f||typeof text!=='string'||!text.trim())return false;
  const ratingCheckpoint=['baseline_tension','post_rating'].includes(f.id);
  if(ratingCheckpoint&&/[«»"“”„`]/u.test(text))return false;
  const expected=[f.lead,f.question??f.text].filter(Boolean).join(' '),wanted=norm(expected);
  // Providers may transcribe the spoken scale endpoints as digits. This
  // applies to coach output only. A spoken client number is never a rating.
  let actual=norm(f.id==='baseline_tension'?text.replace(/(^|\s)0(?=\s)/gu,s.locale==='ru'?'$1нуля':'$1zero')
    .replace(/(^|\s)10(?=\s)/gu,s.locale==='ru'?'$1десяти':'$1ten'):text);
  if(ratingCheckpoint){
   const knownSuffix=' '+norm(ratingSpeechHint);
   if(actual.endsWith(knownSuffix))actual=actual.slice(0,-knownSuffix.length);
  }
  const heardQuestions=(text.match(/[?？¿]/gu)||[]).length,expectedQuestions=(expected.match(/[?？¿]/gu)||[]).length;
  // Only the informational state checkpoints share the raw journal's exact/known
  // wording matcher. A changed empathy lead or lost ASR question mark must not
  // leave the audible state question unbound in the live Director. The current
  // checkpoint and audio-drain checks still apply; never extend consent or rating.
  if(['current_state','final_state'].includes(f.id)&&heardQuestions<=1&&
   !/[«»"“”„`]/u.test(text)&&typeof matchQuestion==='function'&&matchQuestion({...spec,fields},text)?.id===f.id)return true;
  if(['baseline_tension','post_rating'].includes(f.id)&&heardQuestions===0&&expectedQuestions===0){
   const intro=actual.slice(0,-wanted.length);
   if(actual===wanted||actual.endsWith(' '+wanted)&&intro.length<=180&&!/(?:например|цитир|если бы|не нужно|for example|if i|do not|don t)/iu.test(intro))return true;
  }
  if(f.id==='practice_midpoint')return actual===wanted&&heardQuestions<=expectedQuestions;
  if(!wanted||heardQuestions!==expectedQuestions&&!(f.id==='current_state'&&actual===wanted&&heardQuestions===0&&expectedQuestions===1))return false;
  if(/[«»"“”„]/u.test(text))return false;
  if(actual===wanted)return true;
  if(f.id==='finish'&&deepRestStandaloneFinishTurn(text,s.locale))return true;
  // A paraphrased explanation is not a different method question. Require the
  // exact authored question at the end, verified audio and no quoted example.
  if(f.id==='method_resonance'&&heardQuestions===1){
   const q=norm(f.question),intro=actual.slice(0,-q.length);
   if(actual===q||actual.endsWith(' '+q)&&intro.length<=320&&!/(?:например|спраш|представ|если бы|цитир|не скаж|пример|example|would ask|imagine|quot|not asking|if i)/iu.test(intro))return true;
  }
  if(['practice_permission','finish','method_resonance'].includes(f.id)){
   const raw=text.trim(),intro=raw.match(/^[^.!?…]{1,120}[.!…](?=\s)/u)?.[0];
   // An empathy sentence may precede a sensitive checkpoint. Never accept
   // a quotation, a negated suggestion or an example ending in that question.
   if(!intro||norm(raw.slice(intro.length))!==wanted)return false;
   return !/(?:например|спраш|представ|если бы|цитир|не скаж|пример|example|would ask|imagine|quot|not asking|if i)/iu.test(intro);
  }
  return actual.endsWith(' '+wanted)&&!/(?:for example|if i asked|would ask|например|если бы|спросил)/u.test(actual.slice(0,-wanted.length));
 };
 const clearAudio=()=>{candidate=null;heardAudio=false;played=false;drained=false;};
 function delivered(){
  if(!candidate||!heardAudio||!played||!drained||next()?.id!==candidate.id)return false;
  const f=candidate;clearAudio();retryCheckpoint=null;requestedCheckpoint=null;interruptedCheckpoint=null;
  if(f.id==='return'){closing.push({...baseRow('return'),source:'player',audioDrained:true});lastResolved='return';}
  else pending=f;
  return true;
 }
 function noteAudio(){if(!stopped){heardAudio=true;drained=false;}}
 function playbackStart(){if(heardAudio&&!stopped)played=true;}
 function playbackEnd(){if(!heardAudio||!played||stopped)return false;drained=true;return delivered();}
 function resetBoundary({preserveQuestion=false}={}){
  const cut=preserveQuestion&&!pending?(candidate?.id??requestedCheckpoint??interruptedCheckpoint):null;
  // If the authorizing prompt was cut before playback drained, early speech
  // cannot answer it. A bounded reissue gives the listener a real next action.
  interruptedCheckpoint=cut===next()?.id&&['practice_permission','baseline_tension','post_rating'].includes(cut)?cut:null;
  transcript.reset();clearAudio();mic=false;repair=null;lastResolved=null;boundaryCue=null;resumePending=true;
  requestedCheckpoint=null;retryCheckpoint=null;answeredAloud=false;
  if(!preserveQuestion){pending=null;if(opening.length===5&&!delivery&&!capture.practicePacer.isActive())capture.practicePacer.reset();}
  // The player may have just recorded an interrupted practice. Retain
  // the gentle return until it is actually heard, unless the user stopped.
  if(next()?.id==='return')lastResolved='practice_delivery';
 }
 function resumeCue(){
  if(!resumePending||stopped||finishDeclined)return null;
  resumePending=false;
  // A delayed reply, old UI action or undrained piece of audio is not a
  // response to a reissued question. Wait for a new complete playback.
  transcript.reset();clearAudio();pending=null;mic=false;repair=null;lastResolved=null;interruptedCheckpoint=null;seq++;
  if(opening.length===5&&!delivery)capture.practicePacer.reset();
  lastResolved=null;
  return cueForCurrent(true);
 }
 function assessmentCheckpoint(){
  const f=next(),t=target();
  if(!f||pending?.id!==f.id||!t||!['baseline_tension','post_rating'].includes(f.id))return null;
  return {scope:fixedScope,when:f.id==='baseline_tension'?'before':'after',sequence:seq+1,target:t,topic:'general'};
 }
 // The application's visible private form is an invitation in its own right.
 // It is not an audible checkpoint, consent, or evidence from a caption.
 // Open it only after the ordered Director has a verified focus (and, for
 // the follow-up, has reached the current post-practice stage).
 function privateAssessmentStage(){
  const f=next(),t=target();
  if(!f||!t||!['baseline_tension','post_rating'].includes(f.id))return null;
  return {scope:fixedScope,when:f.id==='baseline_tension'?'before':'after',sequence:seq+1,target:t,topic:'general'};
 }
 function privateAssessmentOffer(){
  const stage=privateAssessmentStage();
  // A late boundary request must never reopen provider PCM at a private
  // rating stage. Let the listener explicitly leave this optional check
  // without interpreting the action as permission to ask new questions.
  return !stage?null:questionsBlocked()?{...stage,skipOnly:true}:resumePending?null:stage;
 }
 function submitAssessmentDecision(row){
  const a=privateAssessmentOffer(),checkpoint=a&&attunedRatingCheckpoint(spec,snapshot(),a,a.when);
  if(!checkpoint||!same(row,fixedScope)||!Object.keys(checkpoint).every(k=>row[k]===checkpoint[k])||
   !['rated','skipped'].includes(row.outcome)||row.outcome==='rated'&&(a.skipOnly||!validTensionRating(row.ratingValue)||row.ratingTarget!==a.target))return false;
  const accepted={...baseRow(checkpoint.fieldId),source:'private-ui',finalInput:true,outcome:row.outcome,...(row.outcome==='rated'?{ratingValue:row.ratingValue,ratingTarget:row.ratingTarget}:{})};
  const values=checkpoint.fieldId==='baseline_tension'?opening:closing;values.push(accepted);
  if(values===opening?!plan():!attunedRestClosingStep(fixedScope,opening,bodyRows,delivery,closing)){values.pop();seq--;return false;}
  pending=null;clearAudio();requestedCheckpoint=null;retryCheckpoint=null;lastResolved=checkpoint.fieldId;repair=null;return true;
 }
 function acceptHuman(f,text){
  const v=norm(nativeConsentReplyText(text,s.locale)),reason=dialogueRepairReason({text}),human={source:'human',finalHumanTurn:true};
  if(reason==='stop'){stopped=true;pending=null;return false;}
  if(suspectSpokenLanguage(text,s.locale))return false;
  if(f.id==='practice_midpoint'){
   if(/[«»“”„"`]/u.test(text)||['recognition','repeat','correction','uncertain','question'].includes(reason))return false;
   const consent=c.permission.includes(v)||(s.locale==='ru'?['продолжай','продолжим','можно продолжать','мне удобно','мне комфортно','да продолжим','да можно','да мне удобно']:['continue','let s continue','it s comfortable','i m comfortable','yes continue','yes please continue']).includes(v);
   const end=c.no.includes(v)||(s.locale==='ru'?['завершить','лучше завершить','давайте завершим','мне неудобно','некомфортно','мне стало хуже','не хочу продолжать']:['finish','let s finish','i m uncomfortable','i feel worse','i don t want to continue']).includes(v);
   if(!consent&&!end)return false;
   pending=null;repair=null;midpoint=end?'ended':'continued';
   if(end)capture.practicePacer.reset();
   return true;
  }
  // An exact single authored choice may contain "or" in its label.
  // Arbitrary multiple choices never become consent or an inferred focus.
  const selected=f.id==='practice_focus'?selectFocus(s,c,text):null;
  if(['recognition','repeat','correction','uncertain','question'].includes(reason)||reason==='multiple'&&!selected)return false;
  if(/[«»“”„"‘]|^\s*['’]|['’]\s*[.!…]*$/u.test(text)&&['practice_permission','finish','method_resonance','practice_focus'].includes(f.id))return false;
  const skipped=c.skip.includes(v);let row=null;
  if(['current_state','change_observation','final_state','feedback'].includes(f.id)){
   const answer=attunedDraftChoice(spec,f,text);
   if(answer)row={...human,outcome:answer.status==='skipped'?'skipped':'answered',...(answer.status==='candidate'?{reviewValue:answer.value}:{})};
  }else if(f.id==='method_resonance'){
   if(c.no.includes(v)){declined=true;stopped=true;pending=null;return false;}
   if(c.yes.includes(v)||(s.locale==='ru'?['ну давай','ну давайте','давайте попробуем']:['let s try','let s go ahead']).includes(v))row={...human,outcome:'aligned'};
  }else if(f.id==='practice_permission'||f.id==='finish'){
   if(c.no.includes(v)){
    if(f.id==='practice_permission'){declined=true;stopped=true;}
    else finishDeclined=true;
    pending=null;return false;
   }
   const permission=c.permission.includes(v)||nativePracticePermissionAliases[s.locale]?.some(a=>norm(nativeConsentReplyText(a,s.locale))===v);
   if(f.id==='finish'?nativeFinishAffirmative(text,s.locale,true):permission)row={...human,outcome:'accepted',explicitConsent:true};
  }else if(f.id==='practice_focus'){
   if(selected)row={...human,outcome:selected==='rest'?'rest':'selected',explicitFocus:true,focusId:selected};
  }else if(f.id==='baseline_tension'&&skipped)row={...human,outcome:'skipped'};
  if(!row)return false;
  const values=!closingOnly&&opening.length<5?opening:closing;values.push({...baseRow(f.id),...row});
  if(values===opening&&opening.length===5&&!plan()||values===closing&&!closingOnly&&!attunedRestClosingStep(fixedScope,opening,bodyRows,delivery,closing)){values.pop();seq--;return false;}
  pending=null;repair=null;lastResolved=f.id;return true;
 }
 function observe(content,atMs,evidence={}){
  if(stopped||!content||!Number.isSafeInteger(atMs))return null;
  if(content.interrupted===true){resetBoundary({preserveQuestion:!!pending});return null;}
  if(evidence.humanSpeech===true||readHumanSpeech?.()===true)mic=true;
  let settledInput=null;
  const turns=transcript.observe(content,atMs,{onCompletedInput:value=>{settledInput=value}});let changed=false,coachTurn=false;
  for(const turn of turns){
   if(turn.role==='client'){
    const f=next();
    // Markerless ASR is usable only once the shared reducer settled the
    // original mic turn; consent still needs the exact heard invitation and
    // an explicit affirmative. Finish and all other gated choices stay strict.
    const markerlessGoAhead=pending?.id==='practice_permission'&&
     (s.locale==='ru'?/^(?:ну[,]?\s+)?давай(?:те)?(?:\s+здесь)?[.!]?$/iu:/^(?:go ahead|let['’]?s do it)[.!]?$/iu).test(turn.text.trim());
    const markerlessMidpointContinue=pending?.id==='practice_midpoint'&&
     (s.locale==='ru'?/^(?:продолжим|продолжай)[.!]?$/iu:/^(?:continue|let['’]s continue)[.!]?$/iu).test(turn.text.trim());
    const settledFinal=settledInput?.explicit===true||Boolean(settledInput&&
     (markerlessGoAhead||markerlessMidpointContinue||['current_state','method_resonance','change_observation','final_state','feedback'].includes(pending?.id)));
    const cut=interruptedCheckpoint;
    if(mic&&settledInput)interruptedCheckpoint=null;
    if(mic&&(settledFinal||cut&&settledInput)&&!turn.rejected&&dialogueRepairReason({text:turn.text})==='stop'){stopped=true;pending=null;clearAudio();}
    else if(mic&&!turn.rejected&&handleBoundary(turn.text)){if(midpoint==='waiting')capture.practicePacer.reset();}
    else if(f&&pending?.id===f.id&&mic&&settledFinal&&!turn.rejected){
     if(acceptHuman(f,turn.text))changed=true;
     else if(!stopped&&!repaired.has(f.id))repair=f.id;
    }else if(f&&pending?.id===f.id&&mic&&!repaired.has(f.id))repair=f.id;
    else if(mic&&settledInput&&!turn.rejected&&!pending&&cut===f?.id&&!retriedDeliveries.has(cut))retryCheckpoint=cut;
    mic=false;
   }else if(turn.role==='coach'){
    coachTurn=true;const f=next();
    if(heardAudio&&declined)declined=false;
    answeredAloud=Boolean(heardAudio&&lastResolved&&turns.some(t=>t.role==='client'));
    // Supersede even a previously audible permission question on an
    // intervening question. A late yes cannot answer an old invitation.
    const pause=pending?.id==='practice_permission'&&repaired.has(pending.id)&&norm(turn.text)===norm(permissionPause);
    if(pending&&(/[?？¿]/u.test(turn.text)||!pause&&['practice_permission','method_resonance','finish'].includes(pending.id)))pending=null;
    if(f&&!pending&&!questionsBlocked()&&!finishDeclined&&heardAudio&&exactCaption(f,turn.text)){candidate=f;lastResolved=null;answeredAloud=false;resumePending=false;delivered();}
    else clearAudio();
   }
  }
  if(content.turnComplete===true){
   // A silent or mismatched provider response cannot open the private
   // rating form or confirm a question. Reissue only this application
   // checkpoint once, never a human answer, refusal or practice fragment.
   if(requestedCheckpoint&&!mic&&!pending&&!candidate&&!turns.some(t=>t.role==='client')&&
     requestedCheckpoint===next()?.id&&!retriedDeliveries.has(requestedCheckpoint)){
    retryCheckpoint=requestedCheckpoint;
   }
   requestedCheckpoint=null;mic=false;if(!coachTurn&&!candidate)clearAudio();
  }
  return changed?snapshot():null;
 }
 function nextCorrection(){
  if(declined){
   declined=false;
   return {realtimeInput:{text:'[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Warmly accept the refusal in one sentence. No persuasion, exercise, follow-up question or completion claim. Leave space for the person.'}};
  }
  if(retryCheckpoint&&!stopped){
   const id=retryCheckpoint;retryCheckpoint=null;
   if(!candidate&&!pending&&next()?.id===id&&!retriedDeliveries.has(id)){
    if(privateAssessmentOffer())return null;
    retriedDeliveries.add(id);
    return cueForCurrent(true);
   }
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
 function verifiedContinuation(fieldId){if(lastResolved!==fieldId)return nextCorrection();lastResolved=null;resumePending=false;const reacted=answeredAloud;answeredAloud=false;return cueForCurrent(fieldId==='questions_reopened',reacted);}
 function takeContinuation(){return lastResolved===null?null:verifiedContinuation(lastResolved);}
 function practiceCue(beat,pacer){return canPractice()?attunedRestBeatCue(fixedScope,opening,bodyRows,beat,pacer):null;}
 function recordPracticeDelivery(value){
  if(!canPractice()||!same(value,fixedScope))return false;
  if(value.interrupted!==true&&midpoint!=='continued')return false;
  const first=attunedRestClosingStep(fixedScope,opening,bodyRows,value,[]);
  if(!first)return false;
  deliveredPractice=first.completePractice===true;
  delivery={...value,completedBeatIds:Array.isArray(value.completedBeatIds)?value.completedBeatIds.slice():value.completedBeatIds};pending=null;lastResolved='practice_delivery';return true;
 }
 const privateResult=()=>delivery?attunedRestTensionResult(fixedScope,opening,bodyRows,delivery,closing):null;
 const stage=()=>closingOnly?'integration':opening.length<5?fields[opening.length].stage:canPractice()?'ground':'integration';
 // The microphone can drive conversation without a second provider turn.
 // Never authorize an exercise, private assessment or farewell from audio.
 function liveDialogue(){
  const f=next();
  // Permission is a protected transition. Keep exact human consent as evidence,
  // but never play the provider's improvised exercise before the verified focus
  // and the app-cued guided practice.
  return !!f&&['current_state','method_resonance','practice_focus','change_observation','final_state','feedback'].includes(f.id);
 }
 const capture={liveDialogue,snapshot,observe,resetBoundary,noteAudio,playbackStart,playbackEnd,assessmentCheckpoint,privateAssessmentStage,privateAssessmentOffer,submitAssessmentDecision,practiceCue,recordPracticeDelivery,privateResult,
  beginPracticeCheckIn(){if(!canPractice()||midpoint||questionsBlocked())return null;midpoint='waiting';return cueForCurrent();},
  practiceCheckIn:()=>midpoint,midpointAnswerReady:()=>pending?.id==='practice_midpoint',
  startCue:()=>opening.length===0&&!closing.length&&!pending?cueForCurrent(returning):null,resumeCue,takeBoundaryCue,takeContinuation,canPractice,nextCorrection,planHumanReply,verifiedContinuation,
  stageId:stage,dialogueStageId:stage,checkpointCursor,noteApplicationCue:()=>{},currentCheckpoint:()=>next()?.id??null};
 capture.practicePacer=attunedPracticePacer({capture,scope:fixedScope,opening,bodyRows,plan,readHumanSpeech});
 return capture;
}

