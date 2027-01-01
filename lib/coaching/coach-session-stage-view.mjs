import {claritySessionTemplate} from './clarity-protocol-template.mjs'
import {basicGoalChecklistLabel} from './basic-coaching-measurements.mjs'
import {clarityReleaseScenario} from './clarity-scenario-releases-content.mjs'
import {clarityPlaybackRelease} from './clarity-dialogue-scope.mjs'
import {sessionBlueprint,thematicScenarioVersion,THEMATIC_TRANSCRIPT_REVIEW_VERSION} from './session-blueprint.mjs'
import {GOAL_FIRST_VERSION} from './goal-first-session.mjs'
import {coachProtocolSessionControlUtterance} from './coach-protocol-relevance.mjs'
import {coachMethodConsentDecision,protocolAnswerClass,isTarotRequestQuestion} from './coach-protocol-validation-gate.mjs'
import {coachOpeningAgreement,coachOpeningNameCandidate} from './coach-opening-protocol.mjs'
import {clarityDayOneScenario} from './clarity-day-one-scenario.mjs'
import {clarityReleaseForScenarioVersion} from './clarity-scenario-releases.mjs'
/** Single read-only ordered projection for the horizontal progress indicator and its expanded rows. No new persistence or authority. */
const openingLabels={"ru":["Согласие на сессию","Как обращаться","Прошлая или новая тема","Тип работы","Чувства сегодня","Подтверждение начала"],"en":["Session invitation","Preferred name","Previous or new topic","Working focus","Feelings today","Ready to begin"],"es":["Invitación","Nombre preferido","Tema anterior o nuevo","Tipo de trabajo","Cómo te sientes","Confirmación"]}
const openingKeys=["invitation","name","continuity","focus","feelings","confirmation"]
const terminal=s=>s==='done'||s==='skipped'
export function stagePosition(rows,activeId=null){
 const normalized=rows.map(row=>({...row,active:row.id===activeId&&!terminal(row.status)}));
 const index=normalized.findIndex(row=>row.active);
 return {rows:normalized,index,step:index>=0?index+1:normalized.length&&normalized.every(row=>terminal(row.status))?normalized.length:0,total:normalized.length,finished:normalized.length>0&&normalized.every(row=>terminal(row.status))};
}
export function openingStagePosition(opening,locale='en',captured={}){
 if(!opening)return stagePosition([]);
 const labels=openingLabels[locale]||openingLabels.en;
 return stagePosition(openingKeys.map((id,i)=>{
  const answer=opening.answers?.[id],field=opening.fieldStatus?.[id];
  // An automatic new-topic choice was not spoken by the client. It and
  // explicit skips resolve the position without awarding a verified answer.
  const status=answer?.automatic===true||field==='skipped_by_client'?'skipped':
   field==='confirmed'&&opening.checkmarks?.[id]===true?'done':
   field==='needs_confirmation'?'needs_confirmation':
   !field&&opening.checkmarks?.[id]===true?'done':'pending';
  const quote=answer?.automatic===true?'':typeof answer?.quote==='string'&&answer.quote?answer.quote:captured[id]||'';
  return {id,label:labels[i],status:status==='pending'&&quote?'needs_confirmation':status,quote,automatic:answer?.automatic===true,...(id==='name'&&status==='done'&&typeof answer?.value==='string'&&answer.value.trim()?{value:answer.value}:{})};
 }),opening.completed||opening.declined?null:opening.current);
}
export function profileStagePosition(profile,axes,locale='en'){
 if(!profile)return stagePosition([]);
 return stagePosition(axes.map(axis=>{
  const rating=profile.ratings?.find(r=>r.axis===axis.id);
  return {id:axis.id,label:axis.name[locale]||axis.name.en,status:rating?.kind==='rated'?'done':rating?.kind==='skipped'?'skipped':rating?.kind==='partial'?'needs_confirmation':'pending',quote:rating?.quote||'',recorded:rating?.kind==='rated'||rating?.kind==='partial'};
 }),profile.completed||profile.finished?null:profile.current);
}
export function methodStagePosition(ids,labels,index,verified,completed){
 return stagePosition(ids.map((id,i)=>({id,label:labels[i]||id,status:verified&&(i<index||completed===true&&i===index)?'done':'pending',recorded:verified===true&&(i<index||completed===true&&i===index)})),ids[index]);
}
export function courseStagePosition(rows,{promptId=null,paused=false,completed=false,allowProvisional=true}={}){
 const converted=rows.map(row=>({...row,status:row.status==='confirmed'?'done':row.status==='skipped_by_client'?'skipped':row.status==='needs_confirmation'?'needs_confirmation':'pending',protocolStatus:row.status}));
 const planned=allowProvisional?converted.find(row=>!terminal(row.status))?.id:null;
 return stagePosition(converted,paused||completed?null:promptId||planned);
}
export function savedProfileStagePosition(report,step,locale='en'){
 if(!report)return stagePosition([]);
 const q=step?.pending,outer=report.track==='outer';
 const t=({ru:{now:'Сейчас',desired:'Желаемое',priority:'Приоритеты'},en:{now:'Now',desired:'Desired',priority:'Priorities'},es:{now:'Ahora',desired:'Deseado',priority:'Prioridades'}})[locale]||{now:'Now',desired:'Desired',priority:'Priorities'};
 const activeId=step?.closed?null:q?.slot==='priority'?'priority':outer&&q?.slot==='desired'?q.axis+':desired':q?.axis;
 const makeRow=(id,label,required,progressStage)=>{
  const status=required.every(x=>x.status==='confirmed')?'done':required.every(x=>x.status==='confirmed'||x.status==='skipped_by_client')?'skipped':required.some(x=>x.status==='needs_confirmation')?'needs_confirmation':'pending';
  return {id,label,progressStage,status:activeId===id&&terminal(status)?'pending':status,recorded:required.some(x=>x.status==='confirmed'),value:required.map(x=>x.value??x.label).join(' / ')};
 };
 const rows=report.rows.map(row=>makeRow(row.id,outer?row.label+' · '+t.now:row.label,outer?[row.current]:[row.current,row.desired],'method'));
 // The priority is a persistent reviewed field, not a transient UI prompt.
 const priority=report.priority||{status:'not_explored',axisIds:[]};
 const priorityLabels=report.rows.filter(r=>priority.axisIds?.includes(r.id)).map(r=>r.label);
 const priorityStatus=priority.status==='confirmed'&&priorityLabels.length?'done':priority.status==='skipped_by_client'?'skipped':priority.status==='needs_confirmation'?'needs_confirmation':'pending';
 rows.push({id:'priority',label:t.priority,progressStage:'insight',status:activeId==='priority'&&terminal(priorityStatus)?'pending':priorityStatus,recorded:priorityStatus==='done',value:priorityStatus==='done'?priorityLabels.join(' / '):undefined});
 // Outer current scores precede priority choice; only explicitly selected
 // desired scores (or a real correction question) belong to the next stage.
 if(outer)for(const row of report.rows){
  if(row.priority||priority.axisIds?.includes(row.id)||q?.axis===row.id&&q.slot==='desired'||row.desired.status!=='not_explored'){
   rows.push(makeRow(row.id+':desired',row.label+' · '+t.desired,[row.desired],'insight'));
  }
 }
 return {...stagePosition(rows,activeId),profileTrack:report.track,profileClosed:step?.closed===true};
}

/** The transcript and verified protocol are different: preserve every finalized
 * client turn (including pending answers) without inferring a fact or a field. */
export function coachCapturedClientTurns(turns=[]){
 return (Array.isArray(turns)?turns:[]).flatMap((turn,index)=>turn?.role==='user'&&turn.interim!==true&&typeof turn.content==='string'&&turn.content.trim()?[{turnIndex:index,quote:turn.content,unanswered:turn.unanswered===true}]:[]);
}
export function coachStageCounts(position){
 const rows=Array.isArray(position?.rows)?position.rows:[];
 return {confirmed:rows.filter(row=>row.status==='done').length,skipped:rows.filter(row=>row.status==='skipped').length,total:rows.length};
}


// Two independent display marks. A captured candidate is not a verified fact
// and neither mark is proof of durable storage without the existing receipt.
export function coachEvidenceMarks(row){
 const recorded=Boolean(row?.recorded===true||typeof row?.quote==='string'&&row.quote.trim());
 return {recorded,verified:recorded&&(row?.status==='done'||row?.status==='confirmed')};
}
// The active opening reducer is used only to label provisional responses;
// a pending utterance never enters the accepted history or awards a check.
export function openingCapturedAnswers(turns,getProgress){
 const history=[],captured={};
 for(const row of Array.isArray(turns)?turns:[]){
  if(row?.role!=='user'||row.interim===true||typeof row.content!=='string'||!row.content.trim())continue;
  if(history.length>=32)break;
  const progress=getProgress(history);
  if(progress.completed||progress.declined)break;
  const kind=protocolAnswerClass(row.content);
  const control=coachProtocolSessionControlUtterance(row.content);
  const openFeeling=progress.current==='feelings'&&['affirm','deny'].includes(kind);
  const invalidName=progress.current==='name'&&!coachOpeningNameCandidate(row.content)&&kind!=='skip'&&!(progress.prior?.name&&kind==='affirm');
  const consentGate=progress.current==='invitation'||progress.current==='confirmation'
  const relevantConsent=!consentGate||coachOpeningAgreement(row.content.trim())||kind==='deny'
  if(openingKeys.includes(progress.current)&&!control&&!openFeeling&&!invalidName&&relevantConsent)captured[progress.current]=row.content;
  if(row.unanswered!==true)history.push(row.content.slice(0,160));
 }
 return captured;
}
// Display the actual response before checking its relevance or format. Exact
// visible prompt association is provisional, even for a short or invalid reply.
// Unknown / free-form prompts remain in the literal client transcript.
export function courseCapturedRows(rows,turns,matches,{afterIndex=-1,livePrompt=null}={}){
 const source=Array.isArray(turns)?turns:[];
 return rows.map(row=>{
  if(row.status==='confirmed'||row.status==='skipped_by_client')return row;
  let capture=null;
  for(let i=Math.max(1,afterIndex+1);i<source.length;i++){
   const a=source[i],q=source[i-1];
   if(a?.role!=='user'||a.interim===true||typeof a.content!=='string'||!a.content.trim()||q?.role!=='assistant'||q.interrupted===true)continue;
   if(row.scenarioVersion===GOAL_FIRST_VERSION&&protocolAnswerClass(a.content)==='skip')continue;
   if((row.kind==='consent'||row.id==='balance_consent'||row.id==='homework_consent')&&!coachMethodConsentDecision(a.content))continue;
   const active=livePrompt?.fieldId===row.id&&livePrompt.kind!=='confirm'&&livePrompt.turnIndex===i-1;
   if(row.source==='client_selected_open'&&!active)continue;
   if((active||matches(row,q.content))&&!coachProtocolSessionControlUtterance(a.content)&&(!['affirm','deny'].includes(protocolAnswerClass(a.content))||(row.kind==='consent'||row.kind==='review'||['balance_consent','balance_review','reviewed_summary','homework_consent'].includes(row.id)))){
    capture={quote:a.content,turnIndex:i,questionTurnIndex:i-1,source:'visible_prompt_capture',pending:a.unanswered===true};
   }
  }
  if(!capture)return row;
  return {...row,...capture,status:'needs_confirmation'};
 });
}
// Exactly six positions in the shared display. Empty positions never count
// as answered; they are grey, not invented protocol rows or completion.
export const COACH_PROGRESS_STAGE_IDS=Object.freeze(['contact','situation','method','insight','support','integration']);
const labels={
 contact:['Contact','Контакт','Contacto'],situation:['Situation','Ситуация','Situación'],
 method:['Method','Методика','Método'],insight:['Insight','Осознание','Comprensión'],
 support:['Support','Опора','Apoyo'],integration:['Integration','Итоги','Integración']
};
const clarityLabels={method:['Balance','Баланс','Equilibrio'],insight:['Needs','Потребности','Necesidades']};
const label=(id,locale,clarity=false)=>(clarity&&clarityLabels[id]||labels[id])[locale==='ru'?1:locale==='es'?2:0];
const dayOneIds=new Set(['clarity_day_1','clarity_discover','introductory']);
const dayOne={request:'situation',situation:'situation',feelings:'situation',impact:'situation',
 direction:'situation',facts:'situation',symptoms:'situation',balance_consent:'method',
 balance_review:'method',life_balance:'method',verification:'method',
 priority:'insight',needs:'insight',wishes:'insight',why:'insight',obstacle:'insight',
 resources:'support',strengths:'support',support:'support',next:'support',
 learning:'integration',reviewed_summary:'integration',homework_consent:'integration'};
const generic={
 changes:'situation',review_homework:'situation',request:'situation',situation:'situation',
 baseline:'situation',facts:'situation',feelings:'situation',wellbeing:'situation',symptoms:'situation',
 business_reality:'situation',function_map:'situation',feedback_evidence:'situation',
 goal:'method',direction:'method',wishes:'method',success:'method',horizon:'method',
 goal_success:'method',dream_image:'method',options:'method',tradeoffs:'method',strategic_options:'method',
 target_structure:'method',balance_consent:'method',balance_review:'method',
 needs:'insight',priority:'insight',why:'insight',boundaries:'insight',limits:'insight',
 obstacle:'insight',trigger:'insight',resources:'support',support:'support',strengths:'support',
 practices:'support',experiment:'support',plan:'support',levels:'support',contingency:'support',
 change_portfolio:'support',transition_plan:'support',accountability_people:'support',
 next:'integration',timing:'integration',review:'integration',learning:'integration',
 progress:'integration',adjust:'integration',leadership_validation:'integration',
 controls_metrics:'integration',launch_review:'integration',reviewed_summary:'integration',homework_consent:'integration'
};
const stageAliases={contact:'contact',situation:'situation',balance:'method',verification:'method',
 method:'method',needs:'insight',insight:'insight',support:'support',integration:'integration'};
function groupKey(row,mode,courseId,index,blueprint){
 if(mode==='course'){
  const authoredStage=blueprint?.stages.find(stage=>stage.fields.includes(row.id))?.id;
  if(authoredStage)return authoredStage;
  if(row.id.startsWith('outer_')||row.id.startsWith('inner_'))return 'method';
  if(dayOneIds.has(courseId)&&dayOne[row.id])return dayOne[row.id];
  if(row.progressStage&&stageAliases[row.progressStage])return stageAliases[row.progressStage];
  if(row.stage&&stageAliases[row.stage])return stageAliases[row.stage];
  return generic[row.id]||'integration';
 }
 if(mode==='profile'||mode==='profile-v3'){
  // All eight axes are asked in canonical order, then the priority.
  // Do not move inner axes into support or insight based on their names.
  return row.progressStage&&COACH_PROGRESS_STAGE_IDS.includes(row.progressStage)?row.progressStage:row.id==='priority'?'insight':'method';
 }
 // Keep actual method steps in order, without inventing new method questions.
 // Five core slots; any legacy extra review/complete step shares the last.
 return COACH_PROGRESS_STAGE_IDS[Math.min(5,index+1)];
}
export function coachGroupTone({total=0,confirmed=0,recorded=0,touched=0}={}){
 return total>0&&confirmed===total&&recorded===total?'green':
  recorded>0||touched>0?'yellow':'gray';
}
function summarizeGroup(group){
 const total=group.children.length;
 const recorded=group.children.filter(row=>row.status!=='skipped'&&coachEvidenceMarks(row).recorded).length;
 const confirmed=group.children.filter(row=>row.status!=='skipped'&&!['declined','deferred'].includes(row.methodDecision)&&coachEvidenceMarks(row).verified).length;
 const skipped=group.children.filter(row=>row.status==='skipped').length;
 const touched=group.children.filter(row=>row.status==='skipped'&&row.automatic!==true||coachEvidenceMarks(row).recorded).length;
 const tone=coachGroupTone({total,confirmed,recorded,touched});
 return {...group,total,confirmed,recorded,skipped,touched,tone,
  verifiedFraction:total?confirmed/total:0,recordedFraction:total?recorded/total:0,skippedFraction:total?skipped/total:0,
  status:tone==='green'?'done':total>0&&confirmed+skipped===total?'skipped':tone==='yellow'?'needs_confirmation':'pending'};
}
export function groupedSessionPosition(opening,core,{mode='method',courseId='',locale='en',openingActive=false,courseStages}={}){
 // Explicitly unversioned stored readbacks use only their own schema.
 if(mode==='course'&&courseStages!==null&&['clarity_day_1','clarity_day_2','clarity_day_3'].includes(courseId)){
  const release=core?.rows?.map(row=>clarityReleaseForScenarioVersion(courseId,row.scenarioVersion)).find(Boolean);
  if(release)return clarityVersionedStageView(courseId,opening,core,locale,openingActive,release.id).position;
  if(courseId==='clarity_day_1')return clarityDayOneStageView(opening,core,locale,openingActive).position;
 }
 const version=mode==='course'?thematicScenarioVersion(courseId):null;
 const expanded=Boolean(version&&core?.rows?.some(row=>row.scenarioVersion===version));
 const blueprint=courseStages?{stages:courseStages}:mode==='course'&&courseStages!==null?sessionBlueprint(courseId,locale,{legacy:courseId==='clarity_day_2'||courseId==='clarity_day_3',expanded}):null;
 const profileTrack=mode==='profile-v3'?core?.profileTrack:mode==='profile'?'inner':null;
 const profileLabels=profileTrack==='outer'?{
  situation:['Life situation','Жизненная ситуация','Situación vital'],method:['Wheel of Life','Колесо жизненного баланса','Rueda de la vida'],insight:['Needs and priorities','Потребности и приоритеты','Necesidades y prioridades'],support:['Resources and next step','Ресурсы и посильный шаг','Recursos y siguiente paso'],integration:['Review and integration','Сверка и итоги','Revisión e integración']
 }:profileTrack==='inner'?{
  situation:['Inner request','Внутренний запрос','Petición interior'],method:['Eight meaning axes','Восемь осей смысла','Ocho ejes de sentido'],insight:['Priority axis','Приоритетная ось','Eje prioritario'],support:['Meaning and resources','Смысл и ресурсы','Sentido y recursos'],integration:['Review and integration','Сверка и итоги','Revisión e integración']
 }:null;
 const stageIds=blueprint?.stages.map(stage=>stage.id)??COACH_PROGRESS_STAGE_IDS;
 const groups=stageIds.map(id=>({id,label:profileLabels?.[id]?.[locale==='ru'?1:locale==='es'?2:0]||blueprint?.stages.find(s=>s.id===id)?.label||label(id,locale,dayOneIds.has(courseId)),kind:id==='contact'?'opening':'core',children:[],coreChildren:[]}));
 // A scenario with its own Contact fields counts only those answers.
 // The session-opening checklist remains available independently.
 const contact=groups.find(group=>group.id==='contact');
 if(contact&&!blueprint?.stages.find(stage=>stage.id==='contact')?.fields.length){
  contact.children.push(...(opening?.rows||[]));
 }
 const rows=core?.rows||[];
 rows.forEach((row,i)=>{
  const key=groupKey(row,mode,courseId,i,blueprint);
  const group=groups.find(g=>g.id===key)||groups.at(-1);
  group.children.push(row);group.coreChildren.push(row);
  // Method stages keep their actual labels rather than being renamed GROW.
  if(mode==='method'&&key!=='contact')group.label=group.children.map(r=>r.label).join(' / ');
 });
 const active=openingActive?'contact':groups.find(g=>g.coreChildren.some(row=>row.active))?.id||null;
 const position=stagePosition(groups.map(summarizeGroup),active);
 const actual=position.rows.filter(r=>r.total>0);
 // An unavailable stage remains grey. Do not prevent a completed legacy
 // method from ending, and never give its unconfigured positions a green bar.
 const finished=actual.length>0&&actual.every(r=>terminal(r.status))&&
  (mode!=='profile-v3'||core?.profileClosed===true&&actual.length===groups.length);
 return {...position,finished,step:position.index>=0?position.step:finished?position.total:0};
}

// B/C use the same versioned fields for both the six bars and expanded rows.
export function clarityVersionedStageView(courseId,opening,core,locale='en',openingActive=false,dialogueRelease,template){
 const release=clarityPlaybackRelease(courseId,dialogueRelease)
 let scenario=release&&clarityReleaseScenario(courseId,release.id,locale)
 if(!scenario)return null
 if(template){
  if(!claritySessionTemplate(courseId,template,dialogueRelease))return null
  const authored=new Map(scenario.fields.map(field=>[field.id,field]))
  const observedOpening=new Map((opening?.rows||[]).map(row=>[row.id,row]))
  const contactFields=template.fields.filter(field=>field.stageId==='contact')
  opening={rows:contactFields.map(field=>({...observedOpening.get(field.id),id:field.id,
    label:field.label[locale],question:field.question[locale],status:observedOpening.get(field.id)?.status||'pending'}))}
  scenario={...scenario,stages:template.stages.map(stage=>({...stage,label:stage.label[locale]})),
   fields:template.fields.map(field=>({...authored.get(field.id),id:field.id,
    stage:field.stageId,progressStage:field.stageId,label:field.label[locale],question:field.question[locale]}))}
 }
 if(courseId==='clarity_day_1')return clarityDayOneStageView(opening,core,locale,openingActive,scenario)
 const actual=core?.rows||[],initial=opening?.rows||[]
 const byId=new Map(actual.filter(r=>r.scenarioVersion===scenario.version).map(r=>[r.id,r]))
 const rows=scenario.fields.map(f=>{
  const found=byId.get(f.id)
  return {...(found||{id:f.id,label:f.label,status:'pending',protocolStatus:'not_explored',quote:'',turnIndex:null,scenarioOnly:true}),scenarioVersion:scenario.version,progressStage:f.progressStage,...(f.requiresConsent?{requiresConsent:f.requiresConsent}:{})}
 })
 const groups=scenario.stages.map(stage=>({id:stage.id,label:stage.label,kind:stage.id==='contact'?'opening':'core',
  children:stage.id==='contact'?initial:rows.filter(row=>row.progressStage===stage.id),coreChildren:stage.id==='contact'?[]:rows.filter(row=>row.progressStage===stage.id)}))
 const active=openingActive?(initial.some(row=>row.active)?'contact':null):groups.find(g=>g.kind==='core'&&g.children.some(r=>r.active))?.id||null
 return {position:stagePosition(groups.map(summarizeGroup),active),core:stagePosition(rows,actual.find(row=>row.active)?.id||null)}
}

// Read-only v5 projection of the existing reviewed ledger. Missing v5
// fields are explicitly open until the versioned server ledger is activated.
// Do not reinterpret historical request/focus/ratings as new consent.
export function clarityDayOneStageView(opening,core,locale='en',openingActive=false,scenario=clarityDayOneScenario(locale)){
 const initial=opening?.rows||[],actual=core?.rows||[];
 const versioned=actual.some(row=>row.scenarioVersion===scenario.version);
 const byId=new Map(actual.filter(row=>!versioned||row.scenarioVersion===scenario.version).map(row=>[row.id,row]));
 const rows=scenario.fields.filter(field=>field.stage!=='contact').map(field=>{
  const found=byId.get(field.id);
  const row=found||{id:field.id,label:field.label||field.question,status:'pending',protocolStatus:'not_explored',quote:'',turnIndex:null,scenarioOnly:true};
  return {...row,label:basicGoalChecklistLabel(field.id,row.label,locale,scenario.version),progressStage:field.progressStage};
 });
 // Keep older real fields visible without awarding a v5 checkpoint.
 if(!versioned)for(const row of actual)if(!rows.some(r=>r.id===row.id))rows.push({...row,progressStage:row.id==='request'?'situation':'integration'});
 const groups=scenario.stages.map(stage=>({id:stage.id,label:stage.label,kind:stage.id==='contact'?'opening':'core',
  children:stage.id==='contact'?initial:rows.filter(row=>row.progressStage===stage.id),coreChildren:stage.id==='contact'?[]:rows.filter(row=>row.progressStage===stage.id)}));
 const active=openingActive?(initial.some(row=>row.active)?'contact':null):
  groups.find(g=>g.kind==='core'&&g.children.some(row=>row.active))?.id||null;
 const position=stagePosition(groups.map(summarizeGroup),active);
 return {position,core:stagePosition(rows,actual.find(row=>row.active)?.id||null)};
}

// Read the actual four-turn client review, not a generated summary. The
// existing protocol normalizer validates exact question/answer/echo/assent
// and rejects mismatches. This is transcript-bound review, NOT a server
// delivery or durable receipt; it reconstructs from the same saved turns.
export function boundTranscriptReview({courseId,turns,fields,existing=null,afterIndex=-1,matchQuestion,matchEcho,answerClass,normalize,reviewVersion='hh-coach-course-review-v1'}){
 if(!Array.isArray(turns)||!Array.isArray(fields)||!fields.length)return existing;
 const prior=existing?.courseSessionId===courseId?normalize(existing,courseId,turns):null;
 const manual=new Set((prior?.events||[]).filter(e=>!e.binding).map(e=>e.fieldId));
 const reviewedThrough=new Map();
 for(const e of prior?.events||[])if(e.binding)reviewedThrough.set(e.fieldId,Math.max(reviewedThrough.get(e.fieldId)??-1,e.binding.questionTurnIndex));
 let result=prior;
 // Replay confirmed sequences in order. A later incomplete or rejected
 // re-question does not undo earlier client-confirmed evidence. Explicit
 // manual open/skip/correction events still take precedence.
 for(let q=Math.max(0,afterIndex+1);q<turns.length;q++){
  const question=turns[q];
  if(question?.role!=='assistant'||question.interrupted===true||typeof question.content!=='string')continue;
  const matched=fields.filter(field=>matchQuestion(field,question.content));
  if(matched.length!==1||manual.has(matched[0].id)||q<=(reviewedThrough.get(matched[0].id)??-1))continue;
  const field=matched[0],answer=turns[q+1],echo=turns[q+2],confirmation=turns[q+3];
  if(answer?.role!=='user'||answer.unanswered===true||answer.interim===true||answer.recognitionUncertain===true||typeof answer.content!=='string')continue;
  const kind=isTarotRequestQuestion(field.id,answer.content)?'candidate':answerClass(answer.content);
  let event;
  if(courseId==='goal_result'&&field.scenarioVersion===GOAL_FIRST_VERSION&&reviewVersion===THEMATIC_TRANSCRIPT_REVIEW_VERSION&&kind==='skip'){
   // The chronological transcript settles a client turn at the following coach turn.
   if(echo?.role!=='assistant')continue;
   event={status:'skipped_by_client',turnIndex:null,quote:'',binding:{questionTurnIndex:q,skipTurnIndex:q+1}};
  }else{
   if(kind!=='candidate'||echo?.role!=='assistant'||echo.interrupted===true||confirmation?.role!=='user'||confirmation.interim===true||confirmation.unanswered===true||confirmation.recognitionUncertain===true||answerClass(confirmation.content)!=='affirm')continue;
   if(reviewVersion===THEMATIC_TRANSCRIPT_REVIEW_VERSION&&q+3===turns.length-1)continue;
   const quote=answer.content.trim();
   if(!matchEcho(field,question.content,quote,echo.content))continue;
   event={status:'confirmed',turnIndex:q+1,quote,binding:{questionTurnIndex:q,confirmationTurnIndex:q+3}};
  }
  const events=result?.events||[];
  if(events.length>=64)break;
  try{
   result=normalize({version:reviewVersion,courseSessionId:courseId,events:[...events,
    {fieldId:field.id,...event,revision:events.length+1}]},courseId,turns);
  }catch{/* keep recorded candidate; no check without validation */}
 }
 return result;
}
