// Authoring/QA only; do not seed, publish or register these drafts as executable provider sessions.
import {LOVE_STORIES_COACH_EDITION} from './love-stories-coach-scenarios.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'
function buildHeldLoveStoriesTemplate(scenario,version,trial,lessonTopics){
 const l=(ru,en,es)=>({ru,en,es});
 const field=(id,stageId,kind,label,question,extra={})=>({id,questionId:id,stageId,kind,label,question,...extra});
 const opts=(arr)=>({choices:arr.map(x=>x[0]),choiceLabels:Object.fromEntries(arr)});
 const topic="topic_consent",method="method_consent";
 const optional={optional:true,requiresConsent:topic,persist:false};
 const choice=[["continue",l("Продолжить","Continue","Continuar")],["skip",l("Пропустить","Skip","Omitir")],["pause",l("Пауза","Pause","Pausa")]];
 const fields=[field(topic,"S01","consent",l("Согласие 18+","Adult topic consent 18+","Consentimiento 18+"),l("Вам 18 лет или больше, и вы хотите добровольно исследовать эту тему?","Are you 18 or older and willing to explore this topic voluntarily?","¿Tienes 18 años o más y deseas explorar este tema voluntariamente?"),{persist:false})];
 if(trial){
  fields.push(field("story_setting","S02","choice",scenario.stages[1].title,l("Где начинается история?","Where does the story begin?","¿Dónde comienza la historia?"),{...optional,...opts(scenario.settings.map(s=>[s.id,s.title]))}));
 }
 fields.push(field(method,"S02","consent",l("Согласие на образную практику","Separate imagery consent","Consentimiento separado para la imaginación"),l("Хотите попробовать этот образ или просто послушать? Можно отказаться.","Would you like to try this imagery or just listen? You may decline.","¿Quieres probar esta imagen o solo escuchar? Puedes rechazarlo."),{requiresConsent:topic,persist:false}));
 if(trial){
  fields.push(field("story_detail","S03","choice",scenario.stages[2].title,scenario.stages[2].question,{...optional,requiresConsent:method,...opts([["curiosity",l("Любопытство","Curiosity","Curiosidad")],["humor",l("Юмор","Humor","Humor")],["attention",l("Внимание","Attention","Atención")],["freedom",l("Свобода выбора","Freedom of choice","Libertad de elegir")],["skip",l("Пропустить","Skip","Omitir")]])}));
  fields.push(field("story_ending","S04","choice",scenario.stages[3].title,scenario.stages[3].question,{...optional,requiresConsent:method,...opts([["continue",l("Продолжить встречу","Continue the meeting","Continuar el encuentro")],["another_day",l("Встретиться в другой день","Meet another day","Verse otro día")],["farewell",l("Попрощаться","Say goodbye","Despedirse")],["open",l("Открытый финал","Open ending","Final abierto")]])}));
  fields.push(field("general_quality","S05","choice",scenario.stages[4].title,scenario.stages[4].question,{...optional,requiresConsent:method,...opts([["attention",l("Внимание","Attention","Atención")],["humor",l("Юмор","Humor","Humor")],["trust",l("Доверие","Trust","Confianza")],["freedom",l("Свобода","Freedom","Libertad")],["skip",l("Оставить при себе","Keep private","Guardar en privado")]])}));
 }else{
  for(let i=0;i<scenario.practicums.length;i++){
   const p=scenario.practicums[i],stageId="S0"+(i+3),permission="practice_"+(i+1)+"_consent";
   fields.push(field(permission,stageId,"consent",p.title,l("Хотите попробовать именно этот образ? Можно пропустить.","Would you like to try this particular image? You can skip it.","¿Quieres probar esta imagen concreta? Puedes omitirla."),{requiresConsent:method,persist:false}));
   fields.push(field("practice_"+(i+1)+"_choice",stageId,"choice",p.title,l("Как вы хотите продолжить?","How would you like to continue?","¿Cómo quieres continuar?"),{...optional,requiresConsent:permission,...opts(choice)}));
  }
 }
 fields.push(field("client_review","S06","review",l("Завершение по вашему выбору","Finish by your choice","Terminar por elección propia"),l("Хотите завершить встречу? Личные ответы и история не сохраняются.","Would you like to finish? Personal answers and the story are not saved.","¿Quieres terminar? No se guardan las respuestas personales ni la historia."),{requiresConsent:topic,persist:false}));
 return {programId:"erotic-fantasies",sessionId:scenario.id,variant:"love-stories-coach-literary-v1",releaseId:"love-stories-coach-literary-v1",templateVersion:version+"-held-protocol-v1",schemaVersion:version+"-held-protocol-v1",sourceScenarioVersion:version,programType:"coaching",voiceMode:"therapy",durationSeconds:scenario.minutes*60,minuteDots:scenario.minutes,title:scenario.title,stages:scenario.stages.map(s=>({id:s.id,label:s.title,from:s.fromSec,to:s.toSec})),fields,scope:"individual-only",requiresAdultAdmission:true,requiresSeparateConsent:true,providerAdmission:"held",dataClassification:"sensitive",answerPolicy:"explicit-choice-only",storagePolicy:"no-session-content",coachContinuity:"fixed-within-run",resumePolicy:"not-admitted"};
}
export function loveStoriesCoachProtocolDrafts(){const {trial,lessons,version}=LOVE_STORIES_COACH_EDITION;return [trial,...lessons].map(s=>validateProtocolTemplate(buildHeldLoveStoriesTemplate(s,version,s.number===0)))}
